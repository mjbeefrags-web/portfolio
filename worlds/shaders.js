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
