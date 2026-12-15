"use client";
import { useState as state, useEffect, useRef } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
  ArrowDown,
  MessageCircle,
  SlidersHorizontal,
  Plus,
  Minus,
} from "lucide-react";
import { Product, defaults, money } from "./data";
const uniq = (a: string[]) => Array.from(new Set(a)),
  norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
type V = Product["variants"][number];
function useSaved<T>(key: string, initial: T) {
  const [value, set] = state(initial);
  useEffect(() => {
    try {
      set(JSON.parse(localStorage.getItem(key) || "null") ?? initial);
    } catch {}
  }, []);
  return [
    value,
    (v: T) => {
      set(v);
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {}
    },
  ] as const;
}
export default function Shop({
  items,
  settings: s,
  live,
  start = "",
  offline = false,
}: {
  items: Product[];
  settings: typeof defaults;
  live: boolean;
  start?: string;
  offline?: boolean;
}) {
  const collectionTrack = useRef<HTMLDivElement>(null);
  const [collectionScroll, setCollectionScroll] = state(0);
  const [slide, S] = state(0),
    [top, T] = state(true),
    [intro, I] = state(false),
    [panel, P] = state(start ? "Ficha" : ""),
    [pid, D] = state(start),
    [vi, VV] = state(""),
    [qty, Q] = state(1),
    [index, J] = state(0),
    [zoom, Z] = state(false),
    [f, F] = state<Record<string, string>>({}),
    [limit, L] = state(8),
    [fav, A] = useSaved<string[]>("vel-fav", []),
    [seen, H] = useSaved<string[]>("vel-seen", []),
    [bag, B] = useSaved<Record<string, number>>("vel-bag", {}),
    [code, C] = state(""),
    [pct, R] = state(0),
    [delivery, E] = state("Delivery"),
    [error, err] = state(""),
    [receipt, U] = state(""),
    [busy, W] = state(false),
    [paused, Pause] = state(false);
  const [reduced, setReduced] = state(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  const covers = s.Portadas.split(",").filter(Boolean),
    p = items.find((x) => x.id === pid) || items[0],
    v =
      p?.variants.find((x) => x.id === vi) ||
      p?.variants.find((x) => x.stock) ||
      p?.variants[0],
    photos = v ? productPhotos(p, v.photo) : [],
    phone = s.WhatsApp.replace(/\D/g, ""),
    valid = /^5959\d{8}$/.test(phone);
  const lines = items.flatMap((p) =>
      p.variants
        .filter((v) => bag[v.id] > 0)
        .map((v) => ({ p, v, qty: bag[v.id] })),
    ),
    total = Math.round(
      (lines.reduce((n, l) => n + l.p.price * l.qty, 0) * (100 - pct)) / 100,
    );
  const categories = uniq(items.map((p) => p.category)),
    collections = uniq(items.map((p) => p.collection));
  function open(name = "") {
    P(name);
    Z(false);
    err("");
    document.querySelector("aside")?.scrollTo(0, 0);
  }
  function go(id: string, filter: Record<string, string> = {}) {
    open();
    F(filter);
    L(8);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  }
  function view(x: Product) {
    D(x.id);
    VV("");
    Q(1);
    J(0);
    H([x.id, ...seen.filter((k) => k !== x.id)].slice(0, 6));
    open("Ficha");
  }
  function change(next: V, n: number, old?: V) {
    const copy = { ...bag };
    if (old) delete copy[old.id];
    if (n + (copy[next.id] || 0) > Math.min(99, next.stock))
      return err("Stock insuficiente para esa cantidad.");
    if (n) copy[next.id] = (copy[next.id] || 0) + n;
    B(copy);
    err("");
    return true;
  }
  useEffect(() => {
    try {
      if (
        !start &&
        !sessionStorage.velIntro &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        I(true);
        sessionStorage.velIntro = 1;
      }
    } catch {}
    const timer = setTimeout(() => I(false), 2400);
    const updateHeader = () => T(window.scrollY < 35);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", updateHeader);
    };
  }, []);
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
    const visibility = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle("velisse-in-view", isIntersecting);
      }
    });
    document.querySelectorAll("[data-reveal]").forEach((node) => {
      if (!node.classList.contains("velisse-revealed")) reveal.observe(node);
    });
    document
      .querySelectorAll(".hero, .editorial-strip")
      .forEach((node) => visibility.observe(node));
    return () => {
      reveal.disconnect();
      visibility.disconnect();
    };
  }, [reduced, f.cat, f.col]);
  useEffect(() => {
    if (paused || reduced || panel || covers.length < 2) return;
    const timer = setInterval(() => S((i) => (i + 1) % covers.length), 9000);
    return () => clearInterval(timer);
  }, [paused, reduced, panel, slide, covers.length]);
  useEffect(() => {
    document.body.style.overflow = panel ? "hidden" : "";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") zoom ? Z(false) : open();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, zoom]);
  function heart(x: Product) {
    return (
      <button
        aria-label={"Favorito " + x.name}
        onClick={() =>
          A(fav.includes(x.id) ? fav.filter((i) => i !== x.id) : [...fav, x.id])
        }
      >
        <Heart fill={fav.includes(x.id) ? "currentColor" : "none"} />
      </button>
    );
  }
  function productPhotos(product: Product, photo: string) {
    if (!live && product.id === "siena" && f.cat === "Sastrería") {
      return ["/siena-sastreria.webp"];
    }
    return photo.split(",");
  }
  function cards(arr: Product[]) {
    return (
      <div className="gridcards">
        {arr.map((x) => {
          const [primaryPhoto, alternatePhoto] = productPhotos(
            x,
            x.variants[0].photo,
          );
          return (
            <article key={x.id}>
              <button className="photo" onClick={() => view(x)}>
                <Image
                  src={primaryPhoto}
                  alt={x.name}
                  fill
                  sizes="(max-width:760px) 48vw,25vw"
                  unoptimized={primaryPhoto.startsWith("http")}
                />
                {alternatePhoto && (
                  <img className="alt" alt="" src={alternatePhoto} />
                )}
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
              <button onClick={() => view(x)}>{x.name}</button>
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
  const filtered = items
    .filter(
      (x) =>
        (!f.q ||
          norm(
            [
              x.name,
              x.category,
              x.description,
              x.material,
              x.collection,
              ...x.variants.map((v) => v.color),
            ].join(" "),
          ).includes(norm(f.q))) &&
        (!f.cat || f.cat === x.category) &&
        (!f.col || f.col === x.collection) &&
        (!f.mat || f.mat === x.material) &&
        (!f.max || x.price <= +f.max) &&
        (!f.min || x.price >= +f.min) &&
        (!f.sale || x.previous > x.price) &&
        x.variants.some(
          (v) =>
            (!f.color || v.color === f.color) &&
            (!f.size || v.size === f.size) &&
            (!(f.size || f.available) || v.stock),
        ),
    )
    .sort((a, b) =>
      f.order === "Menor precio"
        ? a.price - b.price
        : f.order === "Mayor precio"
          ? b.price - a.price
          : f.order === "Más vendidos"
            ? b.sold - a.sold
            : 0,
    );
  const filterCount = Object.entries(f).filter(
    ([key, value]) => key !== "order" && value.trim(),
  ).length;
  const initialLimit = f.cat ? 12 : 8;
  const displayLimit = Math.max(limit, initialLimit);
  function filter(key: string, title: string, list: string[]) {
    return (
      <select
        aria-label={title}
        value={f[key] || ""}
        onChange={(e) => F({ ...f, [key]: e.target.value })}
      >
        <option value="">{title}</option>
        {list.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
    );
  }
  async function request(data: any) {
    const res = await fetch("/api/store", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw Error(json.error);
    return json;
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    W(true);
    const details = Object.fromEntries(new FormData(e.currentTarget)),
      trap = details.website;
    delete details.website;
    try {
      const id = live
        ? (
            await request({
              action: "order",
              trap,
              details,
              lines: lines.map((l) => ({ id: l.v.id, qty: l.qty })),
              total,
              code,
            })
          ).id
        : "DEMO";
      const msg = [
        "¡Hola! Me gustaría realizar el pedido #" + id,
        ...lines.map((l) =>
          [
            l.p.name,
            l.v.color,
            "Talle " + l.v.size,
            l.qty + " × " + money(l.p.price),
          ].join(" · "),
        ),
        "Total " + money(total),
        ...Object.entries(details).map(([k, v]) => k + " — " + v),
        "Quedo pendiente de la confirmación. ¡Gracias!",
      ].join("\n");
      U(msg);
      open("Resumen");
      B({});
      C("");
      R(0);
      if (live && valid)
        window.location.assign(
          "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg),
        );
    } catch (ex: any) {
      err(ex.message);
    } finally {
      W(false);
    }
  }
  const step = (n: number, set: (n: number) => void, max: number) => (
    <div className="row step">
      <button aria-label="Restar" disabled={n <= 1} onClick={() => set(n - 1)}>
        <Minus />
      </button>
      {n}
      <button aria-label="Sumar" disabled={n >= max} onClick={() => set(n + 1)}>
        <Plus />
      </button>
    </div>
  );
  return (
    <>
      {intro && (
        <div className="intro">
          <b>{s.Marca}</b>
        </div>
      )}
      <header className={top ? "" : "solid"}>
        <nav>
          <div className="row">
            <button aria-label="Menú" onClick={() => open("Menú")}>
              <Menu />
            </button>
            <button className="wide" onClick={() => go("shop")}>
              Tienda
            </button>
            <button className="wide" onClick={() => go("looks")}>
              Colecciones
            </button>
          </div>
          <button className="logo" onClick={() => go("home")}>
            {s.Logo ? <img src={s.Logo} alt={s.Marca} /> : s.Marca}
          </button>
          <div className="row">
            <button aria-label="Buscar" onClick={() => open("Buscar")}>
              <Search />
            </button>
            <button
              className="wide"
              aria-label="Favoritos"
              onClick={() => open("Favoritos")}
            >
              <Heart fill={fav.length ? "currentColor" : "none"} />
            </button>
            <button
              className="row"
              aria-label="Bolsa"
              onClick={() => open("Bolsa")}
            >
              <ShoppingBag /> {lines.reduce((n, l) => n + l.qty, 0)}
            </button>
          </div>
        </nav>
      </header>
      <main id="home">
        <div className="hero">
          <div className="back">
            {covers[slide] &&
              (covers[slide].endsWith(".mp4") ? (
                <video
                  key={covers[slide]}
                  src={covers[slide]}
                  muted
                  loop
                  autoPlay={!reduced}
                  playsInline
                />
              ) : (
                <img
                  alt=""
                  key={covers[slide]}
                  src={covers[slide]}
                  fetchPriority="high"
                />
              ))}
          </div>
          <div className="copy" key={slide + String(intro)}>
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
            <button
              className="cta"
              onClick={() =>
                go(
                  "shop",
                  slide && collections[slide]
                    ? { col: collections[slide] }
                    : {},
                )
              }
            >
              Descubrir colección <ArrowRight />
            </button>
          </div>
          <div className="controls row">
            <div className="row">
              <button
                aria-label="Anterior"
                onClick={() => S((slide + covers.length - 1) % covers.length)}
              >
                <ArrowLeft />
              </button>
              <button
                aria-label="Siguiente"
                onClick={() => S((slide + 1) % covers.length)}
              >
                <ArrowRight />
              </button>
              <span>0{slide + 1}</span>
              <button
                className="bar"
                aria-label={paused ? "Reproducir" : "Pausar"}
                onClick={() => Pause(!paused)}
              >
                <i
                  style={{ width: (100 * (slide + 1)) / covers.length + "%" }}
                />
              </button>
              0{covers.length}
            </div>
            <button className="row" onClick={() => go("shop")}>
              Explorar <ArrowDown />
            </button>
          </div>
        </div>
        <section id="looks" aria-labelledby="collections-title">
          <h2 id="collections-title" data-reveal>
            Colecciones
          </h2>
          <div
            className="looks"
            id="collection-track"
            ref={collectionTrack}
            onScroll={(event) => {
              const track = event.currentTarget;
              const distance = track.scrollWidth - track.clientWidth;
              setCollectionScroll(
                distance ? (100 * track.scrollLeft) / distance : 0,
              );
            }}
          >
            {collections.map((c, collectionIndex) => (
              <button key={c} onClick={() => go("shop", { col: c })}>
                <img
                  alt=""
                  loading="lazy"
                  src={
                    live
                      ? items
                          .find((p) => p.collection === c)!
                          .variants[0].photo.split(",")[0]
                      : "/coleccion-" + (collectionIndex + 1) + ".webp"
                  }
                />
                <em>
                  {c} <span aria-hidden="true">↗</span>
                </em>
              </button>
            ))}
          </div>
          {collections.length > 1 && (
            <input
              className="collection-scroll"
              type="range"
              min={0}
              max={100}
              step={1}
              value={collectionScroll}
              aria-label="Desplazar colecciones"
              aria-controls="collection-track"
              onChange={(event) => {
                const track = collectionTrack.current;
                if (track) {
                  const progress = Number(event.currentTarget.value);
                  setCollectionScroll(progress);
                  track.scrollLeft =
                    (progress / 100) * (track.scrollWidth - track.clientWidth);
                }
              }}
            />
          )}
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
        <section id="shop">
          <small>{s.Marca} / Boutique</small>
          <div className="row spread">
            <h2
              id="catalog-title"
              tabIndex={-1}
              key={f.col || f.cat || "nuevos-ingresos"}
              data-reveal
            >
              {f.col || f.cat || "Nuevos ingresos"}
            </h2>
            <button
              className="row shop-filter"
              data-filtered={filterCount > 0}
              aria-haspopup="dialog"
              onClick={() => open("Buscar")}
            >
              <SlidersHorizontal /> Filtros
              {filterCount > 0 && <span>({filterCount})</span>}
            </button>
          </div>
          <div className="strip">
            {["Todas", ...categories].map((c, i) => (
              <button
                key={c}
                className={(f.cat || "Todas") === c ? "active" : ""}
                onClick={() => {
                  F(i ? { cat: c } : {});
                  L(8);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          {cards(filtered.slice(0, displayLimit))}
          {!filtered.length && (
            <button onClick={() => F({})}>
              Sin resultados · Ver todas las prendas
            </button>
          )}
          {(filtered.length > displayLimit ||
            (displayLimit > initialLimit &&
              filtered.length > initialLimit)) && (
            <div className="catalog-controls">
              {filtered.length > displayLimit && (
                <button className="more" onClick={() => L(displayLimit + 8)}>
                  Ver más prendas ↓
                </button>
              )}
              {displayLimit > initialLimit &&
                filtered.length > initialLimit && (
                  <button
                    className="more"
                    onClick={() => {
                      L(initialLimit);
                      document
                        .getElementById("catalog-title")
                        ?.focus({ preventScroll: true });
                      document.getElementById("shop")?.scrollIntoView({
                        behavior: reduced ? "instant" : "smooth",
                      });
                    }}
                  >
                    Ver menos prendas ↑
                  </button>
                )}
            </div>
          )}
        </section>
        {items.some((i) => i.sold > 0) && (
          <section>
            <h2>Más vendidos</h2>
            {cards(
              items
                .filter((i) => i.sold)
                .sort((a, b) => b.sold - a.sold)
                .slice(0, 4),
            )}
          </section>
        )}
        <footer>
          <h2>{s.Marca}</h2>
          <p>{s.Historia}</p>
          <p>
            {s.Ubicación} · {s.Horarios}
          </p>
          <p>
            {s.Envíos} {s.Pagos.replaceAll(",", " · ")}
          </p>
          {s.Instagram.startsWith("https://") && (
            <a href={s.Instagram}>Instagram</a>
          )}{" "}
          {!offline && <a href="/admin">Administración</a>}
        </footer>
      </main>
      {valid && (
        <a className="wa" aria-label="WhatsApp" href={"https://wa.me/" + phone}>
          <MessageCircle />
        </a>
      )}
      {panel && (
        <>
          <button
            className="shade"
            aria-label="Cerrar ventana"
            onClick={() => open()}
          />
          <aside
            role="dialog"
            aria-modal="true"
            className={
              "shop-drawer " +
              (panel === "Ficha"
                ? "detail"
                : panel === "Buscar"
                  ? "shop-filter-panel"
                  : panel === "Bolsa"
                    ? "shop-bag-panel"
                    : "")
            }
            data-filtered={panel === "Buscar" && filterCount > 0}
          >
            <div className="row spread">
              <small>{panel === "Ficha" ? s.Marca : panel}</small>
              <button autoFocus onClick={() => open()} aria-label="Cerrar">
                <X />
              </button>
            </div>
            {panel === "Menú" && (
              <div className="menu">
                <button onClick={() => go("shop")}>Tienda</button>
                {categories.map((c) => (
                  <button key={c} onClick={() => go("shop", { cat: c })}>
                    {c}
                  </button>
                ))}
                <button onClick={() => go("looks")}>Colecciones</button>
                <button onClick={() => open("Favoritos")}>Favoritos</button>
              </div>
            )}
            {panel === "Favoritos" &&
              (fav.length ? (
                cards(items.filter((x) => fav.includes(x.id)))
              ) : (
                <p>Guardá tus prendas favoritas con el corazón.</p>
              ))}
            {panel === "Buscar" && (
              <div className="form">
                <input
                  autoFocus
                  placeholder="Buscar prendas"
                  value={f.q || ""}
                  onChange={(e) => F({ ...f, q: e.target.value })}
                />
                {filter("cat", "Categoría", categories)}
                {filter("col", "Colección", collections)}
                {filter("mat", "Material", uniq(items.map((i) => i.material)))}
                {filter(
                  "size",
                  "Talle",
                  uniq(items.flatMap((i) => i.variants.map((v) => v.size))),
                )}
                {filter(
                  "color",
                  "Color",
                  uniq(items.flatMap((i) => i.variants.map((v) => v.color))),
                )}
                {filter("order", "Novedades", [
                  "Menor precio",
                  "Mayor precio",
                  "Más vendidos",
                ])}
                {["min", "max"].map((k) => (
                  <input
                    type="number"
                    key={k}
                    placeholder={
                      k === "min" ? "Precio mínimo" : "Precio máximo"
                    }
                    value={f[k] || ""}
                    onChange={(e) => F({ ...f, [k]: e.target.value })}
                  />
                ))}
                {filter("sale", "Todos los precios", ["En oferta"])}
                {filter("available", "Cualquier disponibilidad", ["En stock"])}
                <button onClick={() => F({})}>Limpiar filtros</button>
                <button className="dark" onClick={() => go("shop", f)}>
                  Ver {filtered.length} resultados
                </button>
                {cards(filtered.slice(0, 4))}
              </div>
            )}
            {panel === "Ficha" && p && (
              <>
                <div className="pair">
                  <div>
                    <button
                      className={zoom ? "zoom" : "big"}
                      onClick={() => Z(!zoom)}
                    >
                      <img alt={p.name} src={photos[index]} />
                    </button>
                    {photos.length > 1 &&
                      photos.map((src, i) => (
                        <button key={i} onClick={() => J(i)}>
                          <img width="54" src={src} alt={"Foto " + (i + 1)} />
                        </button>
                      ))}
                  </div>
                  <div className="form">
                    <small>{p.collection}</small>
                    <div className="row spread">
                      <h2>{p.name}</h2>
                      {heart(p)}
                    </div>
                    <p>
                      {money(p.price)}{" "}
                      {p.previous > p.price && <del>{money(p.previous)}</del>}
                    </p>
                    <p>
                      {p.description}. {p.material}.
                    </p>
                    <p>Color · {v.color}</p>
                    <div className="row">
                      {uniq(p.variants.map((x) => x.color)).map((c) => {
                        const a =
                          p.variants.find((x) => x.color === c && x.stock) ||
                          p.variants.find((x) => x.color === c)!;
                        return (
                          <button
                            key={c}
                            className={
                              "swatch " + (v.color === c ? "picked" : "")
                            }
                            aria-label={c}
                            style={{ background: a.hex }}
                            onClick={() => {
                              VV(a.id);
                              Q(1);
                              J(0);
                            }}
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
                            onClick={() => {
                              VV(x.id);
                              Q(1);
                            }}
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
                      {step(qty, Q, v.stock)}
                      {v.stock <= 2 ? "Últimas unidades · " : ""}
                      {v.stock} en stock
                    </div>
                    <div className="buy">
                      <button
                        className="dark"
                        disabled={!v.stock}
                        onClick={() => change(v, qty) && open("Bolsa")}
                      >
                        Agregar a la bolsa
                      </button>
                    </div>
                    <button
                      disabled={!v.stock}
                      onClick={() => change(v, qty) && open("Pedido")}
                    >
                      Comprar por WhatsApp
                    </button>
                    {!offline && (
                      <>
                        <a href={"/producto/" + p.id}>
                          Abrir página del producto ↗
                        </a>
                        <a
                          href={
                            "https://wa.me/?text=" +
                            encodeURIComponent(
                              p.name +
                                " " +
                                (typeof window === "undefined"
                                  ? ""
                                  : window.location.origin) +
                                "/producto/" +
                                p.id,
                            )
                          }
                        >
                          Compartir por WhatsApp
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <h3>Completá tu look</h3>
                {cards(
                  items.filter((x) => x.category !== p.category).slice(0, 4),
                )}
                <h3>Prendas similares</h3>
                {cards(
                  items
                    .filter((x) => x.category === p.category && x !== p)
                    .slice(0, 4),
                )}
                {seen.length > 1 && (
                  <>
                    <h3>Vistos recientemente</h3>
                    {cards(items.filter((x) => x !== p && seen.includes(x.id)))}
                  </>
                )}
              </>
            )}
            {panel === "Bolsa" &&
              (lines.length ? (
                <div className="form">
                  {lines.map(({ p, v, qty }) => (
                    <div key={v.id} className="line">
                      <img src={productPhotos(p, v.photo)[0]} alt="" />
                      <div>
                        <b>{p.name}</b>
                        <p>
                          {money(p.price)} · {money(p.price * qty)}
                        </p>
                        <select
                          aria-label="Color y talle"
                          value={v.id}
                          onChange={(e) =>
                            change(
                              p.variants.find((x) => x.id === e.target.value)!,
                              qty,
                              v,
                            )
                          }
                        >
                          {p.variants.map((x) => (
                            <option
                              value={x.id}
                              disabled={x.stock < qty}
                              key={x.id}
                            >
                              {x.color} / {x.size}
                            </option>
                          ))}
                        </select>
                        <div className="row">
                          {step(qty, (n) => change(v, n, v), v.stock)}
                          <button onClick={() => change(v, 0, v)}>
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  <input
                    placeholder="Cupón"
                    value={code}
                    onChange={(e) => {
                      C(e.target.value.toUpperCase().trim());
                      R(0);
                    }}
                  />
                  <button
                    onClick={async () => {
                      try {
                        R(
                          live
                            ? (await request({ action: "coupon", code }))
                                .percent
                            : code === "VELISSE10"
                              ? 10
                              : 0,
                        );
                        err(
                          !live && code !== "VELISSE10" ? "Cupón inválido" : "",
                        );
                      } catch {
                        err("Cupón inválido");
                      }
                    }}
                  >
                    Aplicar cupón {pct ? pct + "%" : ""}
                  </button>
                  <h3>Total · {money(total)}</h3>
                  {s.Envíos}
                  <button
                    className="dark"
                    onClick={() => {
                      if (!pct) C("");
                      open("Pedido");
                    }}
                  >
                    Finalizar pedido
                  </button>
                  <button onClick={() => open()}>Seguir comprando</button>
                </div>
              ) : (
                <button onClick={() => go("shop")}>
                  Tu bolsa está vacía · Explorar tienda
                </button>
              ))}
            {panel === "Pedido" && (
              <form className="checkout-card" onSubmit={submit}>
                <h3>{money(total)}</h3>
                {!live && "Simulación · Usá datos ficticios."}
                <input name="website" hidden />
                <select
                  name="Entrega"
                  value={delivery}
                  onChange={(e) => E(e.target.value)}
                >
                  <option>Delivery</option>
                  <option>Retiro</option>
                </select>
                {[
                  "Nombre",
                  "Teléfono",
                  "Ciudad",
                  "Barrio",
                  ...(delivery === "Delivery" ? ["Dirección"] : []),
                  "Observaciones",
                ].map((k) => (
                  <input
                    name={k}
                    maxLength={180}
                    pattern={k === "Teléfono" ? "[+0-9 ]{8,18}" : undefined}
                    placeholder={
                      k === "Nombre"
                        ? "Nombre y apellido"
                        : k === "Teléfono"
                          ? "+595 · Teléfono"
                          : k
                    }
                    required={k !== "Observaciones"}
                    key={k}
                  />
                ))}
                <select name="Pago">
                  {s.Pagos.split(",").map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button className="dark" disabled={busy || (live && !valid)}>
                  {live
                    ? valid
                      ? "Guardar y abrir WhatsApp"
                      : "Falta configurar WhatsApp"
                    : "Ver mensaje de prueba"}
                </button>
                <button type="button" onClick={() => open("Bolsa")}>
                  Volver a la bolsa
                </button>
              </form>
            )}
            {panel === "Resumen" && (
              <>
                <p>
                  {live
                    ? "Pedido pendiente de confirmación"
                    : "Simulación · No se guardó ni envió el pedido"}
                </p>
                <pre className="checkout-card">{receipt}</pre>
                {live && valid && (
                  <a
                    href={
                      "https://wa.me/" +
                      phone +
                      "?text=" +
                      encodeURIComponent(receipt)
                    }
                  >
                    Abrir WhatsApp
                  </a>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </aside>
        </>
      )}
    </>
  );
}
