"use client";
import Image from "next/image";
import { Heart } from "lucide-react";
import { useStore } from "../store-context";
import { Product, money } from "../data";

export default function ProductCards({
  products,
  onView,
}: {
  products: Product[];
  onView: (p: Product) => void;
}) {
  const { items, fav, setFav } = useStore();

  function heart(x: Product) {
    return (
      <button
        aria-label={"Favorito " + x.name}
        onClick={() =>
          setFav(
            fav.includes(x.id)
              ? fav.filter((i) => i !== x.id)
              : [...fav, x.id],
          )
        }
      >
        <Heart fill={fav.includes(x.id) ? "currentColor" : "none"} />
      </button>
    );
  }

  return (
    <div className="gridcards">
      {products.map((x) => {
        const photos = x.variants[0].photo.split(",");
        return (
          <article key={x.id}>
            <button className="photo" onClick={() => onView(x)}>
              <Image
                src={photos[0]}
                alt={x.name}
                fill
                sizes="(max-width:760px) 48vw,25vw"
                unoptimized={photos[0].startsWith("http")}
              />
              {photos[1] && <img className="alt" alt="" src={photos[1]} />}
              <small>Vista rápida ＋</small>
            </button>
            <div className="like">{heart(x)}</div>
            {(x.previous > x.price || items.indexOf(x) < 4) && (
              <label>
                {x.previous > x.price
                  ? "−" + Math.round(100 - (100 * x.price) / x.previous) + "%"
                  : "Nuevo"}
              </label>
            )}
            <button onClick={() => onView(x)}>{x.name}</button>
            <p>
              {money(x.price)}{" "}
              {x.previous > x.price && <del>{money(x.previous)}</del>}
            </p>
          </article>
        );
      })}
    </div>
  );
}
