// Math Sprint: tap the right answer.
import { GAME_MS } from './logic.js';
import { BTN } from './scene.js';
const mid = (r) => ({ type: 'tap', x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const STEPS = [
  { text: 'tu_answer', slow: 1, after: 900, quiz: true, opts: { hold: true }, setup(g) { g.question = { text: '2 + 3', answer: 5, choices: [4, 6, 5, 8] }; },
    freeze(g) { g.timeLeft = GAME_MS; }, key: (g) => g.correct, ready: (g) => !g.correct,
    gesture: (g) => mid(BTN(Math.max(0, g.question.choices.indexOf(g.question.answer)))), done: (g) => g.correct > 0 },
];
