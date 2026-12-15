"use client";
import { useState, useEffect } from "react";
import { SlidersHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "../../store-context";
import { money } from "../../data";

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function TiendaPage() {
  const { items, categories, collections, reduced } = useStore();
  const params = useSearchParams();
  const initialCat = params.get("cat") || "";
  const [f, setF] = useState<Record<string, string>>(
    initialCat ? { cat: initialCat } : {},
  );
  const [limit, setLimit] = useState(12);

  useEffect(() => {
    if (reduced || !("IntersectionObserver" in window)) return;
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) {
            target.classList.add("velisse-revealed");
            reveal.unobserve(target);
          }
        }
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll("[data-reveal]").forEach((node) => {
      if (!node.classList.contains("velisse-revealed")) reveal.observe(node);
    });
    return () => reveal.disconnect();
  }, [reduced, f.cat]);

  const filtered = items
    .filter(
      (x) =>
        (!f.q || norm([x.name, x.category, x.description, x.material, x.collection, ...x.variants.map((v) => v.color)].join(" ")).includes(norm(f.q))) &&
        (!f.cat || f.cat === x.category) &&
        (!f.col || f.col === x.collection) &&
        (!f.max || x.price <= +f.max) &&
        (!f.min || x.price >= +f.min) &&
        (!f.sale || x.previous > x.price) &&
        x.variants.some((v) => (!f.color || v.color === f.color) && (!f.size || v.size === f.size) && (!(f.size || f.available) || v.stock)),
    )
    .sort((a, b) =>
      f.order === "Menor precio" ? a.price - b.price : f.order === "Mayor precio" ? b.price - a.price : f.order === "Más vendidos" ? b.sold - a.sold : 0,
    );

  return (
    <section id="shop" className="page-section">
      <small>VÉLISSE / Boutique</small>
      <h2 id="catalog-title" data-reveal key={f.col || f.cat || "todo"}>
        {f.col || f.cat || "Toda la tienda"}
      </h2>
      <div className="strip">
        {["Todas", ...categories].map((c, i) => (
          <button
            key={c}
            className={(f.cat || "Todas") === c ? "active" : ""}
            onClick={() => {
              setF(i ? { cat: c } : {});
              setLimit(12);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="gridcards">
        {filtered.slice(0, limit).map((x) => {
          const photos = x.variants[0].photo.split(",");
          return (
            <article key={x.id}>
              <Link href={"/producto/" + x.id} className="photo">
                <Image
                  src={photos[0]}
                  alt={x.name}
                  fill
                  sizes="(max-width:760px) 48vw,25vw"
                  unoptimized={photos[0].startsWith("http")}
                />
                {photos[1] && <img className="alt" alt="" src={photos[1]} />}
                <small>Ver producto ＋</small>
              </Link>
              {(x.previous > x.price || items.indexOf(x) < 4) && (
                <label>
                  {x.previous > x.price
                    ? "−" + Math.round(100 - (100 * x.price) / x.previous) + "%"
                    : "Nuevo"}
                </label>
              )}
              <Link href={"/producto/" + x.id}>{x.name}</Link>
              <p>
                {money(x.price)}{" "}
                {x.previous > x.price && <del>{money(x.previous)}</del>}
              </p>
            </article>
          );
        })}
      </div>
      {!filtered.length && (
        <button onClick={() => setF({})}>
          Sin resultados · Ver todas las prendas
        </button>
      )}
      {filtered.length > limit && (
        <div className="catalog-controls">
          <button className="more" onClick={() => setLimit(limit + 8)}>
            Ver más prendas ↓
          </button>
        </div>
      )}
    </section>
  );
}
