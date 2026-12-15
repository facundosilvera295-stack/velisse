"use client";
import { useState, useEffect } from "react";
import { Heart, Plus, Minus, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useStore } from "../../../store-context";
import { money } from "../../../data";

const uniq = (a: string[]) => Array.from(new Set(a));

export default function ProductDetail({ productId }: { productId: string }) {
  const store = useStore();
  const { items, settings: s, fav, setFav, seen, setSeen, change, reduced, error } = store;
  const p = items.find((x) => x.id === productId);
  const [vi, setVi] = useState("");
  const [qty, setQty] = useState(1);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);

  useEffect(() => {
    if (p) setSeen([p.id, ...seen.filter((k) => k !== p.id)].slice(0, 6));
  }, [productId]);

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

  if (!p) return null;

  const v =
    p.variants.find((x) => x.id === vi) ||
    p.variants.find((x) => x.stock) ||
    p.variants[0];
  const photos = v.photo.split(",");

  return (
    <section className="page-section product-page">
      <small>
        <Link href="/tienda">Tienda</Link> / {p.collection} / {p.name}
      </small>
      <div className="product-layout">
        <div className="product-gallery">
          <button
            className={zoom ? "zoom" : "big"}
            onClick={() => setZoom(!zoom)}
          >
            <img alt={p.name} src={photos[index]} />
          </button>
          {photos.length > 1 && (
            <div className="product-thumbs">
              {photos.map((src, i) => (
                <button
                  key={i}
                  className={i === index ? "active" : ""}
                  onClick={() => setIndex(i)}
                >
                  <img width="72" src={src} alt={"Foto " + (i + 1)} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product-info">
          <small>{p.collection}</small>
          <div className="row spread">
            <h1>{p.name}</h1>
            <button
              aria-label={"Favorito " + p.name}
              onClick={() =>
                setFav(
                  fav.includes(p.id)
                    ? fav.filter((i) => i !== p.id)
                    : [...fav, p.id],
                )
              }
            >
              <Heart
                fill={fav.includes(p.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
          <p className="product-price">
            {money(p.price)}{" "}
            {p.previous > p.price && <del>{money(p.previous)}</del>}
          </p>
          <p>{p.description}. {p.material}.</p>
          <p>Color · {v.color}</p>
          <div className="row">
            {uniq(p.variants.map((x) => x.color)).map((c) => {
              const a =
                p.variants.find((x) => x.color === c && x.stock) ||
                p.variants.find((x) => x.color === c)!;
              return (
                <button
                  key={c}
                  className={"swatch " + (v.color === c ? "picked" : "")}
                  aria-label={c}
                  style={{ background: a.hex }}
                  onClick={() => { setVi(a.id); setQty(1); setIndex(0); }}
                />
              );
            })}
          </div>
          <div className="row flex-wrap">
            {p.variants
              .filter((x) => x.color === v.color)
              .map((x) => (
                <button
                  className={x.id === v.id ? "size chosen" : "size"}
                  disabled={!x.stock}
                  key={x.id}
                  onClick={() => { setVi(x.id); setQty(1); }}
                >
                  {x.size}
                </button>
              ))}
          </div>
          <details>
            <summary>Guía de talles</summary>
            {s.Guía}
          </details>
          <details>
            <summary>Cuidados y envío</summary>
            {p.care} {s.Envíos}
          </details>
          <div className="row">
            <div className="row step">
              <button aria-label="Restar" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
                <Minus />
              </button>
              {qty}
              <button aria-label="Sumar" disabled={qty >= v.stock} onClick={() => setQty(qty + 1)}>
                <Plus />
              </button>
            </div>
            {v.stock <= 2 ? "Últimas unidades · " : ""}
            {v.stock} en stock
          </div>
          <div className="buy">
            <button
              className="dark"
              disabled={!v.stock}
              onClick={() => change(v, qty)}
            >
              Agregar a la bolsa
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <a
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(
                p.name +
                  " " +
                  (typeof window === "undefined" ? "" : window.location.origin) +
                  "/producto/" +
                  p.id,
              )
            }
          >
            Compartir por WhatsApp
          </a>
        </div>
      </div>
      <section data-reveal>
        <h3>Completá tu look</h3>
        <div className="gridcards">
          {items
            .filter((x) => x.category !== p.category)
            .slice(0, 4)
            .map((x) => {
              const ph = x.variants[0].photo.split(",");
              return (
                <article key={x.id}>
                  <Link href={"/producto/" + x.id} className="photo">
                    <Image
                      src={ph[0]}
                      alt={x.name}
                      fill
                      sizes="(max-width:760px) 48vw,25vw"
                      unoptimized={ph[0].startsWith("http")}
                    />
                    <small>Ver producto ＋</small>
                  </Link>
                  <Link href={"/producto/" + x.id}>{x.name}</Link>
                  <p>{money(x.price)}</p>
                </article>
              );
            })}
        </div>
      </section>
    </section>
  );
}
