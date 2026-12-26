// Dribles rules: an endless dribble up the pitch in three lanes. Distances are metres.
// Obstacles sit at metre marks. A window of N ms is stored as the distance covered in N ms at
// full speed, so whenever the run slows down the player simply gets more time.
export const LANES = 3, BALLS = 3, GOAL_EVERY = 250, GOAL_MS = 2200, STUMBLE_MS = 1000;
export const MAX_SPEED = 17, MIN_GAP = 950, CONES_ONLY = 100;
export const MOVES = ['tap', 'up', 'down'];
export const PLAYER = { D: { speed: 1, window: 1 }, AJ: { speed: 0.85, window: 1.25 }, L: { speed: 0.7, window: 1.5 } };
const WINDOW_MS = 600, OLE_MS = 100, EARLY_MS = 150, TEACH_MS = 1700;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pf = (player) => PLAYER[player] || PLAYER.D;
const speedAt = (player, level, goals) => Math.min(MAX_SPEED, 9 + (level - 1) + goals * 1.2) * pf(player).speed;
export const startSpeed = (player, level) => speedAt(player, level, 0);
const gapAt = (goals) => Math.max(MIN_GAP, 1500 - goals * 110);
const freeLanes = (blocked) => [0, 1, 2].filter((l) => !blocked.includes(l));

// One stretch of obstacles between two goals. first: the opening stretch (cones, then one move at a time).
export function buildStretch({ rng, from, to, speed, gapMs, first = false }) {
  const list = [], m = (ms) => (speed * ms) / 1000;
  let at = from + m(1500), free = [0, 1, 2], intro = 0, likely = 1;
  while (at < to - m(700)) {
    const defender = first ? at >= CONES_ONLY && (intro < MOVES.length || rng() < 0.4) : rng() < 0.4;
    if (defender) {
      list.push({ at, kind: 'defender', move: first && intro < MOVES.length ? MOVES[intro++] : MOVES[Math.floor(rng() * MOVES.length)] });
      free = [0, 1, 2]; // the player may be in any lane afterwards
    } else {
      // usually shut the lane a player would be in, so there is always something to do
      const pick = (list) => list[Math.floor(rng() * list.length)];
      const others = [0, 1, 2].filter((l) => l !== likely), aim = rng() < 0.8;
      const open = aim ? pick(others) : likely;
      const blocked = rng() < 0.6 ? [0, 1, 2].filter((l) => l !== open) : [aim ? likely : pick(others)];
      if (blocked.includes(likely)) likely = freeLanes(blocked).sort((a, b) => Math.abs(a - likely) - Math.abs(b - likely))[0];
      const next = freeLanes(blocked);
      // two lanes to cross from the worst spot: give time for two swipes
      const far = Math.max(...free.map((a) => Math.min(...next.map((b) => Math.abs(a - b)))));
      if (far > 1) at += m(300);
      if (at >= to - m(700)) break;
      list.push({ at, kind: 'cones', blocked });
      free = next;
    }
    at += m(gapMs + rng() * 450);
  }
  return list;
}

export function nextLevel(level, { goals }) {
  return clamp(level + (goals >= 3 ? 1 : goals === 0 ? -1 : 0), 1, 5);
}

export function createDribble({ rng = Math.random, player = 'D', level = 1, seenMoves = [] } = {}) {
  const windowMs = WINDOW_MS * pf(player).window, oleMs = OLE_MS * pf(player).window;
  const seen = new Set(seenMoves), beaten = new Set();
  let points = 0, stumble = 0, goals = 0, defenders = 0, bestCombo = 0;
  const g = {
    state: 'run', dist: 0, speed: startSpeed(player, level), lane: 1, balls: BALLS, combo: 0, oles: 0,
    teach: null, t: 0, windowMs, obstacles: [], events: [],
    get mult() { return Math.min(4, 1 + Math.floor(g.combo / 5)); },
    get score() { return Math.floor(g.dist / 10) + points; },
    get stumbling() { return stumble > 0; },
    // milliseconds until the defender or cones arrive, at full speed
    msTo: (o) => ((o.at - g.dist) / g.speed) * 1000,
    inWindow: (o) => !o.done && g.msTo(o) <= windowMs && g.msTo(o) >= 0,
    act(what) {
      if (g.state !== 'run') return null;
      if (what === 'left' || what === 'right') { g.lane = clamp(g.lane + (what === 'left' ? -1 : 1), 0, LANES - 1); return 'lane'; }
      const o = g.obstacles.find((x) => !x.done);
      if (!o || o.kind !== 'defender' || stumble > 0) return null;
      const ms = g.msTo(o);
      if (ms > windowMs + (what === o.move ? EARLY_MS : 0)) return null;
      if (what !== o.move) { lose(o); return 'bad'; }
      const ole = Math.abs(ms - windowMs / 2) <= oleMs;
      if (ole) g.oles++;
      defenders++; beaten.add(what); seen.add(what); g.teach = null;
      win(o, ole ? 5 : 3); g.events.push({ type: ole ? 'ole' : 'move', move: what, o });
      return ole ? 'ole' : 'move';
    },
    update(dt) {
      if (g.state === 'over') return;
      g.t += dt;
      if (g.state === 'goal') { if (g.t >= GOAL_MS) { g.state = 'run'; g.t = 0; newStretch(); } return; }
      const next = g.obstacles.find((x) => !x.done);
      g.teach = next && next.kind === 'defender' && !seen.has(next.move) && g.msTo(next) <= TEACH_MS ? next.move : null;
      const pace = stumble > 0 ? 0.5 : g.teach ? 0.45 : 1;
      stumble = Math.max(0, stumble - dt);
      g.dist += (g.speed * pace * dt) / 1000;
      for (const o of g.obstacles) {
        if (o.done || g.dist < o.at) continue;
        if (stumble > 0) o.done = 'skip'; // still getting up: nothing can take another ball
        else if (o.kind === 'cones' && !o.blocked.includes(g.lane)) { win(o, 1); g.events.push({ type: 'cones', o }); }
        else lose(o);
        if (g.state === 'over') return;
      }
      g.obstacles = g.obstacles.filter((o) => o.at > g.dist - 8);
      const mark = (goals + 1) * GOAL_EVERY;
      if (g.dist >= mark) {
        g.dist = mark; goals++; points += 10; g.state = 'goal'; g.t = 0; g.teach = null; stumble = 0;
        g.obstacles = []; g.events.push({ type: 'goal' });
      }
    },
    stats: () => ({ metres: Math.floor(g.dist), oles: g.oles, defenders, goals, bestCombo, moves: [...beaten], level: nextLevel(level, { goals }) }),
  };
  function win(o, pts) { o.done = 'beaten'; g.combo++; bestCombo = Math.max(bestCombo, g.combo); points += pts * g.mult; }
  function lose(o) {
    o.done = 'hit'; g.balls--; g.combo = 0; g.teach = null; stumble = STUMBLE_MS; g.events.push({ type: 'hit', o });
    if (g.balls <= 0) { g.state = 'over'; g.t = 0; }
  }
  function newStretch() {
    g.speed = speedAt(player, level, goals);
    g.obstacles = buildStretch({ rng, from: g.dist, to: (goals + 1) * GOAL_EVERY, speed: g.speed, gapMs: gapAt(goals), first: goals === 0 });
  }
  newStretch();
  return g;
}
