import { load } from "./server";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return [
    { url: base },
    ...(await load()).items.map((x) => ({ url: base + "/producto/" + x.id })),
  ];
}
