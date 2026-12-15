"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { StoreProvider, useStore } from "../store-context";
import Nav from "./nav";
import Drawers from "./drawers";
import Footer from "./footer";
import PageTransition from "./page-transition";
import { Product, defaults } from "../data";

function ShellInner({ children }: { children: React.ReactNode }) {
  const { valid, phone, seen, setSeen } = useStore();
  const [panel, setPanel] = useState("");
  const [productId, setProductId] = useState("");

  return (
    <>
      <Nav onSearch={() => setPanel("Buscar")} onBag={() => setPanel("Bolsa")} />
      <PageTransition>
        <main>{children}</main>
      </PageTransition>
      <Footer />
      {valid && (
        <a className="wa" aria-label="WhatsApp" href={"https://wa.me/" + phone}>
          <MessageCircle />
        </a>
      )}
      <Drawers
        panel={panel}
        setPanel={setPanel}
        productId={productId}
        setProductId={setProductId}
      />
    </>
  );
}

export default function StoreShell({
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
  return (
    <StoreProvider
      items={items}
      settings={settings}
      live={live}
      ordersAvailable={ordersAvailable}
    >
      <ShellInner>{children}</ShellInner>
    </StoreProvider>
  );
}
