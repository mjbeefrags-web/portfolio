// Where the visitor is on the journey. 0 is the introduction, 1 to 4 are the worlds.
export const WORLDS = ["crew", "chillstation", "riftmind", "master-key"];
export const END = WORLDS.length;
const SPREAD = 0.3; // how long an opening lasts, either side of halfway
export const DEPTH = 4; // how far you travel between two stops
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
/** Scroll position to journey: top of the section is 0, its end is 4. */
export const travelAt = (scrolled, length) => (length > 0 ? clamp(scrolled / length, 0, 1) * END : 0);
/** What to draw: the world you are in and, near halfway, the next one and how far it has opened (0 to 1). */
export function scene(travel) {
  const t = clamp(travel, 0, END), at = clamp(Math.floor(t - 0.5 + SPREAD), 0, END - 1);
  if (at === 0) return { back: 0, front: -1, open: 0 };
  const open = clamp((t - (at + 0.5 - SPREAD)) / (2 * SPREAD), 0, 1);
  return open >= 1 ? { back: at, front: -1, open: 0 } : { back: at - 1, front: at, open };
}
/** How far the camera is inside a world. It is DEPTH at that world's stop. */
export const depthIn = (world, travel) => (travel - world) * DEPTH;
/** Radius of the opening in half screen heights; `reach` is the distance to the farthest corner. */
export const radius = (open, reach) => reach * 1.08 * ease(open) ** 1.7;
/** Which text shows: the nearest stop, or -1 while between two. */
export function stopAt(travel) { const n = Math.round(travel); return Math.abs(travel - n) <= 0.34 ? n : -1; }
/** A tap's spring: rings out in about a second. */
export const spring = (age) => (age < 0 || age > 1.6 ? 0 : Math.exp(-4.2 * age) * Math.sin(15 * age));
/** How solid a piece is, by its distance ahead of you. */
export const presence = (ahead) => ease((ahead - 0.45) / 0.5) * (1 - ease((ahead - 7) / 4));
/** The centre of the view, in half screen heights from the middle, and how much to shrink for narrow screens. */
export const frame = (aspect) => (aspect < 1 ? { x: 0, y: 0.34, kx: 0.48, ky: 0.62 } : { x: aspect * 0.3, y: 0.06, kx: clamp(aspect / 1.6, 0.7, 1.15), ky: 1 });
