"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useStore } from "../store-context";

export default function HomePage() {
  const { settings: s, items, collections, reduced } = useStore();
  const [slide, setSlide] = useState(0);
  const covers = s.Portadas.split(",").filter(Boolean);
  const collectionTrack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced || covers.length < 2) return;
    const timer = setInterval(() => setSlide((i) => (i + 1) % covers.length), 9000);
    return () => clearInterval(timer);
  }, [reduced, covers.length]);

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
    <div id="home">
      <div className="hero">
        <div className="back">
          <video
            key="hero-video"
            className="hero-video"
            src="https://videos.pexels.com/video-files/9510022/9510022-uhd_2732_1440_25fps.mp4"
            muted
            loop
            autoPlay={!reduced}
            playsInline
          />
        </div>
        <div className="copy" key={slide}>
          <small>
            <i />{" "}
            {slide ? s.Colecciones.split(",")[slide] : "Nueva colección"}
          </small>
          <h1>
            {slide === 0
              ? s.Título.split("|")[0]
              : slide === 1
                ? "Líneas"
                : "Aire"}
            <br />
            <em>
              {slide === 0
                ? s.Título.split("|")[1]
                : slide === 1
                  ? "urbanas."
                  : "de verano."}
            </em>
          </h1>
          <Link
            className="cta"
            href={
              slide && collections[slide]
                ? "/colecciones?col=" + encodeURIComponent(collections[slide])
                : "/tienda"
            }
          >
            Explorar colección <ArrowRight />
          </Link>
        </div>
        <div className="controls">
          <a className="hero-scroll-hint row" href="#colecciones-home">
            <span className="scroll-arrow">
              <ArrowDown />
            </span>{" "}
            Desplazate para explorar
          </a>
        </div>
      </div>
      <section id="colecciones-home" aria-labelledby="collections-title">
        <h2 id="collections-title" data-reveal>
          Colecciones
        </h2>
        <div className="looks-marquee-wrapper">
          <div className="looks" id="collection-track" ref={collectionTrack}>
            {collections.map((c, i) => (
              <Link key={c} href={"/colecciones?col=" + encodeURIComponent(c)}>
                <img
                  alt=""
                  loading="lazy"
                  src={
                    items.find((p) => p.collection === c)?.demo === undefined &&
                    items.find((p) => p.collection === c)
                      ? items
                          .find((p) => p.collection === c)!
                          .variants[0].photo.split(",")[0]
                      : "/coleccion-" + (i + 1) + ".webp"
                  }
                />
                <em>
                  {c} <span aria-hidden="true">↗</span>
                </em>
              </Link>
            ))}
            {collections.map((c, i) => (
              <Link
                key={"dup-" + c}
                href={"/colecciones?col=" + encodeURIComponent(c)}
                aria-hidden="true"
                tabIndex={-1}
              >
                <img
                  alt=""
                  loading="lazy"
                  src={
                    items.find((p) => p.collection === c)?.demo === undefined &&
                    items.find((p) => p.collection === c)
                      ? items
                          .find((p) => p.collection === c)!
                          .variants[0].photo.split(",")[0]
                      : "/coleccion-" + (i + 1) + ".webp"
                  }
                />
                <em>
                  {c} <span aria-hidden="true">↗</span>
                </em>
              </Link>
            ))}
          </div>
        </div>
        <div className="editorial-strip" aria-hidden="true">
          {[1, 3, 5].map((firstPhoto) => (
            <div className="editorial-window" key={firstPhoto}>
              <div className="editorial-track">
                {[firstPhoto, firstPhoto + 1].map((photo) => (
                  <img
                    key={photo}
                    src={"/editorial-" + photo + ".webp"}
                    alt=""
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <small>{s.Marca} / Novedades</small>
        <h2 data-reveal>Nuevos ingresos</h2>
        <div className="gridcards">
          {items.slice(0, 4).map((x) => {
            const photos = x.variants[0].photo.split(",");
            return (
              <article key={x.id}>
                <Link href={"/producto/" + x.id} className="photo">
                  <img src={photos[0]} alt={x.name} loading="lazy" />
                  <small>Ver producto ＋</small>
                </Link>
                <label>Nuevo</label>
                <Link href={"/producto/" + x.id}>{x.name}</Link>
                <p>
                  Gs.{" "}
                  {String(x.price).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                </p>
              </article>
            );
          })}
        </div>
        <div style={{ textAlign: "center", marginTop: "2rem" }}>
          <Link href="/tienda" className="cta">
            Ver toda la tienda <ArrowRight />
          </Link>
        </div>
      </section>
    </div>
  );
}
