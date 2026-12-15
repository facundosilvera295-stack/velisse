"use client";
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Shirt,
  Layers,
  ShoppingBag,
  UsersRound,
  Tag,
  Settings2,
  LayoutGrid,
} from "lucide-react";
import { demo, states, money, defaults, Product } from "../data";
import OrderStatus from "./order-status";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const auth =
  url && key
    ? createClient(url, key, { auth: { persistSession: false } })
    : null;
const adminTabs = [
  { name: "Resumen", icon: LayoutGrid },
  { name: "Productos", icon: Shirt },
  { name: "Inventario", icon: Layers },
  { name: "Pedidos", icon: ShoppingBag },
  { name: "Clientes", icon: UsersRound },
  { name: "Cupones", icon: Tag },
  { name: "Configuración", icon: Settings2 },
];
export type AdminOrder = {
  id: string;
  created: string;
  total: number;
  status: string;
  details: Record<string, string>;
  lines: (string | number)[][];
};
export type AdminData = {
  items: Product[];
  orders: AdminOrder[];
  ordersAvailable: boolean;
  settings: typeof defaults;
};
export type AdminAction =
  | { action: "save"; product: Product }
  | { action: "delete"; id: string }
  | { action: "status"; id: string; status: string }
  | { action: "settings"; config: Record<string, FormDataEntryValue> }
  | {
      action: "discount";
      code: string;
      percent: FormDataEntryValue | null;
      active: boolean;
    };

export default function AdminPanel({ configured }: { configured: boolean }) {
  const [data, set] = useState<AdminData>(),
    [tab, T] = useState("Resumen"),
    [msg, M] = useState(""),
    [p, P] = useState<Product>(),
    [search, S] = useState(""),
    [category, setCategory] = useState(""),
    [page, setPage] = useState(0);
  async function send(body: AdminAction | { action: "list" }) {
    const session = (await auth?.auth.getSession())?.data.session;
    if (!session) throw Error("Ingresá nuevamente");
    const r = await fetch("/api/store", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const result = await r.json();
    if (!r.ok) throw Error(result.error);
    return result;
  }
  async function run(body?: AdminAction) {
    try {
      M("Procesando…");
      if (body) await send(body);
      set(await send({ action: "list" }));
      P(undefined);
      M(body ? "Cambios guardados" : "");
    } catch (e: any) {
      M(e.message);
    }
  }
  if (!data)
    return (
      <section className="admin-login max-w-xl mx-auto">
        <small>VÉLISSE / Administración</small>
        <h2>Acceso privado</h2>
        {configured && auth ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const { error } = await auth.auth.signInWithPassword({
                email: String(d.get("email")),
                password: String(d.get("password")),
              });
              if (error) M("Acceso no válido");
              else run();
            }}
          >
            <input name="email" type="email" required placeholder="Correo" />
            <input
              name="password"
              type="password"
              required
              placeholder="Contraseña"
            />
            <button className="dark">Ingresar</button>
          </form>
        ) : (
          <p>Configuración de Supabase pendiente. Acceso bloqueado.</p>
        )}
        <p>{msg}</p>
        <a href="/">Volver a la tienda</a>
      </section>
    );
  const items: Product[] = data.items,
    orders = data.orders,
    confirmed = orders.filter((o) => states.slice(1, 5).includes(o.status)),
    low = items.flatMap((x) =>
      x.variants
        .filter((v) => v.stock <= 2)
        .map((v) => [x.name, v.color, v.size, v.stock].join(" · ")),
    );
  const inventory = tab === "Inventario";
  const categoryCounts = new Map<string, number>();
  for (const product of items) {
    categoryCounts.set(
      product.category,
      (categoryCounts.get(product.category) ?? 0) + 1,
    );
  }
  const categories = [...categoryCounts.keys()].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase("es");
  const query = normalize(search.trim());
  const hasFilter = Boolean(query || category);
  const matchingProducts = hasFilter
    ? items.filter(
        (item) =>
          (!category || item.category === category) &&
          (!query ||
            normalize(item.name + " " + item.category).includes(query)),
      )
    : [];
  const pageSize = 8;
  const lastPage = Math.max(
    0,
    Math.ceil(matchingProducts.length / pageSize) - 1,
  );
  const currentPage = Math.min(page, lastPage);
  const visibleProducts = matchingProducts.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  );

  function edit(product: Product) {
    P(structuredClone(product));
    scrollTo(0, 0);
  }
  return (
    <section className="admin-layout">
      <nav className="admin-nav" aria-label="Administración">
        <div className="admin-brand">
          <span className="admin-monogram" aria-hidden="true">
            V
          </span>
          <h3>VÉLISSE</h3>
          <small>Administración</small>
        </div>
        {adminTabs
          .filter(
            ({ name }) =>
              data.ordersAvailable || !["Pedidos", "Clientes"].includes(name),
          )
          .map(({ name: t, icon: Icon }) => (
            <button
              key={t}
              aria-current={tab === t ? "page" : undefined}
              onClick={() => {
                P(undefined);
                T(t);
                M("");
                if (tab !== t) {
                  setCategory("");
                  setPage(0);
                  S("");
                }
              }}
            >
              <Icon aria-hidden="true" />
              {t}
            </button>
          ))}
        <button
          onClick={async () => {
            set(undefined);
            P(undefined);
            await auth?.auth.signOut({ scope: "local" });
          }}
        >
          Salir
        </button>
      </nav>
      <div className="admin-content form">
        <div className="admin-masthead" key={tab}>
          <h2>{tab}</h2>
          <img src="/8.webp" alt="" className="admin-editorial" />
        </div>
        <p role="status">{msg}</p>
        {tab === "Resumen" && (
          <>
            <div className="admin-metrics">
              <div>
                <small>Productos</small>
                <strong>{items.length}</strong>
              </div>
              {data.ordersAvailable && (
                <>
                  <div>
                    <small>Pedidos pendientes</small>
                    <strong>
                      {orders.filter((o) => o.status === "Pendiente").length}
                    </strong>
                  </div>
                  <div>
                    <small>Total confirmado</small>
                    <strong>
                      {money(
                        confirmed.reduce((n, o) => n + Number(o.total), 0),
                      )}
                    </strong>
                  </div>
                </>
              )}
            </div>
            {!data.ordersAvailable && (
              <p>
                El catálogo y el inventario están habilitados. Pedidos y
                clientes requieren una conexión adicional.
              </p>
            )}
            <details>
              <summary>
                Variantes con stock bajo o agotado ({low.length})
              </summary>
              {low.map((x) => (
                <p key={x}>{x}</p>
              ))}
            </details>
          </>
        )}
        {["Productos", "Inventario"].includes(tab) &&
          (!p ? (
            <>
              {!inventory && (
                <button
                  className="admin-primary"
                  onClick={() =>
                    edit({
                      ...demo[0],
                      id: crypto.randomUUID(),
                      name: "",
                      category: category || demo[0].category,
                      variants: [],
                    })
                  }
                >
                  + Nuevo producto
                </button>
              )}
              <div className="admin-catalog-filter">
                <label className="admin-search">
                  <span>Buscar prendas</span>
                  <input
                    type="search"
                    placeholder="Ej. Vestido Flora"
                    onChange={(event) => {
                      S(event.currentTarget.value);
                      setPage(0);
                    }}
                    value={search}
                  />
                </label>
                <div
                  className="admin-category-list"
                  role="group"
                  aria-label="Categorías de vestimenta"
                >
                  {categories.map((name) => (
                    <button
                      type="button"
                      key={name}
                      aria-pressed={name === category}
                      onClick={() => {
                        setCategory(name === category ? "" : name);
                        setPage(0);
                      }}
                    >
                      <span>{name}</span>
                      <span className="admin-category-count">
                        {categoryCounts.get(name)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {!hasFilter ? (
                <p>Elegí una categoría o buscá una prenda por nombre.</p>
              ) : matchingProducts.length === 0 ? (
                <p role="status">No encontramos prendas con esa búsqueda.</p>
              ) : (
                <>
                  <p className="admin-list-count">
                    {matchingProducts.length}{" "}
                    {matchingProducts.length === 1 ? "prenda" : "prendas"}
                    {category ? " · " + category : ""}
                  </p>
                  <ul
                    className="admin-product-list"
                    key={category + ":" + currentPage}
                  >
                    {visibleProducts.map((product) => {
                      const stock = product.variants.reduce(
                        (total, variant) => total + variant.stock,
                        0,
                      );
                      return (
                        <li key={product.id} className="admin-product">
                          <img
                            width="54"
                            height="64"
                            loading="lazy"
                            alt=""
                            src={product.variants[0]?.photo.split(",")[0]}
                          />
                          <div className="admin-product-info">
                            <button
                              className="admin-product-name"
                              onClick={() => edit(product)}
                            >
                              {product.name}
                            </button>
                            <span>
                              {product.category} ·{" "}
                              {inventory
                                ? product.variants.length + " variantes"
                                : money(product.price)}
                            </span>
                          </div>
                          <span className="admin-stock">{stock} uds.</span>
                          <div className="admin-product-actions">
                            <button onClick={() => edit(product)}>
                              {inventory ? "Ajustar stock" : "Editar"}
                            </button>
                            {!inventory && (
                              <>
                                <button
                                  onClick={() =>
                                    edit({
                                      ...product,
                                      id: crypto.randomUUID(),
                                      name: product.name + " copia",
                                      variants: product.variants.map(
                                        (variant) => ({
                                          ...variant,
                                          id: crypto.randomUUID(),
                                        }),
                                      ),
                                    })
                                  }
                                >
                                  Duplicar
                                </button>
                                <button
                                  onClick={() =>
                                    confirm(
                                      "¿Eliminar " + product.name + "?",
                                    ) &&
                                    run({ action: "delete", id: product.id })
                                  }
                                >
                                  Eliminar
                                </button>
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {lastPage > 0 && (
                    <div className="admin-pagination">
                      <button
                        disabled={currentPage === 0}
                        onClick={() => setPage(currentPage - 1)}
                      >
                        Anterior
                      </button>
                      <span aria-live="polite">
                        Página {currentPage + 1} de {lastPage + 1}
                      </span>
                      <button
                        disabled={currentPage === lastPage}
                        onClick={() => setPage(currentPage + 1)}
                      >
                        Siguiente
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run({ action: "save", product: p });
              }}
            >
              <button
                type="button"
                className="admin-back"
                onClick={() => P(undefined)}
              >
                ← Volver a {tab.toLowerCase()}
              </button>
              {inventory && <h3>{p.name}</h3>}
              {!inventory && (
                <>
                  {Object.entries({
                    name: "Nombre",
                    category: "Categoría",
                    description: "Descripción",
                    material: "Material",
                    care: "Cuidados",
                    collection: "Colección",
                    price: "Precio",
                    previous: "Precio anterior",
                  }).map(([k, title]) => (
                    <div className="form" key={k}>
                      {title}
                      <input
                        required
                        value={(p as any)[k]}
                        type={
                          k === "price" || k === "previous" ? "number" : "text"
                        }
                        onChange={(e) => P({ ...p, [k]: e.target.value })}
                      />
                    </div>
                  ))}
                  <div>
                    <input
                      type="checkbox"
                      checked={p.active}
                      onChange={() => P({ ...p, active: !p.active })}
                    />{" "}
                    Visible
                  </div>
                  <p>
                    Color, código de color, talle, stock y enlaces de fotos
                    separados con coma. Para cambiar talle o color guardado,
                    creá una variante nueva.
                  </p>
                </>
              )}
              {p.variants.map((v) => (
                <div key={v.id} className="row flex-wrap admin-variant">
                  {inventory && (
                    <span>
                      {v.color} · {v.size}
                    </span>
                  )}
                  {(inventory
                    ? ["stock"]
                    : ["color", "hex", "size", "stock", "photo"]
                  ).map((k) => (
                    <input
                      className={k === "photo" ? "flex-1 min-w-48" : "w-24"}
                      key={k}
                      aria-label={
                        inventory ? "Stock · " + v.color + " · " + v.size : k
                      }
                      required
                      type={
                        k === "stock"
                          ? "number"
                          : k === "hex"
                            ? "color"
                            : "text"
                      }
                      min="0"
                      placeholder={k}
                      value={(v as any)[k]}
                      onChange={(e) =>
                        P({
                          ...p,
                          variants: p.variants.map((y) =>
                            y === v
                              ? {
                                  ...v,
                                  [k]:
                                    k === "stock"
                                      ? Number(e.target.value)
                                      : e.target.value,
                                }
                              : y,
                          ),
                        })
                      }
                    />
                  ))}
                  {!inventory && (
                    <button
                      type="button"
                      onClick={() =>
                        P({ ...p, variants: p.variants.filter((y) => y !== v) })
                      }
                    >
                      Quitar
                    </button>
                  )}
                </div>
              ))}
              {!inventory && (
                <button
                  type="button"
                  onClick={() =>
                    P({
                      ...p,
                      variants: [
                        ...p.variants,
                        {
                          color: "",
                          hex: "#141414",
                          size: "",
                          stock: 0,
                          photo: "",
                          id: crypto.randomUUID(),
                        },
                      ],
                    })
                  }
                >
                  + Variante
                </button>
              )}
              <button className="dark">Guardar</button>
            </form>
          ))}
        {["Pedidos", "Clientes"].includes(tab) &&
          orders.map((o) => (
            <div className="admin-order" key={o.id}>
              <b>
                #{o.id} · {new Date(o.created).toLocaleDateString()} ·{" "}
                {money(o.total)}
              </b>
              <pre>{Object.values(o.details).join(" · ")}</pre>
              {o.details.Teléfono && (
                <a
                  href={
                    "https://wa.me/" +
                    o.details.Teléfono.replace(/\D/g, "").replace(/^0/, "595")
                  }
                >
                  WhatsApp
                </a>
              )}
              {tab === "Pedidos" && (
                <>
                  {o.lines?.map((l, i) => (
                    <p key={i}>{l.join(" · ")}</p>
                  ))}
                  <OrderStatus
                    orderId={o.id}
                    status={o.status}
                    onChange={(status) =>
                      run({ action: "status", id: o.id, status })
                    }
                  />
                </>
              )}
            </div>
          ))}
        {tab === "Configuración" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run({
                action: "settings",
                config: Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            {Object.keys(defaults).map((k) => (
              <div className="form" key={k}>
                {k}
                <input
                  name={k}
                  pattern={k === "WhatsApp" ? "[+]?5959[0-9]{8}" : undefined}
                  placeholder={k === "WhatsApp" ? "+595…" : ""}
                  defaultValue={data.settings[k]}
                />
              </div>
            ))}
            <button className="dark">Guardar</button>
          </form>
        )}
        {tab === "Cupones" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              run({
                action: "discount",
                code: String(f.get("code")).toUpperCase(),
                percent: f.get("percent"),
                active: f.has("active"),
              });
            }}
          >
            <input name="code" placeholder="Código" required />
            <input
              name="percent"
              type="number"
              min="1"
              max="100"
              placeholder="Porcentaje"
              required
            />
            <div>
              <input type="checkbox" name="active" defaultChecked /> Activo
            </div>
            <button className="dark">Guardar cupón</button>
          </form>
        )}
      </div>
    </section>
  );
}
