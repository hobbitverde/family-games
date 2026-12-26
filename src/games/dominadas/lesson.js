// Dominadas: tap the ball as it falls, then the gold ball's trick.
import { toBall } from './scene.js';
const BASE_Y = toBall({ x: 0, y: 0 }).h;
const drop = (gold) => (g) => Object.assign(g, { state: 'play', x: 88, h: 165, vx: 0, vy: 0, gold });
const base = { slow: 0.6, after: 900, ready: (g) => g.inReach() && g.h <= 62 };
export const STEPS = [
  { ...base, text: 'tu_keep', setup: drop(false), gesture: (g) => ({ type: 'tap', x: g.x, y: BASE_Y - g.h }), done: (g) => g.touches > 0, missed: (g) => g.state === 'over' },
  { ...base, text: 'tu_gold', setup: drop(true), gesture: (g) => ({ type: 'swipe', x: g.x, y: BASE_Y - g.h, dx: 0, dy: -45 }),
    done: (g) => g.stats().trickCount > 0, missed: (g) => g.state === 'over' || (g.touches > 0 && g.vy < 0) },
];
