// Touch input: turns pointer gestures into tap / swipe events in logical pixels.
import { toLogical } from './screen.js';

export const SWIPE_MIN = 12;

export function classify(start, end) {
  const dx = end.x - start.x, dy = end.y - start.y;
  if (Math.hypot(dx, dy) >= SWIPE_MIN) {
    return { type: 'swipe', x: start.x, y: start.y, dx, dy, dt: end.t - start.t, path: end.path };
  }
  return { type: 'tap', x: start.x, y: start.y };
}

// Pure gesture tracker: down -> 'down'; up -> 'up' (with held ms) then 'tap' or 'swipe'; cancel -> 'cancel'.
export function createGesture(onEvent) {
  let start = null, path = [];
  return {
    down(p) { start = p; path = [p]; onEvent({ type: 'down', x: p.x, y: p.y, t: p.t }); },
    move(p) { if (!start) return; path.push(p); onEvent({ type: 'move', x: p.x, y: p.y, dx: p.x - start.x, dy: p.y - start.y }); },
    up(p) {
      if (!start) return;
      const s = start; start = null;
      onEvent({ type: 'up', x: p.x, y: p.y, t: p.t, held: p.t - s.t });
      onEvent(classify(s, { ...p, path }));
    },
    cancel() { if (!start) return; start = null; onEvent({ type: 'cancel' }); },
  };
}

// area: where touches are heard; wider than the canvas so a swipe may start in the black bars.
// path: the logical points visited during the gesture (used to read curve on swipes).
export function attachInput(canvas, getScale, onEvent, onFirstTouch = () => {}, area = canvas) {
  const g = createGesture(onEvent);
  const pt = (e) => {
    const p = toLogical(e.clientX, e.clientY, canvas.getBoundingClientRect(), getScale());
    return { ...p, t: performance.now() };
  };
  // Two thumbs: the newest finger is the one that counts; the older one can't bend its gesture.
  let active = null;
  const mine = (e) => e.pointerId === active;
  area.addEventListener('pointerdown', (e) => { e.preventDefault(); onFirstTouch(); active = e.pointerId; g.down(pt(e)); });
  area.addEventListener('pointermove', (e) => { if (mine(e)) g.move(pt(e)); });
  area.addEventListener('pointerup', (e) => { if (mine(e)) { active = null; g.up(pt(e)); } });
  area.addEventListener('pointercancel', (e) => { if (mine(e)) { active = null; g.cancel(); } });
}
