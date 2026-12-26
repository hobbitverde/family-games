// Sigue el Baile rules: watch the dance, then repeat it from memory. Each finished dance gains a move.
export const MOVES = ['up', 'down', 'left', 'right', 'tap'];
export const PLAYER = { D: { from: 3, pace: 0.85, moves: MOVES }, AJ: { from: 2, pace: 1, moves: MOVES }, L: { from: 2, pace: 1.25, moves: MOVES.slice(0, 4) } };
export const GOOD_MS = 1100, WOBBLE_MS = 1100, LEAD_MS = 700;
const MAX_WOBBLES = 3, HOLD = 0.75; // a pose lasts this part of the beat, so two the same are seen as two

const pf = (player) => PLAYER[player] || PLAYER.AJ;
// ms per move while the dance is shown
export const beatMs = (player, level, round) => Math.max(450, 860 - 25 * (round - 1) - 40 * (level - 1)) * pf(player).pace;
export const nextLevel = (level, { longest }) => Math.max(1, Math.min(5, level + (longest >= 8 ? 1 : longest < 4 ? -1 : 0)));

export function createDance({ rng = Math.random, player = 'AJ', level = 1 } = {}) {
  const { from, moves } = pf(player);
  let clock = 0, round = 1, paid = 0, right = 0, last = -1;
  const go = (state) => { g.state = state; clock = 0; };
  function show() { g.step = 0; g.shown = -1; last = -1; go('show'); }
  function add() {
    const d = g.dance, n = d.length, same = n > 1 && d[n - 1] === d[n - 2] ? d[n - 1] : null;
    const pool = moves.filter((m) => m !== same);
    d.push(pool[Math.floor(rng() * pool.length)]);
  }
  const g = {
    state: 'show', t: 0, dance: [], step: 0, shown: -1, score: 0, wobbles: 0, longest: 0, over: false, events: [],
    get holdMs() { return beatMs(player, level, round) * HOLD; }, // how long a shown pose lasts
    // show this dance from its first move
    start(dance) { g.dance = [...dance]; paid = 0; show(); },
    // after a pause: the same dance again, at no cost
    reshow() { if (g.state === 'show' || g.state === 'turn') show(); },
    act(move) {
      if (g.state !== 'turn' || !moves.includes(move)) return null;
      if (move !== g.dance[g.step]) {
        g.wobbles++; g.events.push({ type: 'wrong', move });
        if (g.wobbles >= MAX_WOBBLES) { g.over = true; go('over'); g.events.push({ type: 'over' }); } else go('wobble');
        return 'wrong';
      }
      g.step++;
      if (g.step > paid) { paid = g.step; right++; g.score += 5; }
      g.events.push({ type: 'right', move });
      if (g.step === g.dance.length) { g.score += 10; g.longest = Math.max(g.longest, g.dance.length); go('good'); g.events.push({ type: 'finish' }); }
      return 'right';
    },
    update(dt) {
      if (g.over) return;
      g.t += dt; clock += dt;
      if (g.state === 'show') {
        const beat = beatMs(player, level, round), at = clock - LEAD_MS, i = Math.floor(at / beat);
        if (at < 0) return;
        // the turn starts as soon as the last pose ends: nobody quick is ignored
        if (at >= (g.dance.length - 1 + HOLD) * beat) { g.shown = -1; go('turn'); return; }
        g.shown = at - i * beat < beat * HOLD ? i : -1;
        if (g.shown > last) { last = g.shown; g.events.push({ type: 'move', move: g.dance[last] }); }
      } else if (g.state === 'wobble' && clock >= WOBBLE_MS) show();
      else if (g.state === 'good' && clock >= GOOD_MS) { round++; paid = 0; add(); show(); }
    },
    stats: () => ({ longest: g.longest, moves: right, level: nextLevel(level, g) }),
  };
  while (g.dance.length < from) add();
  return g;
}
