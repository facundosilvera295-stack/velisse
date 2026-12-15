"use client";
import { useState as state, useEffect } from "react";
import Image from "next/image";
import {
  Heart,
  X,
  Search,
  SlidersHorizontal,
  Plus,
  Minus,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useStore } from "../store-context";
import { Product, money } from "../data";

const uniq = (a: string[]) => Array.from(new Set(a));
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

type V = Product["variants"][number];

export default function Drawers({
  panel,
  setPanel,
  productId,
  setProductId,
}: {
  panel: string;
  setPanel: (p: string) => void;
  productId: string;
  setProductId: (id: string) => void;
}) {
  const store = useStore();
  const {
    items,
    settings: s,
    live,
    ordersAvailable,
    bag,
    setBag,
    fav,
    setFav,
    seen,
    setSeen,
    lines,
    total,
    code,
    setCode,
    pct,
    setPct,
    reduced,
    categories,
    collections,
    phone,
    valid,
    change,
    error,
    setError,
  } = store;

  const [vi, setVi] = state("");
  const [qty, setQty] = state(1);
  const [index, setIndex] = state(0);
  const [zoom, setZoom] = state(false);
  const [f, setF] = state<Record<string, string>>({});
  const [delivery, setDelivery] = state("Delivery");
  const [busy, setBusy] = state(false);
  const [receipt, setReceipt] = state("");

  const p = items.find((x) => x.id === productId) || items[0];
  const v =
    p?.variants.find((x) => x.id === vi) ||
    p?.variants.find((x) => x.stock) ||
    p?.variants[0];
  const photos = v ? productPhotos(p, v.photo) : [];

  function open(name = "") {
    setPanel(name);
    setZoom(false);
    setError("");
    document.querySelector("aside")?.scrollTo(0, 0);
  }

  function view(x: Product) {
    setProductId(x.id);
    setVi("");
    setQty(1);
    setIndex(0);
    setSeen([x.id, ...seen.filter((k) => k !== x.id)].slice(0, 6));
    open("Ficha");
  }

  function productPhotos(product: Product, photo: string) {
    return photo.split(",");
  }

  useEffect(() => {
    document.body.style.overflow = panel ? "hidden" : "";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") zoom ? setZoom(false) : open();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, zoom]);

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
                    ? "−" +
                      Math.round(100 - (100 * x.price) / x.previous) +
                      "%"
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

  function filter(key: string, title: string, list: string[]) {
    return (
      <select
        aria-label={title}
        value={f[key] || ""}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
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
    setBusy(true);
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
      setReceipt(msg);
      open("Resumen");
      setBag({});
      setCode("");
      setPct(0);
      if (live && valid)
        window.location.assign(
          "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg),
        );
    } catch (ex: any) {
      setError(ex.message);
    } finally {
      setBusy(false);
    }
  }

  const stepControl = (n: number, set: (n: number) => void, max: number) => (
    <div className="row step">
      <button aria-label="Restar" disabled={n <= 1} onClick={() => set(n - 1)}>
        <Minus />
      </button>
      {n}
      <button
        aria-label="Sumar"
        disabled={n >= max}
        onClick={() => set(n + 1)}
      >
        <Plus />
      </button>
    </div>
  );

  if (!panel) return null;

  return (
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
              onChange={(e) => setF({ ...f, q: e.target.value })}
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
                onChange={(e) => setF({ ...f, [k]: e.target.value })}
              />
            ))}
            {filter("sale", "Todos los precios", ["En oferta"])}
            {filter("available", "Cualquier disponibilidad", ["En stock"])}
            <button onClick={() => setF({})}>Limpiar filtros</button>
            <Link
              href="/tienda"
              className="dark"
              onClick={() => open()}
              style={{ display: "block", textAlign: "center" }}
            >
              Ver {filtered.length} resultados
            </Link>
            {cards(filtered.slice(0, 4))}
          </div>
        )}
        {panel === "Ficha" && p && (
          <>
            <div className="pair">
              <div>
                <button
                  className={zoom ? "zoom" : "big"}
                  onClick={() => setZoom(!zoom)}
                >
                  <img alt={p.name} src={photos[index]} />
                </button>
                {photos.length > 1 &&
                  photos.map((src, i) => (
                    <button key={i} onClick={() => setIndex(i)}>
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
                          setVi(a.id);
                          setQty(1);
                          setIndex(0);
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
                          setVi(x.id);
                          setQty(1);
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
                  {stepControl(qty, setQty, v.stock)}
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
                <Link href={"/producto/" + p.id} onClick={() => open()}>
                  Abrir página del producto ↗
                </Link>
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
                      {stepControl(qty, (n) => change(v, n, v), v.stock)}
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
                  setCode(e.target.value.toUpperCase().trim());
                  setPct(0);
                }}
              />
              <button
                onClick={async () => {
                  try {
                    setPct(
                      live
                        ? (await request({ action: "coupon", code }))
                            .percent
                        : code === "VELISSE10"
                          ? 10
                          : 0,
                    );
                    setError(
                      !live && code !== "VELISSE10" ? "Cupón inválido" : "",
                    );
                  } catch {
                    setError("Cupón inválido");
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
                  if (!pct) setCode("");
                  open("Pedido");
                }}
              >
                Finalizar pedido
              </button>
              <button onClick={() => open()}>Seguir comprando</button>
            </div>
          ) : (
            <Link href="/tienda" onClick={() => open()}>
              Tu bolsa está vacía · Explorar tienda
            </Link>
          ))}
        {panel === "Pedido" && live && !ordersAvailable && (
          <div className="checkout-card">
            <p>Los pedidos en línea todavía no están habilitados.</p>
            <button onClick={() => open("Bolsa")}>Volver a la bolsa</button>
          </div>
        )}
        {panel === "Pedido" && (!live || ordersAvailable) && (
          <form className="checkout-card" onSubmit={submit}>
            <h3>{money(total)}</h3>
            {!live && "Simulación · Usá datos ficticios."}
            <input name="website" hidden />
            <select
              name="Entrega"
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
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
  );
}
