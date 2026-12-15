import { load } from "../../../server";
import { notFound } from "next/navigation";
import ProductDetail from "./detail";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params,
    p = (await load()).items.find((x) => x.id === id);
  return p
    ? {
        title: p.name + " · VÉLISSE",
        description: p.description,
        openGraph: {
          images: [
            new URL(
              p.variants[0].photo.split(",")[0],
              process.env.SITE_URL || "http://localhost:3000",
            ).href,
          ],
        },
      }
    : {};
}

export default async function Page({ params }: Props) {
  const { id } = await params,
    data = await load(),
    p = data.items.find((x) => x.id === id);
  if (!p) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            description: p.description,
            image: p.variants[0].photo.split(",")[0],
            offers: {
              "@type": "Offer",
              priceCurrency: "PYG",
              price: p.price,
            },
          }).replaceAll("<", "\\u003c"),
        }}
      />
      <ProductDetail productId={id} />
    </>
  );
}
