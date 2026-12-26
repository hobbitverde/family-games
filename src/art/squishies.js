// The squishies: soft toys for L's two squishy games, drawn by hand in code at double detail.
// Each picture is painted once into its own small canvas, then stretched a little to wobble.
import { tint } from './upgrade.js';

export const KINDS = ['straw', 'chick', 'frog', 'bunny', 'cat', 'bear', 'uni']; // small to big
const COLOR = { straw: '#f0566e', chick: '#ffd84f', frog: '#7fd06a', bunny: '#fff0f4', cat: '#ffb070', bear: '#c08a5e', uni: '#cfa8f5' };
const INK = '#1a1420', LEVELS = 8;

// how wide and how low a squishy pressed p (0 to 1) is
export const flatSize = (p) => ({ sx: 1 + 0.26 * p, sy: 1 - 0.4 * p });

// Paints one squishy into a grid of colours. cx, cy: the middle of its body.
export function paintSquishy(kind, r, { sx = 1, sy = 1 } = {}, mood = 'smile') {
  const w = Math.ceil(r * sx * 2.7) + 6, up = Math.ceil(r * sy * 1.75) + 4, h = up + Math.ceil(r * sy * 1.05) + 4, cx = w / 2, cy = up;
  const rows = Array.from({ length: h }, () => Array(w).fill(null)), col = COLOR[kind];
  const px = (x, y, a, b, k) => { x = Math.round(x); y = Math.round(y); for (let yy = y; yy < y + b; yy++) for (let xx = x; xx < x + a; xx++) if (rows[yy] && xx >= 0 && xx < w) rows[yy][xx] = k; };
  // a shape with light from the top left and a dark outline
  function shape(inside, x0, y0, x1, y1, k, shaded = true, outlined = true) {
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, dark = tint(k, -0.68);
    const tones = [tint(k, 0.38), tint(k, 0.18), k, tint(k, -0.11), tint(k, -0.24)], at = (x, y) => inside(x + 0.5, y + 0.5);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (at(x, y)) {
        const l = -((x - mx) / rx) * 0.45 - ((y - my) / ry) * 0.75;
        px(x, y, 1, 1, !shaded ? k : tones[l > 0.5 ? 0 : l > 0.2 ? 1 : l < -0.62 ? 4 : l < -0.36 ? 3 : 2]);
      } else if (outlined && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) px(x, y, 1, 1, dark);
    }
  }
  const oval = (x, y, rx, ry, k, s, o, pow = 2) => shape((a, b) => Math.abs((a - x) / rx) ** pow + Math.abs((b - y) / ry) ** pow <= 1, x - rx, y - ry, x + rx, y + ry, k, s, o);
  // from here on in body sizes: (0, 0) is the middle, 1 is the edge
  const P = (u, v) => [cx + u * r * sx, cy + v * r * sy];
  const ell = (u, v, a, b, k, s, o) => { const [x, y] = P(u, v); oval(x, y, a * r * sx, b * r * sy, k, s, o); };
  const tri = (a, b, c, k, s, o) => {
    const [p, q, d] = [P(...a), P(...b), P(...c)], side = (m, n, x, y) => (n[0] - m[0]) * (y - m[1]) - (n[1] - m[1]) * (x - m[0]);
    const xs = [p[0], q[0], d[0]], ys = [p[1], q[1], d[1]];
    shape((x, y) => { const e = [side(p, q, x, y), side(q, d, x, y), side(d, p, x, y)]; return e.every((v) => v >= 0) || e.every((v) => v <= 0); }, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), k, s, o);
  };
  const both = (f) => { f(-1); f(1); };

  // behind the body
  if (kind === 'bunny') both((s) => { ell(s * 0.42, -1.05, 0.24, 0.62, col); ell(s * 0.42, -1.05, 0.11, 0.42, '#ffb3cb', false, false); });
  if (kind === 'cat') both((s) => { tri([s * 0.95, -1.12], [s * 0.88, -0.2], [s * 0.2, -0.8], col); tri([s * 0.84, -0.93], [s * 0.78, -0.5], [s * 0.45, -0.75], '#ff8fa8', false, false); });
  if (kind === 'bear') both((s) => { ell(s * 0.7, -0.78, 0.32, 0.32, col); ell(s * 0.7, -0.78, 0.16, 0.16, '#efc79c', false, false); });
  if (kind === 'frog') both((s) => ell(s * 0.5, -0.8, 0.33, 0.33, col));
  if (kind === 'chick') tri([-0.16, -0.85], [0.16, -0.85], [0.05, -1.28], '#ffb52e');
  if (kind === 'uni') {
    both((s) => tri([s * 0.85, -1.05], [s * 0.85, -0.35], [s * 0.35, -0.8], col));
    for (const [k, u, v] of [['#ff8fb8', 0.95, -0.45], ['#ffd84f', 1.02, -0.08], ['#7fdca0', 1, 0.3]]) ell(u, v, 0.24, 0.27, k);
  }
  oval(cx, cy, r * sx, r * sy, col, true, true, 2.5);
  // on the body
  if (kind === 'uni') {
    tri([-0.17, -0.72], [0.17, -0.72], [0, -1.5], '#ffd84f');
    for (const [a, v] of [[0.12, -0.95], [0.07, -1.17]]) px(...P(-a, v), Math.max(1, Math.round(2 * a * r * sx)), Math.max(1, Math.round(r * 0.05)), '#e29a2a');
    ell(-0.32, -0.78, 0.24, 0.2, '#ff8fb8'); ell(0.34, -0.78, 0.24, 0.2, '#8fd0ff');
  }
  if (kind === 'straw') {
    for (const s of [-1, 0, 1]) ell(s * 0.36, -0.86, 0.27, 0.17, '#58b84e');
    const n = Math.max(1, Math.round(r * 0.07));
    for (const [u, v] of [[-0.62, -0.35], [0, -0.5], [0.62, -0.35], [-0.72, 0.42], [0.7, 0.42], [0, 0.74], [-0.35, 0.68], [0.36, 0.7]]) px(...P(u, v), n, n + 1, '#ffe59a');
  }
  if (kind === 'bear' || kind === 'cat') ell(0, 0.3, 0.36, 0.25, tint(col, 0.55), false, false);
  // the face keeps its shape when the body is flat
  both((s) => {
    const [ex, ey] = P(s * (kind === 'frog' ? 0.5 : 0.4), kind === 'frog' ? -0.78 : -0.02), [bx, by] = P(s * 0.68, 0.27);
    oval(bx, by, Math.max(1.5, r * 0.15 * sx), Math.max(1, r * 0.1 * sy), kind === 'straw' ? '#ff9fb0' : '#ff9cb4', false, false);
    if (kind === 'frog') oval(ex, ey, r * 0.2, r * 0.2, '#ffffff', false, false);
    if (mood === 'closed') { const n = Math.max(1, Math.round(r * 0.13)); for (let i = -n; i <= n; i++) px(ex + i, ey - (1 - (i / n) ** 2) * r * 0.09, 1, Math.max(1, Math.round(r * 0.05)), INK); }
    else { const n = Math.max(1, Math.round(r * 0.07)); oval(ex, ey, Math.max(1.3, r * 0.105), Math.max(1.6, r * 0.14), INK, false, false); px(ex - n, ey - r * 0.1, n, n, '#ffffff'); }
  });
  const [mx, my] = P(0, 0.24), mw = Math.max(1, Math.round(r * 0.14));
  if (kind === 'chick') oval(mx, my - r * 0.05, r * 0.16, r * 0.1, '#f28a2e', false, true);
  else if (mood === 'wow') oval(mx, my + r * 0.08, r * 0.13, r * 0.12, '#8a2c48', false, true);
  else for (let i = -mw; i <= mw; i++) px(mx + i, my + Math.round((1 - (i / mw) ** 2) * r * 0.1), 1, Math.max(1, Math.round(r * 0.05)), INK);
  if (r > 14) { const [x, y] = P(-0.52, -0.52); oval(x, y, r * 0.17 * sx, r * 0.09 * sy, '#ffffff', false, false); }
  return { rows, w, h, cx, cy };
}

const cache = new Map();
function baked(kind, r, level, mood) {
  const key = `${kind}|${r}|${level}|${mood}`; let s = cache.get(key);
  if (s) return s;
  const g = paintSquishy(kind, r, flatSize(level / LEVELS), mood), c = document.createElement('canvas'); c.width = g.w; c.height = g.h;
  const x = c.getContext('2d');
  g.rows.forEach((row, y) => { for (let i = 0; i < g.w;) { let j = i + 1; while (j < g.w && row[j] === row[i]) j++; if (row[i]) { x.fillStyle = row[i]; x.fillRect(i, y, j - i, 1); } i = j; } });
  s = { img: c, w: g.w / 2, h: g.h / 2, cx: g.cx / 2, cy: g.cy / 2 }; cache.set(key, s);
  return s;
}

// Paints a pressed squishy's pictures ahead of time, one per call, so the first squeeze runs smoothly.
export function warmSquishy(kind, r) {
  for (let l = 0; l <= LEVELS; l++) for (const m of l > 2 ? ['closed'] : l === 2 ? ['smile', 'closed', 'wow'] : ['smile', 'wow']) {
    if (!cache.has(`${kind}|${r * 2}|${l}|${m}`)) { baked(kind, r * 2, l, m); return true; }
  }
  return false;
}

// x, y: the middle of the body. r: its size in game pixels. p: how flat it is pressed. sx, sy: an extra wobble.
export function drawSquishy(ctx, kind, x, y, r, { p = 0, sx = 1, sy = 1, mood = 'smile' } = {}) {
  const level = Math.round(Math.max(0, Math.min(1, p)) * LEVELS), s = baked(kind, Math.round(r * 2), level, mood);
  const want = flatSize(p), have = flatSize(level / LEVELS);
  ctx.save(); ctx.translate(x, y); ctx.scale(sx * want.sx / have.sx, sy * want.sy / have.sy);
  ctx.drawImage(s.img, -s.cx, -s.cy, s.w, s.h); ctx.restore();
}
