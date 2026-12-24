// Turns the four project articles into one journey. The page's own scroll drives it.
// If anything here is unavailable or too slow, stills() puts the pictures back.
import { WORLDS, END, clamp, travelAt, scene, depthIn, stopAt } from "./math.js";
import { painter } from "./painter.js";
const root = document.documentElement, home = document.querySelector(".worlds");
let over = false;
const stills = () => { over = true; root.classList.remove("live", "ready"); home?.querySelectorAll("article").forEach((a) => { a.inert = false; a.classList.remove("on"); }); };
if (home && root.classList.contains("live")) { try { start(); } catch (e) { console.warn("Worlds: showing pictures instead.", e); stills(); } }

function start() {
  const canvas = home.querySelector("canvas"), stage = home.querySelector(".stage"), texts = [...home.querySelectorAll("article")], rail = [...home.querySelectorAll(".rail a")];
  const P = painter(canvas, stills, () => over);
  if (!P) return stills();
  let travel = -1, seen = -2, scale = Math.min(devicePixelRatio || 1, 1.5), top = 0, length = 1, visible = true, running = false, last = 0, slow = [];
  const measure = () => { const r = home.getBoundingClientRect(); top = r.top + scrollY; length = Math.max(1, r.height - stage.clientHeight); };
  const size = () => { const w = Math.round(stage.clientWidth * scale), h = Math.round(stage.clientHeight * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } measure(); };
  const words = () => {
    const at = stopAt(travel); if (at === seen) return; seen = at;
    texts.forEach((a, i) => { a.classList.toggle("on", i === at); a.inert = i !== at; });
    const near = Math.round(travel); rail.forEach((a, i) => (i === near - 1 ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  const goTo = (stop, calm) => { measure(); scrollTo({ top: top + (length * stop) / END, behavior: calm ? "auto" : "smooth" }); };

  function pace(ms) {
    if (ms > 250) return; slow.push(ms); if (slow.length < 45) return;
    const mid = slow.sort((a, b) => a - b)[22]; slow = [];
    if (mid > 60 && scale <= 0.5) return stills(); if (mid > 24 && scale > 0.5) { scale = Math.max(0.5, scale * 0.72); size(); }
  }
  function tick(ms) {
    if (over || !visible || document.hidden) { running = false; return; } requestAnimationFrame(tick);
    const dt = ms - last; last = ms; if (dt > 0) pace(dt); P.now += Math.min(Math.max(dt, 0), 60) / 1000; if (over) return;
    const to = travelAt(scrollY - top, length), glide = 1 - Math.exp(-Math.min(dt, 60) / 90); travel = travel < 0 || Math.abs(to - travel) < 0.0004 ? to : travel + (to - travel) * glide;
    P.ease();
    const s = scene(travel); P.load(WORLDS[s.back]); if (travel > 0.35 && s.back + 1 < END) P.load(WORLDS[s.back + 1]);
    P.begin(); P.draw(WORLDS[s.back], depthIn(s.back + 1, travel), 0); if (s.front >= 0 && s.open > 0) P.draw(WORLDS[s.front], depthIn(s.front + 1, travel), s.open);
    words(); if (P.art[WORLDS[s.back]]) root.classList.add("ready");
  }
  const wake = () => { if (!running && visible && !document.hidden && !over) { running = true; last = performance.now(); slow = []; requestAnimationFrame(tick); } };
  const act = (p) => P.act(WORLDS[clamp(Math.round(travel) - 1, 0, END - 1)], p);
  stage.addEventListener("pointermove", (e) => { const p = P.look(e); if (Math.round(travel) === 4) P.lampTo.splice(0, 2, ...p); });
  canvas.addEventListener("click", (e) => act(P.spot(e)));
  home.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => act(null)));
  const jump = (hash, calm) => { const i = WORLDS.indexOf(hash.replace("#world-", "")); if (i < 0) return false; goTo(i + 1, calm); return true; };
  home.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#world-"]'); if (a && !over && jump(a.getAttribute("href"))) { e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); } });
  addEventListener("hashchange", () => !over && jump(location.hash, true)); addEventListener("resize", () => { if (!over) size(); }); addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", stills); matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => e.matches && stills());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(home);
  size(); if (location.hash) jump(location.hash, true); document.fonts?.ready.then(measure); wake();
}
