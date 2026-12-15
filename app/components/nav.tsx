"use client";
import { useState as state, useEffect } from "react";
import { Search, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "../store-context";

export default function Nav({ onSearch, onBag }: { onSearch: () => void; onBag: () => void }) {
  const { settings: s, lines } = useStore();
  const [top, setTop] = state(true);
  const pathname = usePathname();
  const isHome = pathname === "/";

  useEffect(() => {
    const update = () => setTop(window.scrollY < 35);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const headerClass = isHome
    ? top
      ? "hero-top"
      : "solid scrolled"
    : "solid scrolled";

  return (
    <header className={headerClass}>
      <nav>
        <Link href="/" className="logo">
          {s.Logo ? <img src={s.Logo} alt={s.Marca} /> : s.Marca}
        </Link>
        <div className="nav-links row">
          <Link href="/tienda">Tienda</Link>
          <Link href="/colecciones">Colecciones</Link>
          <Link href="/novedades">Novedades</Link>
        </div>
        <div className="nav-actions row">
          <button aria-label="Buscar" onClick={onSearch}>
            <Search />
          </button>
          <button className="row" aria-label="Bolsa" onClick={onBag}>
            <ShoppingBag /> {lines.reduce((n, l) => n + l.qty, 0)}
          </button>
        </div>
      </nav>
    </header>
  );
}
