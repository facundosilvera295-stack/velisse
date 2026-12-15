"use client";
import Link from "next/link";
import { useStore } from "../store-context";

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
    </svg>
  );
}

export default function Footer() {
  const { settings: s, categories, collections, phone, valid } = useStore();

  const instagramUrl = s.Instagram?.startsWith("https://") ? s.Instagram : "#";
  const whatsappUrl = valid ? "https://wa.me/" + phone : "#";

  return (
    <footer>
      <div className="footer-grid">
        <div className="footer-col">
          <h4>Tienda</h4>
          {categories.map((c) => (
            <Link key={c} href={"/tienda?cat=" + encodeURIComponent(c)}>
              {c}
            </Link>
          ))}
        </div>
        <div className="footer-col">
          <h4>Colecciones</h4>
          {collections.map((c) => (
            <Link key={c} href={"/colecciones?col=" + encodeURIComponent(c)}>
              {c}
            </Link>
          ))}
        </div>
        <div className="footer-col">
          <h4>Información</h4>
          <Link href="/nosotros">Nosotros</Link>
          <Link href="/contacto">Contacto</Link>
        </div>
        <div className="footer-col">
          <h4>Síguenos</h4>
          <a href={instagramUrl} className="footer-social">
            <InstagramIcon /> Instagram
          </a>
          <a href="#" className="footer-social">
            <FacebookIcon /> Facebook
          </a>
          <a href={whatsappUrl} className="footer-social">
            <WhatsAppIcon /> WhatsApp
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>{s.Ubicación} · {s.Horarios}</p>
        <p>© {s.Marca} — Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
