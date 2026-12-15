"use client";
import { useEffect } from "react";
import { useStore } from "../../store-context";

export default function NosotrosPage() {
  const { settings: s, reduced } = useStore();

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
    <section className="page-section about-page">
      <small>VÉLISSE / Nosotros</small>
      <h2 data-reveal>{s.Marca}</h2>
      <div className="about-content">
        <p className="about-text" data-reveal>
          {s.Historia}
        </p>
        <div className="about-details" data-reveal>
          <div>
            <h4>Ubicación</h4>
            <p>{s.Ubicación}</p>
          </div>
          <div>
            <h4>Horarios</h4>
            <p>{s.Horarios}</p>
          </div>
          <div>
            <h4>Envíos</h4>
            <p>{s.Envíos}</p>
          </div>
          <div>
            <h4>Medios de pago</h4>
            <p>{s.Pagos.replaceAll(",", " · ")}</p>
          </div>
        </div>
        {s.Instagram.startsWith("https://") && (
          <a href={s.Instagram} className="cta" data-reveal>
            Seguinos en Instagram ↗
          </a>
        )}
      </div>
    </section>
  );
}
