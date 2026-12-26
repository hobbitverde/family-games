// Turns simple sprites into 16-bit style: 2x smoothing (EPX), light from the top-left, soft outlines.
import { PAL } from './palette.js';

const parse = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const fmt = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function tint(hex, f) {
  return fmt(parse(hex).map((v) => (f > 0 ? v + (255 - v) * f : v * (1 + f))));
}

export const toPixels = (rows, pal = PAL) => rows.map((r) => [...r].map((ch) => pal[ch] || null));

export function epx(g) {
  const h = g.length, w = g[0].length;
  const out = Array.from({ length: h * 2 }, () => Array(w * 2).fill(null));
  const at = (y, x) => (y < 0 || x < 0 || y >= h || x >= w ? undefined : g[y][x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = g[y][x], A = at(y - 1, x), B = at(y, x + 1), C = at(y, x - 1), D = at(y + 1, x);
    let p1 = P, p2 = P, p3 = P, p4 = P;
    if (C === A && C !== D && A !== B && A !== undefined) p1 = A;
    if (A === B && A !== C && B !== D && A !== undefined) p2 = B;
    if (D === C && D !== B && C !== A && C !== undefined) p3 = C;
    if (B === D && B !== A && D !== C && B !== undefined) p4 = D;
    out[y * 2][x * 2] = p1; out[y * 2][x * 2 + 1] = p2; out[y * 2 + 1][x * 2] = p3; out[y * 2 + 1][x * 2 + 1] = p4;
  }
  return out;
}

export function shadeGrid(g, amount = 0.2) {
  const h = g.length, w = g[0].length;
  const at = (y, x) => (y < 0 || x < 0 || y >= h || x >= w ? null : g[y][x]);
  return g.map((row, y) => row.map((c, x) => {
    if (!c) return null;
    if (at(y - 1, x) !== c || at(y, x - 1) !== c) return tint(c, amount);
    if (at(y + 1, x) !== c || at(y, x + 1) !== c) return tint(c, -amount);
    return c;
  }));
}

export function outlineGrid(g) {
  const h = g.length, w = g[0].length;
  const at = (y, x) => (y < 0 || x < 0 || y >= h || x >= w ? null : g[y][x]);
  return g.map((row, y) => row.map((c, x) => {
    if (c) return c;
    const n = at(y - 1, x) || at(y + 1, x) || at(y, x - 1) || at(y, x + 1);
    return n ? tint(n, -0.7) : null;
  }));
}

const finish = (g) => outlineGrid(shadeGrid(g));
export function upgradeSprite(s) {
  const one = (rows) => finish(epx(toPixels(rows)));
  if (s.frames) {
    const frames = s.frames.map(one);
    return { w: s.w, h: s.h, detail: 2, pixels: frames[0], frames };
  }
  return { w: s.w, h: s.h, detail: 2, pixels: one(s.rows) };
}
// For hand-drawn detail-2 key grids (already full resolution). flat: keys that keep their plain colour, unshaded.
function finishKeys(rows, pal, flat) {
  const px = toPixels(rows, pal);
  return outlineGrid(shadeGrid(px).map((r, y) => r.map((c, x) => (flat.includes(rows[y][x]) ? px[y][x] : c))));
}
export function finishDetailed(rowsOrFrames, w, h, pal = PAL, flat = '') {
  if (Array.isArray(rowsOrFrames[0])) {
    const frames = rowsOrFrames.map((r) => finishKeys(r, pal, flat));
    return { w, h, detail: 2, pixels: frames[0], frames, keyFrames: rowsOrFrames };
  }
  return { w, h, detail: 2, pixels: finishKeys(rowsOrFrames, pal, flat), keys: rowsOrFrames };
}
