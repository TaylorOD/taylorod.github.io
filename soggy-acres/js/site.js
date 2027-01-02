// Loops only run while their section is on screen, and the game starts loading once you reach for PLAY
(() => {
  const see = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting)), { rootMargin: "80px" });
  document.querySelectorAll("main > section, footer").forEach((s) => see.observe(s));
  // AFTER DARK crashes into the gate the first time you see it
  const gate = document.querySelector(".gatescene");
  if (gate && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    gate.classList.add("wait");
    const hit = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { hit.disconnect(); gate.classList.replace("wait", "hit"); } }, { threshold: 0.7 });
    hit.observe(gate);
  }
})();
