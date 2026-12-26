// Penales: shoot, then shoot away from the keeper. The keeper's dive is fixed through rng.
const scored = (g) => g.state === 'result' && g.outcome === 'goal';
const failed = (g) => g.state === 'result' && g.outcome !== 'goal';
const base = { slow: 1, after: 1400, still: true, setup() {}, ready: (g) => g.state === 'aim', done: scored, missed: failed };
export const STEPS = [
  { ...base, text: 'tu_shoot', opts: { rng: () => 0.95 }, gesture: () => ({ type: 'swipe', x: 72, y: 200, dx: -4, dy: -80 }) }, // he dives far right
  { ...base, text: 'tu_corner', opts: { rng: () => 0.5 }, gesture: () => ({ type: 'swipe', x: 72, y: 200, dx: -30, dy: -90 }) }, // he stays in the middle
];
