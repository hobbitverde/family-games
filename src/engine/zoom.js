// Two fingers make a menu bigger, one finger moves it around. Only where `enabled` says so (menus, never a game).
// Works in screen points (0..W, 0..H of the unzoomed game); the view says which part of the game is shown.
import { W, H } from './screen.js';

export const ZOOM_MAX = 3;
export const PINCH_START = 16;   // the fingers must clearly spread or close: a second finger resting on the glass is no pinch
const PAN_START = 12, SNAP = 1.1;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createZoom({ enabled = () => true, onTake = () => {} } = {}) {
  let z = 1, x = 0, y = 0, grip = null, taken = false;
  const fingers = new Map();
  const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const middle = () => { const f = [...fingers.values()].slice(0, 2); return { x: f.reduce((s, p) => s + p.x, 0) / f.length, y: f.reduce((s, p) => s + p.y, 0) / f.length }; };
  const world = (p) => ({ x: x + p.x / z, y: y + p.y / z });
  // keeps the point `at` of the game under the screen point p
  const place = (at, p) => { x = clamp(at.x - p.x / z, 0, W - W / z); y = clamp(at.y - p.y / z, 0, H - H / z); };
  const hold = () => { grip = fingers.size ? { n: fingers.size, at: world(middle()), from: middle(), z, span: fingers.size > 1 ? span() : 0 } : null; };
  const take = () => { if (!taken) { taken = true; onTake(); } };

  const m = {
    get z() { return z; }, get x() { return x; }, get y() { return y; },
    world,
    reset() { z = 1; x = 0; y = 0; if (grip) hold(); },
    // Each returns true when the touch belongs to the zoom and nobody else should hear it.
    down(id, p) { fingers.set(id, p); hold(); return taken; },
    move(id, p) {
      if (!fingers.has(id)) return taken;
      fingers.set(id, p);
      if (!enabled() || !grip) return taken;
      const mid = middle();
      if (grip.n > 1) {
        if (!taken && Math.abs(span() - grip.span) > PINCH_START) { take(); hold(); }
        if (taken) { z = clamp(grip.z * span() / Math.max(1, grip.span), 1, ZOOM_MAX); place(grip.at, mid); }
      } else if (z > 1) {
        if (!taken && Math.hypot(mid.x - grip.from.x, mid.y - grip.from.y) > PAN_START) take();
        if (taken) place(grip.at, mid);
      }
      return taken;
    },
    up(id) {
      const was = taken;
      fingers.delete(id); hold();
      if (!fingers.size) taken = false;
      if (z < SNAP && fingers.size < 2) { z = 1; x = 0; y = 0; hold(); }
      return was;
    },
  };
  return m;
}
