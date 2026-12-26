// ¡Apachurra! rules: hold a squishy until it is flat and glows, then let go. Nothing is ever lost.
import { KINDS } from '../../art/squishies.js';

export const GAME_MS = 60000, LATE_OK = 80, HEART = 10, PUFF = 2; // a finger may lift a moment after the glow ends
// ms to press it flat, ms it glows, ms to puff up again
export const TYPES = { foam: { flat: 850, glow: 750, puff: 1000 }, jelly: { flat: 500, glow: 600, puff: 650 }, mochi: { flat: 1200, glow: 850, puff: 850 } };
export const FEEL = { straw: 'jelly', chick: 'foam', frog: 'jelly', bunny: 'mochi', cat: 'foam', bear: 'foam', uni: 'mochi' };
const GLOW = { L: 1.5, AJ: 1, D: 0.65 };

export function timing(player, kind) { const t = TYPES[FEEL[kind]]; return { flat: t.flat, glow: t.glow * (GLOW[player] || 1), puff: t.puff }; }

export function createApachurra({ player = 'L', rng = Math.random, noClock = false, queue = [] } = {}) {
  let clock = 0, kinds = new Set();
  const g = {
    state: 'wait', t: 0, timeLeft: GAME_MS, score: 0, over: false, kind: null, queue: [...queue],
    flat: 0, glowing: false, last: null, combo: 1, streak: 0, bestStreak: 0, hearts: 0, puffs: 0, events: [],
    get since() { return clock; }, // ms in this state
    press() { if (g.state !== 'wait' || g.over) return false; go('hold'); g.last = null; g.events.push({ type: 'press' }); return true; },
    release() {
      if (g.state !== 'hold') return null;
      return puff(clock >= timing(player, g.kind).flat ? 'heart' : 'early');
    },
    // the squeeze was interrupted, not finished: it just comes back up
    cancel() { if (g.state === 'hold') { go('wait'); g.flat = 0; g.glowing = false; } },
    update(dt) {
      if (g.over) return;
      g.t += dt; clock += dt;
      if (!noClock && (g.timeLeft = Math.max(0, g.timeLeft - dt)) === 0) { g.over = true; g.state = 'over'; g.glowing = false; g.events.push({ type: 'over' }); return; }
      const t = timing(player, g.kind);
      if (g.state === 'hold') {
        g.flat = Math.min(1, clock / t.flat);
        const lit = clock >= t.flat && clock < t.flat + t.glow;
        if (lit && !g.glowing) g.events.push({ type: 'glow' });
        g.glowing = lit;
        if (clock >= t.flat + t.glow + LATE_OK) puff('late');
      } else if (g.state === 'puff' && clock >= t.puff) { next(); go('wait'); g.events.push({ type: 'next' }); }
    },
    stats: () => ({ hearts: g.hearts, bestStreak: g.bestStreak, kinds: [...kinds] }),
  };
  const go = (s) => { g.state = s; clock = 0; };
  function next() { if (g.queue.length < 4) g.queue.push(...bag()); g.kind = g.queue.shift(); g.flat = 0; }
  // every kind once, in a new order; never the same twice in a row
  function bag() {
    const b = [...KINDS]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    if (b[0] === (g.queue.at(-1) || g.kind)) b.push(b.shift());
    return b;
  }
  function puff(how) {
    let points = PUFF; g.puffs++; g.last = how; g.glowing = false;
    if (how === 'heart') {
      g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); g.hearts++; kinds.add(g.kind);
      points = HEART * g.combo; g.combo = Math.min(4, 1 + Math.floor(g.streak / 3));
    } else { g.streak = 0; g.combo = 1; }
    g.score += points; go('puff'); g.events.push({ type: 'puff', how, points });
    return how;
  }
  next();
  return g;
}
