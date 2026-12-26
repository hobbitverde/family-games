// Squishy Merge: drop one, then drop one on its twin.
import { BOX, RADIUS } from './logic.js';
const Y = 150;
const lesson = (text, others, to) => ({
  text, slow: 1, after: 1100, still: true, waits: true, opts: { noClock: true },
  setup: (g) => { g.held = 1; g.next = 1; g.aim(72); for (const [k, x] of others) g.put(k, x, BOX.floor - RADIUS[k]); },
  ready: (g) => g.drops === 0,
  gesture: () => ({ type: 'swipe', x: 72, y: Y, dx: to - 72, dy: 0 }),
});
const landed = (g) => g.over || (g.drops > 0 && g.bodies.length > 0 && Math.min(...g.bodies.map((b) => b.age)) > 900);
export const STEPS = [
  { ...lesson('tu_drop', [], 110), done: (g) => g.drops > 0 && g.bodies.some((b) => b.age > 900), missed: () => false },
  { ...lesson('tu_same', [[1, 36], [2, 110]], 36), done: (g) => g.merges > 0, missed: landed },
];
