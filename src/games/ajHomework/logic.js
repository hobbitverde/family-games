// AJ's homework: a times-table question, then a word to spell, and repeat. 60 seconds, or calm: a set number of questions and no clock.
import { makeQuestion, timesSet, timesFact } from '../../core/questions.js';
import { adapt, levelMult, REVEAL_MS, FRESH_MS } from '../../core/adapt.js';
import { createPace, CALM_QUESTIONS } from '../../core/calm.js';
import { WORDS } from '../../data/words.js';

export const GAME_MS = 60000;
export const LETTER_WAIT_MS = 500; // after a wrong letter
const ALPHA = { en: 'abcdefghijklmnopqrstuvwxyz', es: 'abcdefghijlmnopqrstuvxyzñáéó' };

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

export function letterPool(word, lang, rng = Math.random) {
  const letters = [...word];
  const others = shuffle([...ALPHA[lang]].filter((c) => !word.includes(c)), rng).slice(0, 3);
  return shuffle([...letters, ...others], rng);
}

export { timesSet };
export const MAX_LEVEL = 5;
export const tierFor = (level) => Math.min(3, Math.ceil(level / 2) + (level >= 5 ? 1 : 0));

export function createAjHomework(opts = {}) {
  const o = typeof opts === 'function' ? { rng: opts } : opts;
  const rng = o.rng || Math.random, speech = o.speech || { available: false, say() {} };
  let ad = { level: Math.max(1, Math.min(MAX_LEVEL, o.level || 1)), up: 0, down: 0 };
  let lastWord = null, n = 0, missed = [];
  const wordsFor = (level) => {
    const can = (lang) => (speech.can ? speech.can(lang) : speech.available);
    const ok = WORDS.filter((w) => (w.icon || can(w.lang)) && w !== lastWord);
    const tier = ok.filter((w) => w.tier === tierFor(level));
    return tier.length ? tier : ok;
  };
  const nextTimes = () => {
    missed.forEach((m) => { m.wait--; });
    const due = missed.findIndex((m) => m.wait <= 0);
    if (due >= 0) { const [m] = missed.splice(due, 1); return timesFact(m.a, m.b, rng); }
    return makeQuestion('aj', g.level, rng);
  };
  const nextRound = () => {
    n++;
    if (n % 2 === 1) return { kind: 'times', q: nextTimes() };
    const list = wordsFor(g.level), w = list[Math.floor(rng() * list.length)];
    lastWord = w;
    return { kind: 'spell', word: w.word, lang: w.lang, icon: w.icon || null, typed: '', pool: letterPool(w.word, w.lang, rng).map((ch) => ({ ch, used: false })) };
  };
  const learn = (right) => { ad = adapt(ad, right, MAX_LEVEL); g.level = ad.level; };
  const goOn = () => { if (g.pace.answered()) g.over = true; else g.round = nextRound(); };
  const next = (answer) => { if (o.hold) g.solved = answer; else goOn(); };
  const g = {
    level: ad.level, score: 0, pace: createPace(GAME_MS, o.calm ? CALM_QUESTIONS.ajHomework : 0), get timeLeft() { return g.pace.timeLeft; }, set timeLeft(ms) { g.pace.timeLeft = ms; }, over: false, round: null, last: null, done: 0, words: 0, facts: 0, solved: null, // solved: the held answer or word (tutorial, o.hold)
    reveal: 0, wrong: null, fresh: 0, // after a wrong answer: ms left of showing the right one, and the choice tapped; fresh: ms left of a question that just came by itself
    letterWait: 0,
    answer(choice) {
      if (g.over || g.reveal || g.solved !== null || g.round.kind !== 'times') return false;
      const q = g.round.q;
      if (choice === q.answer) { g.score += Math.round(10 * levelMult(g.level)); g.done++; g.facts++; g.last = 'good'; learn(true); next(choice); }
      else {
        g.last = 'bad'; learn(false);
        if (q.a && !missed.some((m) => m.a === q.a && m.b === q.b)) missed.push({ a: q.a, b: q.b, wait: 1 + Math.floor(rng() * 2) });
        if (!o.hold) { g.reveal = REVEAL_MS; g.wrong = choice; }
      }
      return true;
    },
    tapLetter(i) {
      const r = g.round;
      if (g.over || g.letterWait || g.solved !== null || r.kind !== 'spell' || !r.pool[i] || r.pool[i].used) return null;
      const want = [...r.word][[...r.typed].length];
      if (r.pool[i].ch !== want) { g.last = 'bad'; learn(false); if (!o.hold) g.letterWait = LETTER_WAIT_MS; return 'wrong'; }
      r.pool[i].used = true; r.typed += r.pool[i].ch;
      if (r.typed === r.word) { g.score += Math.round((10 + [...r.word].length) * levelMult(g.level)); g.done++; g.words++; g.last = 'good'; learn(true); next(r.word); return 'word'; }
      return 'letter';
    },
    stats: () => ({ words: g.words, facts: g.facts, level: g.level }),
    update(dt) {
      if (g.over) return;
      if (g.pace.tick(dt)) { g.over = true; return; }
      g.letterWait = Math.max(0, g.letterWait - dt);
      g.fresh = Math.max(0, g.fresh - dt);
      if (g.reveal && !(g.reveal = Math.max(0, g.reveal - dt))) { g.wrong = null; g.fresh = FRESH_MS; goOn(); }
    },
  };
  g.round = nextRound();
  return g;
}
