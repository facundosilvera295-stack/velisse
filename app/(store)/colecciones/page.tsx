"use client";
import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "../../store-context";
import { money } from "../../data";

export default function ColeccionesPage() {
  const { items, collections, reduced } = useStore();
  const params = useSearchParams();
  const selectedCol = params.get("col") || "";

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
  }, [reduced, selectedCol]);

  if (selectedCol) {
    const colItems = items.filter((x) => x.collection === selectedCol);
    return (
      <section className="page-section">
        <small>VÉLISSE / Colecciones</small>
        <h2 data-reveal>{selectedCol}</h2>
        <div className="gridcards">
          {colItems.map((x) => {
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
                  <small>Ver producto ＋</small>
                </Link>
                <Link href={"/producto/" + x.id}>{x.name}</Link>
                <p>{money(x.price)}</p>
              </article>
            );
          })}
        </div>
        <div style={{ textAlign: "center", marginTop: "2rem" }}>
          <Link href="/colecciones" className="cta">
            ← Todas las colecciones
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <small>VÉLISSE / Colecciones</small>
      <h2 data-reveal>Colecciones</h2>
      <div className="collections-grid">
        {collections.map((c, i) => {
          const item = items.find((p) => p.collection === c);
          const photo = item
            ? item.variants[0].photo.split(",")[0]
            : "/coleccion-" + (i + 1) + ".webp";
          return (
            <Link
              key={c}
              href={"/colecciones?col=" + encodeURIComponent(c)}
              className="collection-card"
            >
              <Image
                src={photo}
                alt={c}
                fill
                sizes="(max-width:760px) 90vw,33vw"
                unoptimized={photo.startsWith("http")}
              />
              <em>{c}</em>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
