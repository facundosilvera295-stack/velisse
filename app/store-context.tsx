"use client";
import { createContext, useContext, useState as state, useEffect, useRef, useCallback } from "react";
import { Product, defaults, money } from "./data";

type V = Product["variants"][number];
type StoreState = {
  items: Product[];
  settings: typeof defaults;
  live: boolean;
  ordersAvailable: boolean;
  bag: Record<string, number>;
  setBag: (b: Record<string, number>) => void;
  fav: string[];
  setFav: (f: string[]) => void;
  seen: string[];
  setSeen: (s: string[]) => void;
  lines: { p: Product; v: V; qty: number }[];
  total: number;
  code: string;
  setCode: (c: string) => void;
  pct: number;
  setPct: (n: number) => void;
  reduced: boolean;
  categories: string[];
  collections: string[];
  phone: string;
  valid: boolean;
  change: (next: V, n: number, old?: V) => boolean;
  error: string;
  setError: (e: string) => void;
};

const StoreContext = createContext<StoreState>(null!);
export const useStore = () => useContext(StoreContext);

const uniq = (a: string[]) => Array.from(new Set(a));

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

export function StoreProvider({
  children,
  items,
  settings,
  live,
  ordersAvailable = false,
}: {
  children: React.ReactNode;
  items: Product[];
  settings: typeof defaults;
  live: boolean;
  ordersAvailable?: boolean;
}) {
  const [fav, setFav] = useSaved<string[]>("vel-fav", []);
  const [seen, setSeen] = useSaved<string[]>("vel-seen", []);
  const [bag, setBag] = useSaved<Record<string, number>>("vel-bag", {});
  const [code, setCode] = state("");
  const [pct, setPct] = state(0);
  const [error, setError] = state("");
  const [reduced, setReduced] = state(false);

  useEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(pref.matches);
    update();
    pref.addEventListener("change", update);
    return () => pref.removeEventListener("change", update);
  }, []);

  const phone = settings.WhatsApp.replace(/\D/g, "");
  const valid = /^5959\d{8}$/.test(phone);

  const lines = items.flatMap((p) =>
    p.variants
      .filter((v) => bag[v.id] > 0)
      .map((v) => ({ p, v, qty: bag[v.id] })),
  );
  const total = Math.round(
    (lines.reduce((n, l) => n + l.p.price * l.qty, 0) * (100 - pct)) / 100,
  );

  const categories = uniq(items.map((p) => p.category));
  const collections = uniq(items.map((p) => p.collection));

  const change = useCallback(
    (next: V, n: number, old?: V) => {
      const copy = { ...bag };
      if (old) delete copy[old.id];
      if (n + (copy[next.id] || 0) > Math.min(99, next.stock)) {
        setError("Stock insuficiente para esa cantidad.");
        return false;
      }
      if (n) copy[next.id] = (copy[next.id] || 0) + n;
      setBag(copy);
      setError("");
      return true;
    },
    [bag],
  );

  return (
    <StoreContext.Provider
      value={{
        items,
        settings,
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
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
