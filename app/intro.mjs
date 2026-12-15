export function introScript(preview = false) {
  const home = preview ? "true" : 'location.pathname === "/"';
  return `(() => {
    if (!(${home}) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (sessionStorage.getItem("velIntro")) return;
      sessionStorage.setItem("velIntro", "1");
    } catch {}
    document.documentElement.dataset.velisseIntro = "playing";
    document.addEventListener("animationend", function finish(event) {
      if (event.animationName !== "curtain" || !event.target.classList.contains("intro")) return;
      delete document.documentElement.dataset.velisseIntro;
      document.removeEventListener("animationend", finish);
    });
  })();`;
}
