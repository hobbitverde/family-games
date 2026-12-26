// Tablas + Spelling: tap the answer, then spell a word letter by letter.
import { GAME_MS } from './logic.js';
import { CHOICE, LETTER } from './scene.js';
const mid = (r) => ({ type: 'tap', x: r.x + r.w / 2, y: r.y + r.h / 2 });
const base = { slow: 1, after: 900, quiz: true, opts: { hold: true }, freeze(g) { g.timeLeft = GAME_MS; } };
export const STEPS = [
  { ...base, text: 'tu_answer', setup(g) { g.round = { kind: 'times', q: { text: '2 × 3', a: 2, b: 3, answer: 6, choices: [5, 8, 6, 9] } }; },
    key: (g) => g.facts, ready: (g) => !g.facts, done: (g) => g.facts > 0,
    gesture: (g) => mid(CHOICE(Math.max(0, g.round.q ? g.round.q.choices.indexOf(g.round.q.answer) : 0))) },
  { ...base, text: 'tu_letters', setup(g) { g.round = { kind: 'spell', word: 'sol', lang: 'es', icon: 'i_sun', typed: '', pool: [...'lmsao'].map((ch) => ({ ch, used: false })) }; },
    key: (g) => g.words * 10 + (g.round.typed || '').length, ready: (g) => !g.words, done: (g) => g.words > 0,
    gesture(g) {
      const r = g.round, want = r.word && [...r.word][r.typed.length], at = r.pool ? r.pool.findIndex((p) => !p.used && p.ch === want) : 0;
      return mid(LETTER(Math.max(0, at), r.pool ? r.pool.length : 5));
    } },
];
