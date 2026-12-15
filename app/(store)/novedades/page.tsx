"use client";
import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "../../store-context";
import { money } from "../../data";

export default function NovedadesPage() {
  const { items, reduced } = useStore();
  const newest = items.slice(0, 12);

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
  }, [reduced]);

  return (
    <section className="page-section">
      <small>VÉLISSE / Novedades</small>
      <h2 data-reveal>Nuevos ingresos</h2>
      <div className="gridcards">
        {newest.map((x) => {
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
              <label>Nuevo</label>
              <Link href={"/producto/" + x.id}>{x.name}</Link>
              <p>{money(x.price)}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
