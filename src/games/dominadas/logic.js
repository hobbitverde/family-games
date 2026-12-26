// Dominadas rules: keep the ball up by tapping it as it falls. Heights are pixels above the ground.
// Getting harder only speeds up time (pace), so the ball always flies the same kind of path.
import { W } from '../../engine/screen.js';

export const REACH = 110;                 // the ball can be played below this height
export const PARTS = ['pie', 'rodilla', 'cabeza'];
export const TRICKS = ['vuelta', 'tacon', 'arco'];
export const PLAYER = { D: { speed: 1, r: 21 }, AJ: { speed: 0.88, r: 24 }, L: { speed: 0.74, r: 29 } };
export const MAX_PACE = 1.5, WALL = 14;
const G = 220, APEX = { pie: 186, rodilla: 160, cabeza: 172 }, TRICK_APEX = 192;
const TRICK_MS = 350, TRICK_POINTS = 5, SIDE = 55;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pf = (player) => PLAYER[player] || PLAYER.D;
export const paceFor = (player, level, touches) =>
  Math.min(MAX_PACE, 1 + (level - 1) * 0.06 + Math.floor(touches / 10) * 0.05) * pf(player).speed;
export const partAt = (h) => (h < 32 ? 'pie' : h < 66 ? 'rodilla' : 'cabeza');
export const nextLevel = (level, { touches }) => clamp(level + (touches >= 40 ? 1 : touches < 8 ? -1 : 0), 1, 5);
const lift = (from, to) => Math.sqrt(2 * G * Math.max(1, to - from));

export function createDominadas({ rng = Math.random, player = 'D', level = 1 } = {}) {
  const r = pf(player).r, done = new Set();
  let points = 0, switches = 0, sinceTouch = Infinity, canTrick = false, goldIn = 0, trickNo = Math.floor(rng() * TRICKS.length), trickCount = 0;
  const nextGold = () => 6 + Math.floor(rng() * 5);
  goldIn = nextGold();
  const g = {
    state: 'ready', x: W / 2, h: 6, vx: 0, vy: 0, gold: false, touches: 0, last: null, events: [], r,
    get mult() { return Math.min(4, 1 + Math.floor(switches / 2)); },
    get score() { return points; },
    get pace() { return paceFor(player, level, g.touches); },
    inReach: () => g.state === 'play' && g.vy < 0 && g.h <= REACH,
    // A finger lands. The target is taller than wide: thumbs land a little behind a falling ball.
    press({ x, h }) {
      if (g.state === 'over') return null;
      const off = (x - g.x) / r;
      if (g.state === 'ready') {
        if (Math.hypot(x - g.x, h - g.h) > r * 1.8) return null;
        g.state = 'play'; g.vy = lift(g.h, APEX.pie); g.events.push({ type: 'start' });
        return 'start';
      }
      if (!g.inReach() || Math.hypot(off, (h - g.h) / (r * 1.4)) > 1) return null;
      const part = partAt(g.h);
      switches = g.last && g.last !== part ? switches + 1 : 0;
      g.last = part; g.touches++; points += g.mult;
      canTrick = g.gold; g.gold = false; sinceTouch = 0;
      if (!canTrick) goldIn--;
      const drift = Math.min(26, 8 + g.touches * 0.3);
      g.vy = lift(g.h, APEX[part]);
      g.vx = -off * SIDE + (rng() * 2 - 1) * drift;
      g.events.push({ type: 'touch', part, faster: g.touches % 10 === 0 });
      return part;
    },
    // The finger that just saved a gold ball flicks up.
    trick() {
      if (g.state !== 'play' || !canTrick || sinceTouch > TRICK_MS) return null;
      canTrick = false;
      const name = TRICKS[trickNo++ % TRICKS.length];
      done.add(name); trickCount++; switches += 2; points += TRICK_POINTS * g.mult;
      g.vy = lift(g.h, TRICK_APEX);
      g.events.push({ type: 'trick', name });
      return name;
    },
    update(dt) {
      if (g.state !== 'play') return;
      sinceTouch += dt;
      const s = (dt * g.pace) / 1000, before = g.vy;
      g.h += g.vy * s - (G * s * s) / 2; g.vy -= G * s; g.x += g.vx * s;
      if (g.x < WALL) { g.x = 2 * WALL - g.x; g.vx = Math.abs(g.vx); }
      if (g.x > W - WALL) { g.x = 2 * (W - WALL) - g.x; g.vx = -Math.abs(g.vx); }
      // it turns gold at the top of its flight, in plain sight
      if (before > 0 && g.vy <= 0 && goldIn <= 0) { g.gold = true; goldIn = nextGold(); g.events.push({ type: 'gold' }); }
      if (g.h <= 0) { g.h = 0; g.state = 'over'; g.gold = false; g.events.push({ type: 'drop' }); }
    },
    stats: () => ({ touches: g.touches, tricks: [...done], trickCount, level: nextLevel(level, g) }),
  };
  return g;
}
