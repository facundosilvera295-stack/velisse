"use client";
import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { useStore } from "../../store-context";

export default function ContactoPage() {
  const { settings: s, phone, valid, reduced } = useStore();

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
    <section className="page-section contact-page">
      <small>VÉLISSE / Contacto</small>
      <h2 data-reveal>Contacto</h2>
      <div className="contact-content" data-reveal>
        <div className="contact-info">
          <div>
            <h4>Ubicación</h4>
            <p>{s.Ubicación}</p>
          </div>
          <div>
            <h4>Horarios</h4>
            <p>{s.Horarios}</p>
          </div>
          {valid && (
            <div>
              <h4>WhatsApp</h4>
              <a href={"https://wa.me/" + phone} className="cta">
                <MessageCircle /> Escribinos por WhatsApp
              </a>
            </div>
          )}
          {s.Instagram.startsWith("https://") && (
            <div>
              <h4>Instagram</h4>
              <a href={s.Instagram}>Seguinos en Instagram ↗</a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
