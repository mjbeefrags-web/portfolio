// Turns the four project articles into one journey. The page's own scroll drives it.
// If anything here is unavailable or too slow, stills() puts the pictures back.
import { WORLDS, END, clamp, ease, travelAt, scene, depthIn, radius, stopAt, spring, presence, frame } from "./math.js";
import { PIECES } from "./scenes.js";
import { ATLAS } from "./atlas.js";
import { AIR_VERTEX, PIECE_VERTEX, PIECE_FRAGMENT, air } from "./shaders.js";
const root = document.documentElement, home = document.querySelector(".worlds"), SHEET = { crew: "crew", chillstation: "chill", riftmind: "rift", "master-key": "key" };
const base = new URL(".", import.meta.url);
let over = false;
const stills = () => { over = true; root.classList.remove("live", "ready"); home?.querySelectorAll("article").forEach((a) => { a.inert = false; a.classList.remove("on"); }); };
if (home && root.classList.contains("live")) { try { start(); } catch (e) { console.warn("Worlds: showing pictures instead.", e); stills(); } }

function start() {
  const canvas = home.querySelector("canvas"), stage = home.querySelector(".stage"), texts = [...home.querySelectorAll("article")], rail = [...home.querySelectorAll(".rail a")];
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return stills();
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u, a: (n) => gl.getAttribLocation(p, n) };
  };
  const airs = {}, art = {}, taps = {}, places = {};
  const airOf = (w) => (airs[w] ??= program(AIR_VERTEX, air(w)));
  const pieces = program(PIECE_VERTEX, PIECE_FRAGMENT);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const batch = gl.createBuffer(); gl.enable(gl.BLEND);
  const load = (w) => {
    if (w in art) return; art[w] = null; const im = new Image();
    im.onload = () => { if (over) return; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); art[w] = t; };
    im.onerror = stills; im.src = new URL(SHEET[w] + ".webp", base);
  };
  for (const w of WORLDS) { taps[w] = PIECES[w].map(() => -9); places[w] = []; }
  let travel = -1, seen = -2, scale = Math.min(devicePixelRatio || 1, 1.5), top = 0, length = 1, visible = true, running = false, last = 0, now = 0, slow = [], pulse = -9, linked = 0;
  const lean = [0, 0], want = [0, 0], lamp = [0.3, 0.1], lampTo = [0.3, 0.1], cards = [1, 2, 3, 4, 5];
  const measure = () => { const r = home.getBoundingClientRect(); top = r.top + scrollY; length = Math.max(1, r.height - stage.clientHeight); };
  const size = () => { const w = Math.round(stage.clientWidth * scale), h = Math.round(stage.clientHeight * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } measure(); };
  const words = () => {
    const at = stopAt(travel); if (at === seen) return; seen = at;
    texts.forEach((a, i) => { a.classList.toggle("on", i === at); a.inert = i !== at; });
    const near = Math.round(travel); rail.forEach((a, i) => (i === near - 1 ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  const goTo = (stop, calm) => { measure(); scrollTo({ top: top + (length * stop) / END, behavior: calm ? "auto" : "smooth" }); };

  function draw(world, stop, open) {
    const name = WORLDS[world], W = canvas.width, H = canvas.height, aspect = W / H, f = frame(aspect), depth = depthIn(stop, travel), beat = Math.exp(-2.6 * Math.max(0, now - pulse));
    const reach = Math.hypot(aspect + Math.abs(f.x), 1 + Math.abs(f.y)), hole = [radius(open, reach), name === "master-key" ? 1 : 0, ease((open - 0.35) / 0.4)];
    const share = (g) => { gl.useProgram(g.p); gl.uniform2f(g.u.uRes, W, H); gl.uniform2f(g.u.uP, f.x, f.y); gl.uniform3fv(g.u.uHole, hole); if (g.u.uTime) gl.uniform1f(g.u.uTime, now % 900); if (g.u.uLean) gl.uniform2fv(g.u.uLean, lean); };
    const g = airOf(name); share(g); if (g.u.uIn) gl.uniform1f(g.u.uIn, depth); if (g.u.uPulse) gl.uniform1f(g.u.uPulse, beat); if (g.u.uLamp) gl.uniform2fv(g.u.uLamp, lamp);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, quad); for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
    const pos = g.a("aPos"); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(pos);
    if (!art[name]) return;
    const out = [], put = (x, y, w, h, u, ink, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const px = a * w, py = b * h; out.push((f.x + x + px * c - py * s) / aspect, f.y + y + px * s + py * c, a < 0 ? u[0] : u[2], b < 0 ? u[3] : u[1], ...ink); } };
    const laid = PIECES[name].map(([id, sx, sy, far, tall], i) => {
      const away = Math.abs(far), z = far < 0 ? far : far, ahead = far < 0 ? -depth - away + 1.2 : z - depth, k = far < 0 ? 1.2 : away, near = 1 / Math.max(ahead, 0.3), uv = ATLAS[SHEET[name]][id];
      const bob = Math.sin(now * 0.55 + i * 1.7) * 0.018, kick = spring(now - taps[name][i]);
      const x = (sx * f.kx * k - lean[0] * 0.16 * (k * 0.4)) * near, y = ((sy * f.ky + bob) * k - lean[1] * 0.1 * (k * 0.4)) * near, h = tall * 0.5 * (aspect < 1 ? 0.62 : f.kx) * k * near * (1 + kick * 0.28);
      return { i, x, y, h, w: h * uv[4], uv, ahead, solid: presence(ahead), turn: Math.sin(now * 0.3 + i * 2.3) * (name === "crew" ? 0.07 : name === "riftmind" ? 0.015 : 0) + kick * 0.16 };
    });
    if (name === "riftmind") for (const p of laid.slice(1, 6)) { const a = laid[0], dx = p.x - a.x, dy = p.y - a.y, L = Math.hypot(dx, dy), on = p.i === cards[linked], show = Math.min(a.solid, p.solid); put((a.x + p.x) / 2, (a.y + p.y) / 2, L / 2, on ? 0.009 : 0.004, [-1, 1, -1, -1], on ? [1, 0.8, 0.4, show] : [0.15, 0.75, 0.68, show * 0.5], Math.atan2(dy, dx)); }
    places[name] = laid.filter((p) => p.solid > 0.4).sort((a, b) => a.ahead - b.ahead);
    for (const p of [...laid].sort((a, b) => b.ahead - a.ahead)) {
      if (p.solid < 0.01) continue; let ink = [1, 1, 1];
      const haze = clamp(1.12 - p.ahead * 0.055, 0.55, 1); ink = ink.map((v) => v * haze);
      if (name === "master-key") { const lit = 0.62 + 0.7 * Math.exp(-2.6 * Math.hypot(p.x - lamp[0], p.y - lamp[1])); ink = [lit * 1.05, lit, lit * 0.95]; }
      if (name === "riftmind" && p.i && p.i < 6 && p.i !== cards[linked]) ink = [0.8, 0.88, 0.9];
      if (name === "chillstation") ink = ink.map((v) => v * (0.78 + 0.16 * Math.exp(-4 * ((now * 1.6) % 1)) + 0.5 * beat));
      put(p.x, p.y, p.w, p.h, p.uv, [...ink, p.solid], p.turn);
    }
    if (!out.length) return;
    share(pieces); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art[name]); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, batch); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
    [["aPos", 2, 0], ["aUv", 2, 8], ["aInk", 4, 16]].forEach(([n, c, o]) => { const l = pieces.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 32, o); }); gl.drawArrays(gl.TRIANGLES, 0, out.length / 8);
  }
  function pace(ms) {
    if (ms > 250) return; slow.push(ms); if (slow.length < 45) return;
    const mid = slow.sort((a, b) => a - b)[22]; slow = [];
    if (mid > 60 && scale <= 0.5) return stills(); if (mid > 24 && scale > 0.5) { scale = Math.max(0.5, scale * 0.72); size(); }
  }
  function tick(ms) {
    if (over || !visible || document.hidden) { running = false; return; } requestAnimationFrame(tick);
    const dt = ms - last; last = ms; if (dt > 0) pace(dt); now += Math.min(Math.max(dt, 0), 60) / 1000; if (over) return;
    const to = travelAt(scrollY - top, length), glide = 1 - Math.exp(-Math.min(dt, 60) / 90); travel = travel < 0 || Math.abs(to - travel) < 0.0004 ? to : travel + (to - travel) * glide;
    for (const i of [0, 1]) { lean[i] += (want[i] - lean[i]) * 0.06; lamp[i] += (lampTo[i] - lamp[i]) * 0.12; }
    const s = scene(travel); load(WORLDS[s.back]); if (travel > 0.35 && s.back + 1 < END) load(WORLDS[s.back + 1]);
    gl.viewport(0, 0, canvas.width, canvas.height); draw(s.back, s.back + 1, 0); if (s.front >= 0 && s.open > 0) draw(s.front, s.front + 1, s.open);
    words(); if (art[WORLDS[s.back]]) root.classList.add("ready");
  }
  const wake = () => { if (!running && visible && !document.hidden && !over) { running = true; last = performance.now(); slow = []; requestAnimationFrame(tick); } };
  const spot = (e) => { const r = canvas.getBoundingClientRect(), a = r.width / r.height, f = frame(a); return [((e.clientX - r.left) / r.width * 2 - 1) * a - f.x, 1 - (e.clientY - r.top) / r.height * 2 - f.y]; };
  const act = (p) => {
    const w = WORLDS[clamp(Math.round(travel) - 1, 0, END - 1)], hit = p && places[w].find((q) => Math.abs(q.x - p[0]) < q.w && Math.abs(q.y - p[1]) < q.h);
    if (hit) taps[w][hit.i] = now;
    if (w === "crew" && !p) { PIECES.crew.forEach((_, i) => (taps.crew[i] = now + (i % 9) * 0.05)); pulse = now; }
    if (w === "chillstation") { pulse = now; if (!p) taps[w].forEach((_, i) => (taps[w][i] = now + i * 0.04)); }
    if (w === "riftmind") { const n = hit ? cards.indexOf(hit.i) : -1; if (!p) linked = (linked + 1) % cards.length; else if (n >= 0) linked = n; if (!p || n >= 0) { pulse = now; taps[w][cards[linked]] = now; } }
    if (w === "master-key") { if (p) lampTo.splice(0, 2, ...p); else { const doors = places[w].filter((q) => q.i < 4).sort((a, b) => a.x - b.x), next = doors.find((q) => q.x > lampTo[0] + 0.1) ?? doors[0]; if (next) lampTo.splice(0, 2, next.x, next.y); } pulse = now; }
  };
  stage.addEventListener("pointermove", (e) => { const p = spot(e); if (e.pointerType === "mouse") { want[0] = clamp(p[0], -1.6, 1.6); want[1] = clamp(p[1], -1, 1); } if (Math.round(travel) === 4) lampTo.splice(0, 2, ...p); });
  canvas.addEventListener("click", (e) => act(spot(e)));
  home.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => act(null)));
  const jump = (hash, calm) => { const i = WORLDS.indexOf(hash.replace("#world-", "")); if (i < 0) return false; goTo(i + 1, calm); return true; };
  home.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#world-"]'); if (a && !over && jump(a.getAttribute("href"))) { e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); } });
  addEventListener("hashchange", () => !over && jump(location.hash, true)); addEventListener("resize", () => { if (!over) size(); }); addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake);
  canvas.addEventListener("webglcontextlost", stills); matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => e.matches && stills());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(home);
  size(); if (location.hash) jump(location.hash, true); document.fonts?.ready.then(measure); wake();
}
