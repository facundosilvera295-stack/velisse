import { Pool } from "pg";
import { defaults, demo, Product } from "./data";
export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  connectionTimeoutMillis: 6000,
});
export async function load(admin = false) {
  if (!process.env.DATABASE_URL)
    return { items: demo, settings: defaults, live: false };
  const result = await db.query(
    `select p.*,m.material,c.collection,
(select coalesce(sum(qty),0)::int from velisse.order_items i join velisse.orders o on o.id=i.booking join velisse.product_variants v on v.id=i.variant where v.product=p.id and o.status not in ('Pendiente','Cancelado')) sold,
(select json_agg(json_build_object('id',v.id,'color',v.color,'hex',h.hex,'size',v.size,'stock',v.stock,'photo',(select string_agg(photo,',' order by photo) from velisse.product_images f where f.product=v.product and f.color=v.color)) order by v.id) from velisse.product_variants v join velisse.colors h on v.color=h.name where v.product=p.id) variants
from velisse.products p left join velisse.product_materials m on m.product=p.id left join velisse.product_collections c on c.product=p.id where p.active or $1 order by p.created desc`,
    [admin],
  );
  return {
    items: result.rows.filter((p) => p.variants) as Product[],
    settings: {
      ...defaults,
      ...(await db.query("select config from velisse.settings where id=1"))
        .rows[0]?.config,
    } as typeof defaults,
    live: true,
  };
}
