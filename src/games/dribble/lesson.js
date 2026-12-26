// Dribles: swipe round the cones, then copy the symbol over a defender.
import { MOVES } from './logic.js';
const only = (o) => (g) => { g.dist = 30; g.obstacles = [{ ...o, at: 30 + g.speed * 1.7 }]; g.target = g.obstacles[0]; };
const base = { slow: 0.6, after: 900, opts: { seenMoves: MOVES }, done: (g) => g.target.done === 'beaten', missed: (g) => g.target.done === 'hit' };
export const STEPS = [
  { ...base, text: 'tu_cones', setup: only({ kind: 'cones', blocked: [1] }),
    ready: (g) => !g.target.done && g.target.blocked.includes(g.lane) && g.msTo(g.target) <= 800,
    gesture: () => ({ type: 'swipe', x: 62, y: 190, dx: 34, dy: 0 }) },
  { ...base, text: 'tu_symbol', setup: only({ kind: 'defender', move: 'up' }),
    ready: (g) => g.inWindow(g.target) && g.msTo(g.target) <= g.windowMs * 0.75,
    gesture: () => ({ type: 'swipe', x: 72, y: 215, dx: 0, dy: -40 }) },
];
