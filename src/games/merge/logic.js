// Squishy Merge rules: drop squishies in a box; two of the same squash together into the next one.
import { KINDS } from '../../art/squishies.js';
import { createPile } from './pile.js';

export const GAME_MS = 90000, COOL_MS = 250, SPILL_MS = 1500, CHAIN_MS = 900;
export const BOX = { left: 14, right: 130, rim: 80, floor: 220 }, HELD_Y = 62;
export const RADIUS = [7, 9, 11, 13, 16, 19.5, 24];
export const POINTS = [0, 2, 4, 8, 15, 25, 40], PARTY = 100; // for making one of each kind; for two unicorns
const WAITING = 3; // quick fingers: this many drops may wait their turn
const DROPPED = 3, FULL_MS = 1500, LANDED_MS = 900, WAIT_MS = 130; // a new one is seen before it merges again

export function createMerge({ player = 'L', rng = Math.random, noClock = false } = {}) {
  const pile = createPile(BOX), pick = () => Math.floor(rng() * DROPPED);
  let cool = 0, full = 0, lost = false, spill = 0, lastMerge = -1e9, waiting = [];
  const g = {
    state: 'play', t: 0, timeLeft: GAME_MS, score: 0, over: false, aimX: 72, held: pick(), next: pick(),
    drops: 0, merges: 0, chain: 0, best: 0, spills: 0, found: new Set(), events: [],
    get bodies() { return pile.bodies; },
    get filling() { return full > 300; }, // above the rim: about to be full
    put: (kind, x, y) => { g.found.add(kind); return pile.add(kind, x, y, RADIUS[kind]); },
    aim(x) { const r = RADIUS[g.held]; g.aimX = Math.max(BOX.left + r, Math.min(BOX.right - r, x)); },
    canDrop: () => g.state === 'play' && !g.over && cool <= 0,
    drop() {
      if (!g.canDrop()) return false;
      g.aim(g.aimX); const x = g.aimX; g.put(g.held, x, HELD_Y); g.drops++; cool = COOL_MS;
      g.held = g.next; g.next = pick(); g.aim(g.aimX); g.events.push({ type: 'drop', x });
      return true;
    },
    // The finger let go. Too soon after the last one? Then it drops as soon as it can, at this same place.
    release() {
      if (g.state !== 'play' || g.over) return false;
      if (!waiting.length && g.canDrop()) return g.drop();
      if (waiting.length < WAITING) waiting.push(g.aimX);
      return false;
    },
    update(dt) {
      if (g.over) return;
      g.t += dt;
      if (g.state === 'spill') { // the clock waits while they bounce out
        for (const b of pile.bodies) { b.vy += 0.0009 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
        if ((spill -= dt) <= 0) { pile.bodies.length = 0; g.state = 'play'; cool = 0; full = 0; }
        return;
      }
      if (!noClock && (g.timeLeft = Math.max(0, g.timeLeft - dt)) === 0) { end('time'); return; }
      cool = Math.max(0, cool - dt);
      if (waiting.length && g.canDrop()) { const finger = g.aimX; g.aim(waiting.shift()); g.drop(); g.aim(finger); }
      pile.step(dt, join);
      full = pile.bodies.some((b) => b.age > LANDED_MS && b.y - b.r < BOX.rim) ? full + dt : 0;
      if (full >= FULL_MS) { if (player === 'L') tip(); else end('full'); }
    },
    stats: () => ({ best: g.best, merges: g.merges, full: lost }),
  };
  function end(why) { g.over = true; g.state = 'over'; lost = why === 'full'; g.events.push({ type: 'over', why }); }
  function tip() {
    waiting = []; g.state = 'spill'; spill = SPILL_MS; g.spills++; g.events.push({ type: 'spill' });
    for (const b of pile.bodies) { b.vx = (rng() - 0.5) * 0.24; b.vy = -0.35 - rng() * 0.25; }
  }
  function join(a, b) {
    if (a.kind !== b.kind || a.gone || b.gone || (a.made && a.age < WAIT_MS) || (b.made && b.age < WAIT_MS)) return;
    a.gone = b.gone = true; pile.remove(a); pile.remove(b);
    g.chain = g.t - lastMerge <= CHAIN_MS ? Math.min(4, g.chain + 1) : 1; lastMerge = g.t; g.merges++;
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, kind = a.kind + 1, party = kind === KINDS.length;
    const points = (party ? PARTY : POINTS[kind]) * g.chain; g.score += points;
    if (!party) { pile.add(kind, x, y, RADIUS[kind], true).made = true; g.best = Math.max(g.best, kind); }
    g.events.push({ type: party ? 'party' : 'merge', kind, x, y, points, chain: g.chain, first: !party && !g.found.has(kind) });
    if (!party) g.found.add(kind);
  }
  return g;
}
