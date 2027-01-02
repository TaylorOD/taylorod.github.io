// The gameplay clips. They only play while you can see them and never on their own with reduced motion
(() => {
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const trailer = $("trailer"), sound = $("sound"), stop = $("stop"), clips = [...document.querySelectorAll("video.clip")];
  let held = calm.matches;                                        // one button stops every clip on the page
  const seen = new Set();
  const go = (v) => { if (!held && seen.has(v)) v.play().catch(() => {}); else v.pause(); };
  const label = () => { stop.textContent = held ? "PLAY CLIPS" : "PAUSE"; };
  const see = new IntersectionObserver((es) => es.forEach((e) => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); go(e.target); }), { threshold: 0.25 });
  clips.forEach((v) => see.observe(v));
  stop.addEventListener("click", () => { held = !held; label(); clips.forEach(go); });
  sound.addEventListener("click", () => {
    trailer.muted = !trailer.muted; sound.textContent = trailer.muted ? "SOUND ON" : "SOUND OFF";
    if (!trailer.muted) { trailer.currentTime = 0; held = false; label(); clips.forEach(go); }
  });
  calm.addEventListener("change", () => { held = calm.matches; label(); clips.forEach(go); });
  label();
})();
