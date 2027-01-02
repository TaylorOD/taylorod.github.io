// Pixel sizes. Every picture is drawn at a whole number of screen pixels per art pixel, so pick those before first paint
(() => {
  const html = document.documentElement, root = html.style;
  let lastW = 0;
  const set = (force) => {
    const w = html.clientWidth || innerWidth, h = innerHeight, d = window.devicePixelRatio || 1;
    const up = (v) => Math.ceil(v * d - 1e-6) / d, down = (v) => Math.floor(v * d + 1e-6) / d;
    const phone = w < 700;
    // a phone's address bar sliding away changes the height only, and the art must not jump for that
    if (!force && phone && w === lastW) return;
    lastW = w;
    const k = phone ? Math.max(2, down((h - 330) / 207)) : up(w / 480);     // the night scenes
    const hero = phone ? Math.max(1, down(w / 240)) : k;                     // the title scene
    const logo = phone ? hero : Math.max(2, Math.min(k, down((h - 200) / 127)));
    root.setProperty("--k", k); root.setProperty("--hk", hero); root.setProperty("--logo", logo); root.setProperty("--vh", h + "px");
  };
  set(true); addEventListener("resize", () => set(false)); addEventListener("orientationchange", () => setTimeout(() => set(true), 250));
  html.classList.add("js");
})();
