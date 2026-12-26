// Penalty shootout rules: a cup of three rounds. Goal mouth runs 0 (left post) to 1 (right post);
// shot height h runs 0 (grass) to 1 (bar). The keeper remembers where you like to shoot.
export const FLIGHT_MS = 600, RESULT_MS = 1500, ROUND_MS = 2200, KICKS = 5;
export const ROUNDS = ['cuartos', 'semis', 'finalBar'];
export const RIVALS = ['Los Tigres', 'Rayo Lunes', 'Atlético Pizza'];
export const PLAYER = { D: { reach: 1, reaction: 1 }, AJ: { reach: 0.85, reaction: 1.25 }, L: { reach: 0.7, reaction: 1.5 } };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const reactionMs = (goals) => Math.max(250, 700 - 40 * goals);
const reach = (goals) => 0.14 + ((700 - reactionMs(goals)) / 450) * 0.1;
const accuracy = (goals) => Math.min(0.8, 0.35 + goals * 0.04);
const COL_X = [1 / 6, 0.5, 5 / 6];

export const shotX = ({ dx, curve = 0 }) => 0.5 + dx / 90 + curve * 0.12;
export function shotFromSwipe({ dx, dy, path }) {
  const curve = curveFromPath(path);
  return { x: shotX({ dx, curve }), h: clamp(-dy / 120, 0, 1), power: clamp(Math.hypot(dx, dy) / 140, 0.3, 1), curve };
}
export const zoneOf = (x, h) => (x < 1 / 3 ? 0 : x < 2 / 3 ? 1 : 2) + (h >= 0.5 ? 3 : 0);
const isTop = (h) => h >= 0.5;

export function resolveShot(x, dive, goals, { h = 0, power = 1, reachMul = 1 } = {}) {
  if (x < 0.04 || x > 0.96) return 'wide';
  if (isTop(h) && power >= 0.95) return 'over';
  const r = reach(goals) * reachMul * (isTop(h) ? 0.7 : 1) * (power < 0.5 ? 1.3 : 1);
  return Math.abs(x - dive) <= r ? 'save' : 'goal';
}

// Where the keeper dives. With enough history he sometimes reads your favourite zone.
export function chooseDive({ x, history = [], round = 0, level = 1, goals = 0, rng = Math.random }) {
  if (history.length >= 3 && rng() < 0.15 + 0.1 * round + 0.05 * level) {
    const count = [0, 0, 0, 0, 0, 0]; history.forEach((z) => count[z]++);
    const fav = count.indexOf(Math.max(...count));
    return { dive: COL_X[fav % 3], read: true };
  }
  const d = rng() < accuracy(goals) ? x + (rng() - 0.5) * 0.1 : 0.1 + rng() * 0.8;
  return { dive: clamp(d, 0.1, 0.9), read: false };
}

export function nextLevel(level, stats) {
  const up = stats.cupWon || stats.roundsWon >= 2 ? 1 : stats.roundsWon === 0 ? -1 : 0;
  return clamp(level + up, 1, 5);
}

export function createPenalty(opts = {}) {
  const o = typeof opts === 'function' ? { rng: opts } : opts;
  const rng = o.rng || Math.random, level = o.level || 1, pf = PLAYER[o.player] || PLAYER.D;
  const rivalKick = o.rivalKick || ((round) => rng() < 0.45 + 0.08 * round + 0.04 * level);
  const g = {
    state: 'aim', score: 0, goals: 0, misses: 0, streak: 0, over: false, level,
    shot: null, dive: 0.5, diveH: 0, outcome: null, t: 0, reachMul: pf.reach,
    round: 0, roundsWon: 0, cupWon: false, escuadras: 0, history: [], readsYou: false, saves: 0,
    mine: [], rival: { name: RIVALS[0], kicks: [] }, roundResult: null,
    shoot(swipe) {
      if (g.state !== 'aim' || g.over || !(swipe.dy < 0)) return false;
      const s = swipe.h != null ? swipe : shotFromSwipe(swipe);
      const { dive } = chooseDive({ x: s.x, history: g.history, round: g.round, level, goals: g.goals, rng });
      g.dive = dive; g.diveH = s.h;
      g.shot = s;
      g.outcome = resolveShot(s.x, dive, g.goals, { h: s.h, power: s.power, reachMul: pf.reach });
      g.history = [...g.history, zoneOf(s.x, s.h)].slice(-6);
      g.reaction = reactionMs(g.goals) * pf.reaction;
      g.state = 'flying'; g.t = 0;
      return true;
    },
    roundOver() {
      const a = g.mine.filter(Boolean).length, b = g.rival.kicks.filter(Boolean).length, n = g.mine.length;
      if (n < KICKS || g.rival.kicks.length < n) return null;
      return a === b ? null : a > b ? 'win' : 'lose';
    },
    update(dt) {
      if (g.state === 'aim' || g.state === 'over') return;
      g.t += dt;
      if (g.state === 'flying' && g.t >= FLIGHT_MS) {
        g.state = 'result'; g.t = 0;
        const goal = g.outcome === 'goal';
        g.mine.push(goal);
        if (goal) {
          g.goals++; g.streak++; g.score += 1 + (g.streak >= 3 ? 1 : 0);
          if (isTop(g.shot.h) && (g.shot.x < 0.25 || g.shot.x > 0.75)) { g.escuadras++; g.score++; g.escuadra = true; } else g.escuadra = false;
          g.saves = 0; g.readsYou = false;
        } else {
          g.misses++; g.streak = 0; g.escuadra = false;
          if (g.outcome === 'save') { g.saves++; if (g.saves >= 2) g.readsYou = true; } else g.saves = 0;
        }
        g.rival.kicks.push(!!rivalKick(g.round));
      } else if (g.state === 'result' && g.t >= RESULT_MS) {
        const r = g.roundOver();
        g.t = 0; g.shot = null;
        if (r) {
          g.state = 'roundEnd'; g.roundResult = r;
          if (r === 'win') { g.roundsWon++; g.score += 5; if (g.round === ROUNDS.length - 1) g.cupWon = true; }
        } else g.state = 'aim';
      } else if (g.state === 'roundEnd' && g.t >= ROUND_MS) {
        g.t = 0;
        if (g.roundResult === 'lose' || g.cupWon) { g.over = true; g.state = 'over'; }
        else { g.round++; g.mine = []; g.rival = { name: RIVALS[g.round], kicks: [] }; g.state = 'aim'; g.roundResult = null; }
      }
    },
    stats: () => ({ goals: g.goals, escuadras: g.escuadras, roundsWon: g.roundsWon, cupWon: g.cupWon, level: nextLevel(level, { roundsWon: g.roundsWon, cupWon: g.cupWon }) }),
  };
  return g;
}

// How much the swipe bowed sideways: -1 (left) .. 1 (right).
export function curveFromPath(path) {
  if (!path || path.length < 3) return 0;
  const s = path[0], e = path[path.length - 1];
  const len = Math.hypot(e.x - s.x, e.y - s.y) || 1;
  let best = 0;
  for (const p of path) {
    const d = ((e.x - s.x) * (p.y - s.y) - (e.y - s.y) * (p.x - s.x)) / len;
    if (Math.abs(d) > Math.abs(best)) best = d;
  }
  return Math.max(-1, Math.min(1, best / 12)) || 0;
}
