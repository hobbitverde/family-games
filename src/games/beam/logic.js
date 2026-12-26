// AJ's balance beam: a new routine every time. Each move asks for a tap, a swipe up,
// a swipe sideways or a hold, timed to the star.
export const MOVE_POOL = [
  { name: 'Giro', input: 'tap' }, { name: 'Split', input: 'tap' },
  { name: 'Salto', input: 'up' }, { name: 'Back flip', input: 'up' }, { name: 'Flip', input: 'up' },
  { name: 'Cartwheel', input: 'side' }, { name: 'Arabesque', input: 'hold' },
];
export const LANDING = { name: '¡Aterriza!', input: 'tap' };
export const PAUSE_MS = 350;      // time to show the result before the next move
export const HOLD_MIN_MS = 150;   // shorter than this is a tap, not a hold (capped at 40% of the window)
export const PLAYER_FACTOR = { D: 1, AJ: 1.2, L: 1.5 };
const MAX_WOBBLES = 3;

export const windowMs = (i) => Math.max(60, 150 - 10 * i);
export function judge(offset, win) {
  const a = Math.abs(offset);
  return a <= win / 2 ? 'perfect' : a <= win ? 'good' : 'miss';
}
export const nextLevel = (level, s) => Math.max(1, Math.min(5, level + (s.fell ? -1 : s.finalMark >= 9 ? 1 : 0)));

function makeRoutine(rng, level) {
  const n = 8 + Math.min(2, level - 1), out = [];
  for (let i = 0; i < n - 1; i++) {
    const m = { ...MOVE_POOL[Math.floor(rng() * MOVE_POOL.length)] };
    if (m.input === 'side') m.dir = rng() < 0.5 ? 'left' : 'right';
    m.target = Math.max(800, 1000 + rng() * 600 - 50 * (level - 1));
    out.push(m);
  }
  out.push({ ...LANDING, target: Math.max(800, 1300 - 50 * (level - 1)) });
  return out;
}

export function createBeam({ rng = Math.random, player = 'AJ', level = 1 } = {}) {
  const factor = PLAYER_FACTOR[player] || 1;
  const g = {
    routine: makeRoutine(rng, level), level,
    move: 0, t: 0, score: 0, wobbles: 0, over: false, fell: false, finalMark: 0,
    phase: 'sweep', last: null, holding: false, holdAt: 0,
    current: () => g.routine[Math.min(g.move, g.routine.length - 1)],
    targetAt: (i) => g.routine[Math.min(i, g.routine.length - 1)].target,
    target: () => g.current().target,
    window: () => windowMs(g.move) * factor,
    // kind: 'tap' | 'up' | 'left' | 'right' | 'holdStart' | 'holdEnd' | 'cancel'
    input(kind, at = g.t) {
      if (g.over || g.phase !== 'sweep') return null;
      const m = g.current(), win = g.window(), off = at - m.target;
      if (m.input === 'hold') {
        if (kind === 'holdStart') {
          if (off < -win * 2) return g.resolve('miss');
          g.holding = true; g.holdAt = at; return 'holding';
        }
        if (kind === 'holdEnd' && g.holding) {
          g.holding = false;
          return g.resolve(at - g.holdAt < Math.min(HOLD_MIN_MS, win * 0.4) ? 'miss' : judge(off, win));
        }
        if (kind === 'cancel' && g.holding) { g.holding = false; return g.resolve('miss'); }
        if (kind === 'holdEnd' || kind === 'cancel') return null;
        return g.resolve('miss');
      }
      if (kind === 'holdStart' || kind === 'holdEnd' || kind === 'cancel') return null;
      const want = m.input === 'side' ? m.dir : m.input;
      return g.resolve(kind === want ? judge(off, win) : 'miss');
    },
    tap: (at) => g.input('tap', at),
    resolve(res) {
      g.last = res;
      if (res === 'perfect') g.score += 10; else if (res === 'good') g.score += 5; else g.wobbles++;
      g.phase = 'pause'; g.t = 0;
      if (g.wobbles >= MAX_WOBBLES) { g.fell = true; g.end(); }
      else if (g.move === g.routine.length - 1) g.end();
      return res;
    },
    end() { g.over = true; g.finalMark = Math.round((g.score / (g.routine.length * 10)) * 100) / 10; },
    update(dt) {
      if (g.over) return;
      g.t += dt;
      if (g.phase === 'sweep' && g.t > g.target() + g.window() && g.move === 0 && !g.holding) g.t = 0; // the first move waits until it is tried
      else if (g.phase === 'sweep' && g.t > g.target() + g.window()) { g.holding = false; g.resolve('miss'); }
      else if (g.phase === 'pause' && g.t >= PAUSE_MS) { g.move++; g.phase = 'sweep'; g.t = 0; }
    },
    stats: () => ({ finalMark: g.finalMark, wobbles: g.wobbles, fell: g.fell, level: nextLevel(level, g) }),
  };
  return g;
}
