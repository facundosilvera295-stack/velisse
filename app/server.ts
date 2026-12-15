import { Pool } from "pg";
import { rootCertificates } from "node:tls";
import { supabaseRoot } from "./supabase-ca";
import { defaults, demo, Product } from "./data";
function databaseConfig(connectionString?: string) {
  if (!connectionString) return {};
  const url = new URL(connectionString);
  if (
    url.hostname.endsWith(".supabase.com") ||
    url.hostname.endsWith(".supabase.co")
  ) {
    // node-postgres lets connection-string TLS parameters override the explicit ssl object.
    for (const option of ["sslmode", "sslcert", "sslkey", "sslrootcert"])
      url.searchParams.delete(option);
    return {
      connectionString: url.toString(),
      ssl: {
        ca: [...rootCertificates, supabaseRoot],
        rejectUnauthorized: true,
      },
    };
  }
  return { connectionString };
}

export const db = new Pool({
  ...databaseConfig(process.env.DATABASE_URL),
  max: 3,
  connectionTimeoutMillis: 6000,
});
export async function ordersEnabled() {
  const { rows } = await db.query<{ enabled: boolean }>(`
    select has_table_privilege(current_user, 'velisse.orders', 'SELECT')
      and has_table_privilege(current_user, 'velisse.orders', 'INSERT')
      and has_table_privilege(current_user, 'velisse.orders', 'UPDATE')
      and has_table_privilege(current_user, 'velisse.customers', 'SELECT')
      and has_table_privilege(current_user, 'velisse.customers', 'INSERT')
      and has_table_privilege(current_user, 'velisse.order_items', 'SELECT')
      and has_table_privilege(current_user, 'velisse.order_items', 'INSERT') as enabled
  `);
  return rows[0]?.enabled === true;
}

const sampleCatalog = {
  items: demo,
  settings: defaults,
  live: false,
  ordersAvailable: false,
};

export async function load(admin = false) {
  if (!process.env.DATABASE_URL) return sampleCatalog;
  try {
    return await loadCatalog(admin);
  } catch (error) {
    if (admin) throw error;
    const code = (error as { code?: string })?.code ?? "UNKNOWN";
    console.error("VÉLISSE: no se pudo cargar el catálogo de Supabase", code);
    return sampleCatalog;
  }
}

async function loadCatalog(admin: boolean) {
  const ordersAvailable = await ordersEnabled();
  const sold = ordersAvailable
    ? "(select coalesce(sum(qty),0)::int from velisse.order_items i join velisse.orders o on o.id=i.booking join velisse.product_variants v on v.id=i.variant where v.product=p.id and o.status not in ('Pendiente','Cancelado'))"
    : "0";
  const result = await db.query(
    `select p.*,m.material,c.collection,
${sold} sold,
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
    ordersAvailable,
  };
}
