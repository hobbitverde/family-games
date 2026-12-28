// L's counting: count the pictures, add two groups, or pick the bigger group. Adapts to L. calm: a set number of questions, no clock.
import { makeQuestion } from '../../core/questions.js';
import { createPace, CALM_QUESTIONS } from '../../core/calm.js';
import { adapt, levelMult, REVEAL_MS, FRESH_MS } from '../../core/adapt.js';

export const GAME_MS = 60000, MAX_LEVEL = 4;
export const BUTTONS = [0, 1, 2, 3].map((i) => ({ x: 8 + i * 33, y: 196, w: 30, h: 34 }));
// which has more: the two groups are cards, and the card is the button
export const CARDS = [{ x: 4, y: 32, w: 66, h: 190 }, { x: 74, y: 32, w: 66, h: 190 }];

export function createCounting(opts = {}) {
  const o = typeof opts === 'function' ? { rng: opts } : opts;
  const rng = o.rng || Math.random;
  let ad = { level: Math.max(1, Math.min(MAX_LEVEL, o.level || 1)), up: 0, down: 0 };
  const next = () => { if (g.pace.answered()) g.over = true; else g.round = makeQuestion('l', g.level, rng); };
  const g = {
    level: ad.level, correct: 0, score: 0, streak: 0, bestStreak: 0, pace: createPace(GAME_MS, o.calm ? CALM_QUESTIONS.counting : 0), get timeLeft() { return g.pace.timeLeft; }, set timeLeft(ms) { g.pace.timeLeft = ms; }, over: false, last: null, solved: null, // solved: the held answer (tutorial, o.hold)
    reveal: 0, wrong: null, fresh: 0, // after a wrong answer: ms left of showing the right one, and the choice tapped; fresh: ms left of a question that just came by itself
    round: makeQuestion('l', ad.level, rng),
    answer(n) {
      if (g.over || g.reveal || g.solved !== null) return false;
      const right = n === g.round.answer;
      ad = adapt(ad, right, MAX_LEVEL);
      if (!right) {
        g.last = 'bad'; g.streak = 0; g.level = ad.level;
        if (!o.hold) { g.reveal = REVEAL_MS; g.wrong = n; }
        return true;
      }
      g.correct++; g.score += Math.round(10 * levelMult(g.level)); g.last = 'good'; g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
      g.level = ad.level;
      if (o.hold) g.solved = n; else next();
      return true;
    },
    stats: () => ({ correct: g.correct, bestStreak: g.bestStreak, level: g.level }),
    update(dt) {
      if (g.over) return;
      if (g.pace.tick(dt)) { g.over = true; return; }
      g.fresh = Math.max(0, g.fresh - dt);
      if (g.reveal && !(g.reveal = Math.max(0, g.reveal - dt))) { g.wrong = null; g.fresh = FRESH_MS; next(); }
    },
  };
  return g;
}
