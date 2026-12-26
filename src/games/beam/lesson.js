// Beam Star: tap, swipe and hold, each on the star.
const routine = (m) => (g) => { g.routine = [0, 1, 2].map(() => ({ ...m, target: 1100 })); };
const base = { slow: 0.55, after: 600, ready: (g) => g.phase === 'sweep' && Math.abs(g.t - g.target()) <= g.window() * 0.4, done: (g) => g.phase === 'pause' && g.last !== 'miss', missed: (g) => g.phase === 'pause' && g.last === 'miss' };
const at = { x: 72, y: 215 };
export const STEPS = [
  { ...base, text: 'tu_star', setup: routine({ name: 'Giro', input: 'tap' }), gesture: () => ({ type: 'tap', ...at }) },
  { ...base, text: 'tu_arrow', setup: routine({ name: 'Cartwheel', input: 'side', dir: 'right' }), gesture: () => ({ type: 'swipe', x: 52, y: at.y, dx: 40, dy: 0 }) },
  { ...base, text: 'tu_hold', setup: routine({ name: 'Arabesque', input: 'hold' }),
    // press a little before the star, let go on it
    ready: (g) => (g.holding ? base.ready(g) : g.phase === 'sweep' && g.t >= g.target() - g.window() * 1.9 && g.t <= g.target()),
    gesture: (g) => ({ type: g.holding ? 'release' : 'press', ...at }) },
];
