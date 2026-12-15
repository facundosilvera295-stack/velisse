import { db, load, ordersEnabled } from "../../server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
export async function POST(req: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (!process.env.DATABASE_URL) return fail("Conexión pendiente", 503);
  if (!req.headers.get("content-type")?.includes("application/json"))
    return fail("Formato");
  const body = await req.text();
  if (body.length > 65000) return fail("Solicitud demasiado larga");
  const a = JSON.parse(body),
    { action } = a;
  try {
    if (!["order", "coupon"].includes(action)) {
      const token = req.headers.get("authorization")?.split(" ")[1];
      if (!token) return fail("Acceso restringido", 401);
      const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!authUrl || !publishableKey)
        return fail("Autenticación pendiente de configurar", 503);
      const supa = createClient(authUrl, publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const {
        data: { user },
      } = await supa.auth.getUser(token);
      if (
        !user ||
        !(
          await db.query("select 1 from velisse.admin_users where id=$1", [
            user.id,
          ])
        ).rowCount
      )
        return fail("Sin permisos", 403);
      if (action === "list") {
        const store = await load(true);
        return Response.json({
          ...store,
          orders: store.ordersAvailable
            ? (
                await db.query(
                  `select o.*,c.details,(select json_agg(json_build_array(i.name,v.size,v.color,i.qty,i.price)) from velisse.order_items i join velisse.product_variants v on v.id=i.variant where booking=o.id) lines from velisse.orders o join velisse.customers c on c.id=o.customer order by created desc`,
                )
              ).rows
            : [],
        });
      }
    }
    if (["order", "status"].includes(action) && !(await ordersEnabled())) {
      return fail("Los pedidos todavía no están habilitados.", 503);
    }
  } catch (error) {
    const code = (error as { code?: string })?.code ?? "UNKNOWN";
    console.error("VÉLISSE: administración no disponible", code);
    return fail(
      "La conexión del panel no está disponible en este momento.",
      503,
    );
  }
  const client = await db.connect(),
    q = (sql: string, params: any[] = []) => client.query(sql, params);
  let result: any = {};
  try {
    await q("begin");
    await q("set local search_path=velisse,pg_catalog");
    if (action === "order" || action === "coupon") {
      const percent = a.code
        ? (
            await q("select percent from discounts where code=$1 and active", [
              a.code,
            ])
          ).rows[0]?.percent
        : 0;
      if (percent === undefined) throw Error();
      result = { percent };
      if (action === "order") {
        const d = a.details;
        if (
          !Array.isArray(a.lines) ||
          !a.lines.length ||
          a.lines.length > 50 ||
          a.trap ||
          ![
            "Nombre",
            "Teléfono",
            "Ciudad",
            "Barrio",
            "Entrega",
            "Pago",
            ...(d.Entrega === "Delivery" ? ["Dirección"] : []),
          ].every(
            (k) => typeof d[k] === "string" && d[k].trim() && d[k].length < 200,
          ) ||
          !/^\+?[0-9 ]{8,18}$/.test(d.Teléfono)
        )
          throw Error();
        const source = createHash("sha256")
          .update(
            req.headers.get("x-vercel-forwarded-for") ||
              req.headers.get("x-real-ip") ||
              "local",
          )
          .digest("hex");
        await q("select pg_advisory_xact_lock(hashtext($1))", [
          "velisse" + source,
        ]);
        if (
          (
            await q(
              "select 1 from orders where source=$1 and created>now()-interval '5 minutes' offset 4",
              [source],
            )
          ).rowCount
        )
          throw Error();
        const customer = (
          await q("insert into customers(details) values($1) returning id", [d])
        ).rows[0].id;
        const id = (
          await q(
            "insert into orders(customer,total,source) values($1,0,$2) returning id",
            [customer, source],
          )
        ).rows[0].id;
        let sum = 0;
        for (const { id: v, qty } of a.lines) {
          if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw Error();
          const p = (
            await q(
              "select price,name from product_variants v join products p on p.id=v.product where v.id=$1 and p.active and v.stock>=$2 for share",
              [v, qty],
            )
          ).rows[0];
          sum += p.price * qty;
          await q("insert into order_items values($1,$2,$3,$4,$5)", [
            id,
            v,
            qty,
            p.price,
            p.name,
          ]);
        }
        const total = Math.round((sum * (100 - percent)) / 100);
        if (total !== a.total) throw Error();
        await q("update orders set total=$1 where id=$2", [total, id]);
        result = { id, total };
      }
    } else if (action === "status")
      await q("update orders set status=$1 where id=$2", [a.status, a.id]);
    else if (action === "settings")
      await q(
        "insert into settings values(1,$1) on conflict(id) do update set config=excluded.config",
        [a.config],
      );
    else if (action === "discount")
      await q(
        "insert into discounts values($1,$2,$3) on conflict(code) do update set percent=excluded.percent,active=excluded.active",
        [a.code, a.percent, a.active],
      );
    else if (action === "delete")
      await q("delete from products where id=$1", [a.id]);
    else if (action === "save") {
      const p = a.product;
      if (!p.variants.length || !p.name.trim()) throw Error();
      for (const [table, value] of [
        ["categories", p.category],
        ["collections", p.collection],
        ["materials", p.material],
      ])
        await q("insert into " + table + " values($1) on conflict do nothing", [
          value,
        ]);
      await q(
        "insert into products(id,name,price,previous,category,description,care,active) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(id) do update set name=$2,price=$3,previous=$4,category=$5,description=$6,care=$7,active=$8",
        [
          p.id,
          p.name,
          p.price,
          p.previous,
          p.category,
          p.description,
          p.care,
          p.active,
        ],
      );
      for (const table of [
        "product_collections",
        "product_materials",
        "product_images",
      ])
        await q("delete from " + table + " where product=$1", [p.id]);
      await q("insert into product_collections values($1,$2)", [
        p.id,
        p.collection,
      ]);
      await q("insert into product_materials values($1,$2)", [
        p.id,
        p.material,
      ]);
      await q(
        "delete from product_variants where product=$1 and not(id=any($2))",
        [p.id, p.variants.map((v: any) => v.id)],
      );
      for (const v of p.variants) {
        await q("insert into colors values($1,$2) on conflict do nothing", [
          v.color,
          v.hex,
        ]);
        await q("insert into sizes values($1) on conflict do nothing", [
          v.size,
        ]);
        for (const url of v.photo.split(",")) {
          if (!/^(https:\/\/|\/[^/])/.test(url)) throw Error();
          await q(
            "insert into product_images values($1,$2,$3) on conflict do nothing",
            [p.id, v.color, url],
          );
        }
        const r = await q(
          "insert into product_variants values($1,$2,$3,$4,$5) on conflict(id) do update set stock=$5 where product_variants.product=$2 and product_variants.color=$3 and product_variants.size=$4",
          [v.id, p.id, v.color, v.size, v.stock],
        );
        if (!r.rowCount) throw Error();
      }
    } else throw Error();
    await q("commit");
    return Response.json(result);
  } catch {
    await q("rollback");
    return fail(
      "Revisá los datos, el stock o el cupón. Si hiciste varios pedidos, esperá 5 minutos.",
    );
  } finally {
    client.release();
  }
}
