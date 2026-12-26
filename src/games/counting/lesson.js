// ¡A Contar!: count the pictures, tap the number.
import { GAME_MS, BUTTONS } from './logic.js';
const mid = (r) => ({ type: 'tap', x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const STEPS = [
  { text: 'tu_count', slow: 1, after: 900, quiz: true, opts: { hold: true }, setup(g) { g.round = { text: '', a: 3, b: 0, answer: 3, icon: 'heart', choices: [2, 3, 4, 5] }; },
    freeze(g) { g.timeLeft = GAME_MS; }, key: (g) => g.correct, ready: (g) => !g.correct,
    gesture: (g) => mid(BUTTONS[Math.max(0, g.round.choices.indexOf(g.round.answer))]), done: (g) => g.correct > 0 },
];
