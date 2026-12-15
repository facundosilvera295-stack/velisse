import Shop from "./shop";
import { load } from "./server";
export const dynamic = "force-dynamic";
export default async function Page() {
  return <Shop {...await load()} />;
}
