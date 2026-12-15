import StoreShell from "../components/store-shell";
import { load } from "../server";

export const dynamic = "force-dynamic";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = await load();
  return <StoreShell {...data}>{children}</StoreShell>;
}
