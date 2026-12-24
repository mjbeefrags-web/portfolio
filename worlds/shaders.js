// One small program for the air of each world, and one for the pieces standing in it.
const HEAD = `precision highp float;
uniform vec2 uRes, uP, uLean; uniform vec3 uHole; uniform float uTime;
vec2 here() { return (2.0 * gl_FragCoord.xy - uRes) / uRes.y - uP; }
// The opening into the next world: a circle, or a keyhole for The Master Key.
float edge(vec2 p) {
  float r = uHole.x; if (r <= 0.0) return -1.0;
  float d = length(p) - r;
  if (uHole.y > 0.5) { float s = r * 0.62; vec2 q = vec2(abs(p.x), p.y); float leg = max(q.x - s * (0.34 - 0.24 * p.y / s), max(q.y, -q.y - s * 1.9)); d = mix(min(length(p - vec2(0.0, s * 0.35)) - s * 0.72, leg), d, uHole.z); }
  return d;
}`;
export const AIR_VERTEX = `attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
const TOOLS = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
float stars(vec2 p, float n, float few) { p *= n; vec2 i = floor(p); float h = hash(i); if (h < few) return 0.0; vec2 c = vec2(hash(i + 3.1), hash(i + 8.7)) * 0.7 + 0.15; float d = length(fract(p) - c); return smoothstep(0.09, 0.0, d) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 2.0) + h * 90.0)); }
float ease3(float t) { return t * t * (3.0 - 2.0 * t); }
float line(vec2 p, vec2 a, vec2 b) { vec2 q = b - a; return length(p - a - q * clamp(dot(p - a, q) / dot(q, q), 0.0, 1.0)); }`;
const AIR = {
  crew: `
vec3 air(vec2 p) {
  float grow = (0.15 + 0.012 * max(uIn + 4.0, 0.0)) * (uRes.x < uRes.y ? 0.66 : 1.0), d = length(p);
  vec2 q = p * (1.0 - grow * grow * 1.5 / max(d * d, grow * grow));
  q += uLean * 0.03;
  float n = cloud(q * 1.6 + vec2(uTime * 0.012, 0.0));
  vec3 c = mix(vec3(0.035, 0.018, 0.075), vec3(0.25, 0.09, 0.36), n * n * 1.5);
  c += vec3(0.8, 0.25, 0.55) * pow(cloud(q * 2.3 - 5.0), 5.0) * 1.2;
  c += vec3(1.0, 0.95, 0.85) * (stars(q + uLean * 0.02, 13.0, 0.72) + stars(q + 4.0 + uLean * 0.05, 7.0, 0.8) * 1.4);
  vec2 t = mat2(0.97, -0.24, 0.24, 0.97) * p; float e = length(vec2(t.x, t.y * 5.5)), a = atan(t.y * 5.5, t.x);
  float swirl = 0.55 + 0.45 * noise(vec2(a * 3.0 - uTime * 0.9, e * 16.0));
  float disc = smoothstep(grow * 1.15, grow * 1.6, e) * (1.0 - smoothstep(grow * 1.8, grow * 4.2, e)) * swirl;
  vec3 fire = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.9, 0.65), smoothstep(grow * 3.2, grow * 1.3, e));
  float ring = exp(-abs(d - grow * 1.22) * 46.0) * (0.7 + 0.3 * swirl) + exp(-max(d - grow, 0.0) * 9.0) * 0.32;
  c = mix(c, vec3(0.0), smoothstep(grow * 1.06, grow, d)); c += fire * ring * step(grow, d);
  float front = max(step(grow, d), step(t.y, 0.0)); c += fire * disc * front * 1.35;
  return c + fire * uPulse * exp(-d * 2.5) * 0.5;
}`,
  chillstation: `
vec3 air(vec2 p) {
  float beat = exp(-4.0 * fract(uTime * 1.6)), near = smoothstep(-2.0, 1.6, uIn), hit = uPulse;
  vec3 c = mix(vec3(0.055, 0.03, 0.045), vec3(0.3, 0.13, 0.16), smoothstep(1.1, -0.35, p.y)) ;
  float a = atan(p.y, p.x), d = length(p) + 0.001;
  float petals = cloud(vec2(abs(sin(a * 6.0)) * 1.8, d * 5.0 - uTime * 0.35)) * smoothstep(1.15, 0.1, d);
  c += vec3(1.0, 0.34, 0.06) * petals * petals * near * (0.8 + beat * 0.35);
  float zoom = 0.62 + 0.09 * (uIn + 4.0), top = 0.62 * zoom + 0.34;
  for (int i = 0; i < 9; i++) {
    float k = float(i) - 4.0; vec2 o = vec2(k * 0.27 * zoom, top) - uLean * 0.03, r = p - o;
    float sway = sin(uTime * 0.7 + k * 0.9) * 0.42 - k * 0.07, w = abs(r.x + r.y * tan(sway)) / (0.018 - r.y * 0.075);
    vec3 ink = mod(k + 4.0, 2.0) < 0.5 ? vec3(1.0, 0.62, 0.25) : vec3(0.62, 0.35, 1.0);
    c += ink * exp(-w * w * 1.6) * step(r.y, 0.0) * exp(r.y * 0.85) * (0.24 + 0.2 * beat + 0.75 * hit);
    c += ink * exp(-dot(r, r) * 700.0) * (1.1 + 2.0 * hit);
  }
  float truss = step(abs(p.y - top - 0.03), 0.016) * step(abs(p.x), 1.25 * zoom); c = mix(c, vec3(0.02), truss * 0.85);
  vec2 g = p + uLean * 0.05;
  for (int j = 0; j < 3; j++) {
    float f = float(j), s = 15.0 - f * 4.2, x = g.x * s + f * 7.3, id = floor(x), h = hash(vec2(id, f));
    float jump = 0.022 * beat * step(0.35, h) + 0.05 * hit * h, y = -0.63 - f * 0.12 + h * 0.055 + jump; vec2 q = vec2(fract(x) - 0.5, (g.y - y) * s);
    float head = min(length(q) - 0.27, max(abs(q.x) - min(0.52, 0.16 - q.y * 0.55), q.y + 0.2)), arm = h > 0.72 ? max(abs(q.x - 0.3 + q.y * 0.08) - 0.07, abs(q.y - 0.45) - 0.75) : 1.0;
    c = mix(c, mix(vec3(0.085, 0.04, 0.05), vec3(0.018, 0.01, 0.018), f * 0.5) + vec3(0.25, 0.1, 0.04) * hit * (1.0 - f * 0.4), smoothstep(0.03, -0.03, min(head, arm)));
  }
  return c;
}`,
  riftmind: `
vec3 air(vec2 p) {
  float d = length(p); vec3 c = mix(vec3(0.02, 0.105, 0.13), vec3(0.008, 0.022, 0.05), smoothstep(0.0, 1.7, d));
  float z = uIn * 0.35 + uTime * 0.03;
  for (int i = 0; i < 4; i++) {
    float f = fract(float(i) * 0.25 - z * 0.25), s = 0.5 + 3.5 * (1.0 - f); vec2 q = (p + uLean * 0.04 * f) * s + float(i) * 3.7, id = floor(q), o = vec2(hash(id), hash(id + 5.0)) * 0.6 + 0.2;
    float dot1 = smoothstep(0.045, 0.0, length(fract(q) - o)); vec2 n = vec2(hash(id + vec2(1, 0)), hash(id + vec2(6, 5))) * 0.6 + vec2(1.2, 0.2);
    float l = smoothstep(0.012, 0.0, line(fract(q), o, n)) * step(0.45, hash(id + 2.0)), show = sin(f * 3.1416);
    c += (vec3(0.1, 0.85, 0.75) * dot1 + vec3(0.05, 0.4, 0.38) * l) * show * 0.55;
  }
  c += vec3(0.95, 0.75, 0.35) * exp(-d * 3.2) * (0.1 + 0.5 * uPulse);
  return c;
}`,
  "master-key": `
vec3 air(vec2 p) {
  float hor = -0.3; vec2 s = p; float wet = step(p.y, hor); if (wet > 0.5) { s.y = 2.0 * hor - p.y; s.x += sin(p.y * 60.0 / (0.35 - p.y + hor) + uTime * 1.3) * 0.012 * (1.0 + (hor - p.y) * 3.0); }
  vec3 c = mix(vec3(0.3, 0.14, 0.32), vec3(0.03, 0.02, 0.075), smoothstep(hor, 0.75, s.y));
  float hill = hor + 0.12 * noise(vec2(s.x * 1.4 + 3.0, 1.0)) + 0.05 * noise(vec2(s.x * 4.0, 2.0)); c = mix(c, vec3(0.055, 0.032, 0.09), smoothstep(0.006, -0.006, s.y - hill));
  c += vec3(0.85, 0.8, 1.0) * stars(s + uLean * 0.02, 11.0, 0.78) * smoothstep(hill, hill + 0.3, s.y);
  float k = 1.0 / max(1.5 - uIn - 4.0, 0.12) * 1.1, gone = smoothstep(-2.7, -3.3, uIn); vec2 q = s / k; q.y += 0.02;
  float box = max(abs(q.x) - 0.27, abs(q.y) - 0.56), grain = 0.55 + 0.45 * hash(floor(gl_FragCoord.xy * 0.45) + floor(uTime * 3.0));
  float hole = min(length(q - vec2(0.0, 0.05)) - 0.045, max(abs(q.x) - 0.028 + q.y * 0.12, abs(q.y + 0.06) - 0.1));
  c = mix(c, vec3(0.05, 0.03, 0.08), smoothstep(0.004, -0.004, box) * gone); c += vec3(0.85, 0.72, 1.0) * exp(-abs(box) * 80.0) * grain * gone + vec3(1.0, 0.72, 0.32) * (smoothstep(0.004, -0.004, hole) + exp(-max(hole, 0.0) * 22.0) * 0.55) * gone;
  if (wet > 0.5) c *= 0.62;
  float l = length(p - uLamp); c += vec3(1.0, 0.7, 0.34) * (exp(-l * 42.0) * 1.6 + exp(-l * 4.2) * (0.26 + uPulse * 0.3));
  vec2 m = vec2(uLamp.x, 2.0 * hor - uLamp.y); if (wet > 0.5) c += vec3(1.0, 0.66, 0.3) * exp(-abs(p.x - m.x + sin(p.y * 90.0 + uTime * 2.0) * 0.012) * 20.0) * 0.4 * smoothstep(-1.2, hor, p.y);
  return c;
}`,
  queue: `
uniform float uAge;
vec3 air(vec2 p) {
  p /= uRes.x < uRes.y ? 0.4 : 0.9; p += uLean * 0.02;
  vec3 amber = vec3(1.0, 0.7, 0.32), mint = vec3(0.5, 0.88, 0.74), rose = vec3(1.0, 0.5, 0.42);
  vec3 c = mix(vec3(0.05, 0.12, 0.155), vec3(0.018, 0.04, 0.062), smoothstep(0.0, 1.9, length(p)));
  c += vec3(0.05, 0.13, 0.15) * pow(cloud(p * 1.7 + vec2(uTime * 0.03, uIn * 0.1)), 2.5);
  vec2 g = abs(fract(p * 7.0 + vec2(0.0, uIn * 0.5)) - 0.5); c += vec3(0.05, 0.13, 0.15) * smoothstep(0.47, 0.5, max(g.x, g.y)) * 0.35;
  float beat = uTime * 0.9, turn = fract(beat), squeeze = 1.0 - smoothstep(-1.5, -0.16, p.x);
  for (int i = 0; i < 5; i++) {
    float k = float(i), y = (k - 2.0) * 0.34 * squeeze, d = abs(p.y - y), left = step(p.x, -0.14);
    c += vec3(0.2, 0.42, 0.44) * exp(-d * 150.0) * left * 0.7;
    float t = fract((beat - k) / 5.0), x = mix(-2.6, -0.1, t); vec2 q = vec2(p.x - x, p.y - (k - 2.0) * 0.34 * (1.0 - smoothstep(-1.5, -0.16, x)));
    float box = max(abs(q.x), abs(q.y)); c = mix(c, amber, smoothstep(0.036, 0.028, box)); c += amber * exp(-length(q) * 15.0) * 0.45;
  }
  float r = length(p), a = atan(p.y, p.x), click = exp(-turn * 5.0), no = uAge > 0.85 ? exp(-(uAge - 0.85) * 3.0) : 0.0;
  vec3 gate = mix(mix(vec3(0.72, 0.86, 0.85), amber, click), rose, no);
  c = mix(c, vec3(0.03, 0.07, 0.09), smoothstep(0.16, 0.15, r));
  c += gate * (exp(-abs(r - 0.17) * 90.0) + exp(-abs(r - 0.17) * 11.0) * (0.2 + 0.4 * click + no));
  c += gate * exp(-abs(r - 0.225) * 160.0) * step(0.35, fract(a * 0.955 + floor(beat) * 0.333 + ease3(turn) * 0.333)) * 0.8;
  c += amber * smoothstep(0.05, 0.04, max(abs(p.x), abs(p.y))) * click;
  c += vec3(0.2, 0.42, 0.44) * exp(-abs(p.y) * 150.0) * step(0.18, p.x) * step(p.x, 0.62) * 0.8;
  vec2 o = p - vec2(mix(0.17, 0.62, turn), 0.0); c += amber * (smoothstep(0.036, 0.028, max(abs(o.x), abs(o.y))) + exp(-length(o) * 15.0) * 0.4) * smoothstep(1.0, 0.8, turn);
  vec2 s = p - vec2(0.88, 0.0); float row = floor((s.y + 0.54) / 0.12), at = mod(floor(beat) - 1.0, 9.0), mid = (row + 0.5) * 0.12 - 0.54;
  float slab = max(abs(s.x) - 0.24, abs(s.y - mid) - 0.042), on = step(row, at), fresh = row == at ? exp(-turn * 3.0) : 0.0;
  if (row >= 0.0 && row < 9.0) { c = mix(c, mix(vec3(0.09, 0.17, 0.2), mint * 0.52, on) + mint * fresh * 0.6, smoothstep(0.008, 0.0, slab)); c += mint * exp(-max(slab, 0.0) * 26.0) * (0.05 + 0.5 * fresh); }
  if (uAge < 2.2) { float x = uAge < 0.85 ? mix(-1.7, -0.24, uAge / 0.85) : -0.24 - (uAge - 0.85) * 0.75; vec2 q = p - vec2(x, 0.13 * squeeze + 0.1); vec3 ink = uAge < 0.85 ? amber : rose; c += ink * (smoothstep(0.046, 0.036, max(abs(q.x), abs(q.y))) + exp(-length(q) * 9.0) * 0.6) * smoothstep(2.2, 1.6, uAge); }
  return c;
}`,
  mark: `
uniform float uAge; uniform vec4 uA;
float slabAt(vec2 p, float y, out vec2 m) { vec2 q = p - vec2(0.0, y); m = vec2(q.x * 0.72 + q.y * 1.5, q.y * 1.5 - q.x * 0.72); return max(abs(m.x), abs(m.y)) - 0.5; }
vec3 air(vec2 p) {
  p /= uRes.x < uRes.y ? 0.56 : 0.88; p += uLean * 0.02;
  vec3 paper = vec3(0.88, 0.95, 0.93), amber = vec3(1.0, 0.7, 0.32), mint = vec3(0.5, 0.88, 0.74);
  vec3 c = mix(vec3(0.075, 0.15, 0.18), vec3(0.018, 0.038, 0.055), smoothstep(0.0, 1.8, length(p - vec2(0.0, 0.1))));
  c += vec3(0.1, 0.16, 0.16) * pow(cloud(p * 1.4 + vec2(uTime * 0.02, -uIn * 0.12)), 2.6); c += vec3(0.8, 0.9, 0.9) * stars(p + uLean * 0.03, 9.0, 0.83) * 0.5;
  float drop = fract(uTime * 0.22), fall = mix(0.86, -0.86, ease3(drop));
  for (int i = 2; i >= 0; i--) {
    float k = float(i), made = i == 0 ? uA.x : i == 1 ? uA.y : uA.z, float1 = sin(uTime * 0.7 + k * 1.4) * 0.014, y = 0.5 - k * 0.5 + float1; vec2 m, n;
    float d = slabAt(p, y, m), under = slabAt(p, y - 0.07, n), side = max(under, -d) ;
    float dash = step(0.5, fract((m.x + m.y) * 9.0 + (m.x - m.y) * 9.0 - uTime * 0.3)), hit = exp(-abs(fall - y) * 9.0) + exp(-max(uAge - k * 0.22, 0.0) * 3.0) * step(k * 0.22, uAge) * 1.4;
    vec3 top = i == 0 ? vec3(0.16, 0.29, 0.33) : i == 1 ? vec3(0.12, 0.235, 0.275) : vec3(0.09, 0.19, 0.225);
    c *= 1.0 - 0.35 * made * smoothstep(0.25, -0.1, slabAt(p, y - 0.2, n));
    c = mix(c, top * 0.55, smoothstep(0.008, 0.0, side) * step(p.y, y) * made); c = mix(c, top, smoothstep(0.008, 0.0, d) * made * 0.96);
    vec3 art = vec3(0.0); vec2 u = m * 2.0;
    if (i == 0) { float bar = step(abs(u.y - 0.74), 0.06) * step(abs(u.x), 0.82), card = step(abs(abs(u.x) - 0.42), 0.34) * step(abs(u.y + 0.02), 0.42), foot = step(abs(u.y + 0.72), 0.09) * step(abs(u.x + 0.4), 0.36); art = paper * (bar * 0.75 + card * 0.26) + amber * foot * 0.8; }
    if (i == 1) { float lane = abs(fract(u.y * 2.5) - 0.5), id = floor(u.y * 2.5); art = paper * smoothstep(0.1, 0.02, lane) * 0.4 * step(abs(u.x), 0.84); float run = fract(uTime * (0.12 + 0.05 * hash(vec2(id, 2.0))) + hash(vec2(id, 5.0))) * 1.7 - 0.85; art += amber * exp(-length(vec2((u.x - run) * 1.0, lane * 0.5)) * 14.0) * 1.3; }
    if (i == 2) { vec2 cell = fract((u + 1.0) * vec2(2.0, 4.0)), id = floor((u + 1.0) * vec2(2.0, 4.0)); float inb = step(max(abs(cell.x - 0.5) - 0.42, abs(cell.y - 0.5) - 0.32), 0.0); art = mix(paper * 0.22, mint * 0.6, step(0.45, hash(id + floor(uTime * 0.22)))) * inb; }
    c += art * smoothstep(0.0, -0.03, d) * made * (0.75 + hit * 0.45);
    c += mix(paper * 0.55, amber, clamp(hit, 0.0, 1.0)) * exp(-abs(d) * 95.0) * mix(dash * 0.75, 0.9, made); c += amber * exp(-max(d, 0.0) * 13.0) * hit * 0.16;
  }
  float beam = exp(-abs(p.x) * 70.0) * step(fall, p.y) * exp(-(p.y - fall) * 3.0) * step(p.y, 0.95); c += amber * beam * 0.6;
  float dot0 = length(p - vec2(0.0, fall)); c += amber * (smoothstep(0.036, 0.026, dot0) + exp(-dot0 * 13.0) * 0.7);
  return c;
}`,
  signal: `
uniform float uAge; uniform vec4 uA, uB;
vec3 air(vec2 p) {
  vec2 w = p; p /= uRes.x < uRes.y ? 0.56 : 0.8; p += uLean * 0.025;
  vec3 amber = vec3(1.0, 0.72, 0.36), cool = vec3(0.62, 0.78, 0.84);
  vec3 c = mix(vec3(0.085, 0.16, 0.2), vec3(0.016, 0.034, 0.066), smoothstep(-1.0, 0.75, p.y));
  c += vec3(0.16, 0.2, 0.3) * pow(cloud(p * vec2(0.9, 1.7) + vec2(uTime * 0.01, 0.0)), 3.0);
  c += vec3(1.0, 0.97, 0.9) * (stars(w + uLean * 0.02, 11.0, 0.7) * 0.75 + stars(w + 5.0 + uLean * 0.05, 5.5, 0.8));
  vec2 v[5]; v[0] = vec2(-0.66, 0.42); v[1] = vec2(0.66, 0.42); v[2] = vec2(0.66, -0.42); v[3] = vec2(-0.66, -0.42); v[4] = vec2(0.0, -0.04);
  float l[5]; l[0] = uA.x; l[1] = uA.y; l[2] = uA.z; l[3] = uA.w; l[4] = uB.x;
  float wave = uAge < 3.0 ? exp(-uAge * 1.1) : 0.0, full = l[0] * l[1] * l[2] * l[3] * l[4];
  float e0 = line(p, v[0], v[1]), e1 = line(p, v[1], v[2]), e2 = line(p, v[2], v[3]), e3 = line(p, v[3], v[0]), e4 = line(p, v[0], v[4]), e5 = line(p, v[1], v[4]);
  float dim = min(min(min(e0, e1), min(e2, e3)), min(e4, e5)); c += cool * exp(-dim * 190.0) * 0.16;
  float lit = exp(-e0 * 95.0) * l[0] * l[1] + exp(-e1 * 95.0) * l[1] * l[2] + exp(-e2 * 95.0) * l[2] * l[3] + exp(-e3 * 95.0) * l[3] * l[0] + exp(-e4 * 95.0) * l[0] * l[4] + exp(-e5 * 95.0) * l[1] * l[4];
  c += amber * lit * (0.75 + wave); c += amber * full * step(max(abs(p.x) - 0.66, abs(p.y) - 0.42), 0.0) * (0.05 + 0.2 * wave);
  for (int i = 0; i < 5; i++) { vec2 q = p - v[i]; float d = length(q), tw = 0.8 + 0.2 * sin(uTime * 2.0 + float(i) * 1.7); vec2 s = abs(q);
    float star = exp(-d * 60.0) * 1.6 + exp(-(s.x * 9.0 + s.y * 130.0)) + exp(-(s.y * 9.0 + s.x * 130.0)); c += mix(cool * 0.6, amber * 1.35, l[i]) * star * mix(0.75, 1.0, l[i]) * tw; c += amber * exp(-d * 9.0) * l[i] * (0.22 + 0.5 * wave); }
  float run = uAge < 1.6 ? uAge : fract(uTime * 0.06) * 16.0; if (run < 1.6) { vec2 h = vec2(-0.3 + run * 1.6, 0.35 + run * 0.55); float t = line(p, h, h - vec2(0.5, 0.17)); c += vec3(1.0, 0.92, 0.75) * exp(-t * 110.0) * smoothstep(-0.55, 0.0, dot(p - h, vec2(0.947, 0.322))) * smoothstep(1.6, 1.0, run); }
  float hill = -0.86 + noise(vec2(w.x * 1.3 + 3.0, 1.0)) * 0.22 + noise(vec2(w.x * 4.0, 4.0)) * 0.05; c = mix(c, vec3(0.018, 0.04, 0.052), smoothstep(0.012, -0.012, w.y - hill));
  return c;
}`,
};
export const air = (world) => `${HEAD}
uniform float uIn, uPulse; uniform vec2 uLamp;${TOOLS}${AIR[world]}
void main() { vec2 p = here(); float e = edge(p); if (uHole.x > 0.0 && e > 0.02) discard;
  vec3 c = air(p); float v = length((gl_FragCoord.xy / uRes - 0.5) * vec2(1.1, 1.2)); c *= 1.0 - 0.42 * v * v;
  c += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
  if (uHole.x > 0.0) { c = mix(c, vec3(1.0, 0.86, 0.6), smoothstep(-0.03, 0.0, e) * 0.9); gl_FragColor = vec4(c, smoothstep(0.02, 0.0, e)); return; }
  gl_FragColor = vec4(c, 1.0); }`;
export const PIECE_VERTEX = `attribute vec2 aPos, aUv; attribute vec4 aInk; varying vec2 vUv; varying vec4 vInk; void main() { vUv = aUv; vInk = aInk; gl_Position = vec4(aPos, 0.0, 1.0); }`;
// aInk is a tint and how solid; a negative u means a plain line.
export const PIECE_FRAGMENT = `${HEAD}
uniform sampler2D uArt; varying vec2 vUv; varying vec4 vInk;
void main() { if (uHole.x > 0.0 && edge(here()) > -0.01) discard;
  if (vUv.x < 0.0) { float s = 1.0 - abs(vUv.y); gl_FragColor = vec4(vInk.rgb, 1.0) * vInk.a * s * s; gl_FragColor.a *= 0.4; return; }
  vec4 c = texture2D(uArt, vUv); gl_FragColor = vec4(c.rgb * vInk.rgb, c.a) * vInk.a; }`;
