// D's math sprint: 60 seconds of mental math. The level adapts (3 right up, 2 wrong down)
// and harder levels score more; streaks give a speed burst. calm: a set number of questions, no clock.
import { makeQuestion } from '../../core/questions.js';
import { createPace, CALM_QUESTIONS } from '../../core/calm.js';
import { adapt, levelMult, REVEAL_MS, FRESH_MS } from '../../core/adapt.js';

export const GAME_MS = 60000, BASE_POINTS = 10, MAX_LEVEL = 8;

export function createMathSprint(opts = {}) {
  const o = typeof opts === 'function' ? { rng: opts } : opts;
  const rng = o.rng || Math.random;
  let ad = { level: Math.max(1, Math.min(MAX_LEVEL, o.level || 1)), up: 0, down: 0 };
  const next = () => { if (g.pace.answered()) g.over = true; else g.question = makeQuestion('d', g.level, rng); };
  const g = {
    level: ad.level, correct: 0, score: 0, streak: 0, bestStreak: 0, pace: createPace(GAME_MS, o.calm ? CALM_QUESTIONS.mathSprint : 0), get timeLeft() { return g.pace.timeLeft; }, set timeLeft(ms) { g.pace.timeLeft = ms; }, over: false, progress: 0,
    question: makeQuestion('d', ad.level, rng), lastResult: null, solved: null, // solved: the held answer (tutorial, o.hold)
    reveal: 0, wrong: null, fresh: 0, // after a wrong answer: ms left of showing the right one, and the choice tapped; fresh: ms left of a question that just came by itself
    answer(choice) {
      if (g.over || g.reveal || g.solved !== null) return false;
      const right = choice === g.question.answer;
      if (right) {
        g.streak++; g.correct++; g.bestStreak = Math.max(g.bestStreak, g.streak);
        g.score += Math.round(BASE_POINTS * levelMult(g.level) * (g.streak >= 3 ? 1.5 : 1));
        g.progress++;
        g.lastResult = 'good';
      } else { g.streak = 0; g.lastResult = 'bad'; }
      ad = adapt(ad, right, MAX_LEVEL); g.level = ad.level;
      if (right && o.hold) g.solved = choice;
      else if (right) next();
      else if (!o.hold) { g.reveal = REVEAL_MS; g.wrong = choice; }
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
