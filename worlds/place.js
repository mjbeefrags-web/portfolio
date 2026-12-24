// The worlds behind Services, About, Contact and the project pages. The page scrolls normally;
// each .window shows its world, and the next world opens over it as its window arrives.
import { clamp, ease } from "./math.js";
import { painter } from "./painter.js";
const root = document.documentElement, main = document.querySelector("main.place");
let over = false;
const stills = () => { over = true; root.classList.remove("live", "ready"); };
if (main && root.classList.contains("live")) { try { start(); } catch (e) { console.warn("Worlds: showing pictures instead.", e); stills(); } }

function start() {
  const canvas = main.querySelector("canvas"), P = painter(canvas, stills, () => over); if (!P) return stills();
  const views = [...main.querySelectorAll(".window")].map((el) => ({ el, world: el.dataset.world, built: (el.dataset.built ?? "1 1 1").split(" ").map(Number), top: 0, high: 1 }));
  const stars = [...document.querySelectorAll("#brief [data-star]")];
  let scale = Math.min(devicePixelRatio || 1, 1.5), tall = 1, running = false, last = 0, slow = [], eager = 0, at = 0;
  const measure = () => { tall = canvas.clientHeight || innerHeight; for (const v of views) { const r = v.el.getBoundingClientRect(); v.top = r.top + scrollY; v.high = r.height; } };
  const size = () => { const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } measure(); };
  /** How far a window has arrived: 0 at the bottom edge of the screen, 1 when it fills most of it. */
  const come = (v) => clamp((tall * 0.96 - (v.top - scrollY)) / (tall * 0.72), 0, 1);
  const back = views[0].world === "riftmind" ? 0.8 : 2.2; // RiftMind's cards would cover its question from further away
  // The first world starts at a distance, clear of the menu, and you walk into it as you scroll.
  const depth = (v) => (v.world === views[0].world && v.top - views[0].top < tall * 1.5 ? clamp((scrollY - views[0].top) / tall, 0, 2) * 2.2 - back : clamp((scrollY - v.top) / tall, -1, 2) * 1.6);
  const inView = () => views.some((v) => v.top - scrollY < tall && v.top + v.high - scrollY > tall * 0.04);
  function pace(ms) { if (ms > 250) return; slow.push(ms); if (slow.length < 45) return; const mid = slow.sort((a, b) => a - b)[22]; slow = []; if (mid > 60 && scale <= 0.5) return stills(); if (mid > 24 && scale > 0.5) { scale = Math.max(0.5, scale * 0.72); size(); } }
  function tick(ms) {
    // Nothing moves behind the reading panels: the loop stops once no window is on screen.
    if (over || document.hidden || (!inView() && ms > eager)) { running = false; return; } requestAnimationFrame(tick);
    const dt = ms - last; last = ms; if (dt > 0) pace(dt); if (over) return; P.now += Math.min(Math.max(dt, 0), 60) / 1000; P.ease();
    at = 0; views.forEach((v, i) => { if (i && come(v) > 0) at = i; });
    const v = views[at], before = views[at - 1], open = before ? come(v) : 1, soft = 1 - Math.exp(-Math.min(Math.max(dt, 0), 60) / 220);
    const want = stars.length ? stars.map((s) => +s.classList.contains("lit")) : v.built.map((b, i) => (before ? before.built[i] + (b - before.built[i]) * ease(open) : b));
    want.forEach((b, i) => { const to = i < 4 ? P.a : P.b, j = i % 4; to[j] += (b - to[j]) * soft; });
    P.load(v.world); if (views[at + 1]) P.load(views[at + 1].world);
    P.begin(); const same = before && before.world === v.world;
    if (before && !same && open < 1) { P.draw(before.world, depth(before), 0); P.draw(v.world, (open - 1) * 1.6, open); } else P.draw(v.world, depth(v), 0);
    if (P.art[v.world] || P.art[before?.world]) root.classList.add("ready");
  }
  const wake = () => { if (!running && !document.hidden && !over) { running = true; last = performance.now(); slow = []; requestAnimationFrame(tick); } };
  const act = (p) => { P.act(views[at].world, p); eager = performance.now() + 3000; wake(); };
  main.addEventListener("pointermove", (e) => { const p = P.look(e); if (views[at].world === "master-key") P.lampTo.splice(0, 2, ...p); });
  main.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,select,textarea,label,summary,.sheet")) act(P.spot(e)); });
  main.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => act(null)));
  document.addEventListener("message-ready", () => act(null));
  addEventListener("resize", () => { if (!over) { size(); wake(); } }); addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake);
  new ResizeObserver(() => { if (!over) { measure(); wake(); } }).observe(main);
  canvas.addEventListener("webglcontextlost", stills); matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => e.matches && stills());
  size(); document.fonts?.ready.then(measure); wake();
}
