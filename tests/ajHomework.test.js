import test from 'node:test';
import assert from 'node:assert/strict';
import { createAjHomework, letterPool } from '../src/games/ajHomework/logic.js';
import { WORDS } from '../src/data/words.js';
import { SPRITES } from '../src/art/sprites.js';
import { GLYPHS } from '../src/engine/font.js';

function seeded(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); }

test('word list: English and Spanish, 3-9 letters, pictures where drawn', () => {
  const en = WORDS.filter((w) => w.lang === 'en'), es = WORDS.filter((w) => w.lang === 'es');
  assert.ok(en.length >= 15 && es.length >= 15);
  for (const w of WORDS) {
    assert.ok([...w.word].length >= 3 && [...w.word].length <= 9, w.word);
    if (w.icon) assert.ok(SPRITES[w.icon], `icon ${w.icon}`);
    for (const ch of w.word) assert.ok(GLYPHS[ch], `${ch} in ${w.word}`);
  }
  assert.ok(es.some((w) => /[áéíóúñ]/.test(w.word)), 'some Spanish words use accents or ñ');
});

test('letter pool: every letter of the word (accents exact) plus 3 others', () => {
  const rng = seeded(4);
  for (const w of WORDS) {
    const pool = letterPool(w.word, w.lang, rng);
    assert.equal(pool.length, [...w.word].length + 3);
    const left = [...pool];
    for (const ch of w.word) { const i = left.indexOf(ch); assert.ok(i >= 0, `${ch} of ${w.word}`); left.splice(i, 1); }
    for (const ch of left) assert.ok(!w.word.includes(ch), `distractor ${ch} is in ${w.word}`);
  }
});

test('rounds alternate times tables and spelling', () => {
  const g = createAjHomework(seeded(2));
  assert.equal(g.round.kind, 'times');
  g.answer(g.round.q.answer); assert.equal(g.round.kind, 'spell');
  const word = g.round.word;
  for (const ch of word) g.tapLetter(g.round.pool.findIndex((p) => !p.used && p.ch === ch));
  assert.equal(g.round.kind, 'times');
});

test('a wrong letter does not advance; finishing a word scores', () => {
  const g = createAjHomework(seeded(3));
  g.answer(g.round.q.answer); const before = g.score;
  const r = g.round; const wrongIdx = r.pool.findIndex((p) => p.ch !== r.word[0]);
  assert.equal(g.tapLetter(wrongIdx), 'wrong'); assert.equal(r.typed, ''); g.update(500);
  for (const ch of r.word) g.tapLetter(r.pool.findIndex((p) => !p.used && p.ch === ch));
  assert.ok(g.score > before);
});

test('60 second game', () => {
  const g = createAjHomework(seeded(1)); g.update(60000);
  assert.equal(g.over, true); assert.equal(g.answer(1), false);
});
