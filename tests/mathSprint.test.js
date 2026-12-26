import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQuestion } from '../src/core/questions.js';
import { createMathSprint, GAME_MS } from '../src/games/mathSprint/logic.js';
import { GLYPHS } from '../src/engine/font.js';
import { runnerX, createScene } from '../src/games/mathSprint/scene.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';

function seeded(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); }

for (const kind of ['d', 'aj', 'l']) {
  test(`questions (${kind}): answer among 4 distinct whole-number choices`, () => {
    const rng = seeded(7);
    for (let level = 1; level <= (kind === 'l' ? 3 : 8); level++) for (let i = 0; i < 200; i++) {
      const q = makeQuestion(kind, level, rng);
      assert.equal(q.choices.length, 4);
      assert.ok(q.choices.includes(q.answer), JSON.stringify(q));
      assert.equal(new Set(q.choices).size, 4, JSON.stringify(q));
      for (const c of q.choices) assert.ok(Number.isInteger(c));
      for (const ch of q.text) assert.ok(GLYPHS[ch], `glyph ${ch} in ${q.text}`);
    }
  });
}

test('D questions: negatives from level 3, percentages from level 5, exact division', () => {
  const rng = seeded(3); let neg = false, pct = false, negEarly = false, pctEarly = false;
  for (let level = 1; level <= 8; level++) for (let i = 0; i < 300; i++) {
    const q = makeQuestion('d', level, rng);
    if (q.answer < 0 || q.text.includes('-(') || /(^|\s)-\d/.test(q.text)) { if (level < 3) negEarly = true; else neg = true; }
    if (q.text.includes('%')) { if (level < 5) pctEarly = true; else pct = true; }
    if (q.text.includes('÷')) { const [a, b] = q.text.split(' ÷ ').map(Number); assert.equal(a % b, 0, q.text); }
  }
  assert.ok(neg && pct && !negEarly && !pctEarly);
});

test('L questions: picture sums up to 10, no text needed', () => {
  const rng = seeded(5);
  for (let level = 1; level <= 3; level++) for (let i = 0; i < 200; i++) {
    const q = makeQuestion('l', level, rng);
    assert.ok(q.answer <= 10 && q.answer >= 1); assert.equal(q.a + q.b, q.answer); assert.ok(q.icon);
  }
});

test('AJ questions are times tables 2-10', () => {
  const rng = seeded(9);
  for (let i = 0; i < 200; i++) {
    const q = makeQuestion('aj', 1, rng); const [a, b] = q.text.split(' × ').map(Number);
    assert.ok(a >= 2 && a <= 10 && b >= 2 && b <= 10); assert.equal(q.answer, a * b);
  }
});

test('math sprint: 60s timer, level up after 3 right, streak bonus from 3', () => {
  const g = createMathSprint(seeded(1));
  assert.equal(GAME_MS, 60000);
  for (let i = 0; i < 3; i++) g.answer(g.question.answer);
  assert.equal(g.level, 2);
  // scores: 10, 10, 15 (streak>=3 => +50%), then level 2 (x1.25): 19
  assert.equal(g.score, 35);
  g.answer(g.question.answer); assert.equal(g.score, 54);
  const wrong = g.question.choices.find((c) => c !== g.question.answer);
  g.answer(wrong); assert.equal(g.streak, 0); assert.equal(g.score, 54);
  g.update(1500); g.update(60000); assert.equal(g.over, true); assert.equal(g.timeLeft, 0);
  assert.equal(g.answer(g.question.answer), false);
});

test('D is always whole on the track', () => {
  assert.equal(runnerX(0), 4);
  for (let n = 0; n <= 60; n++) assert.ok(runnerX(n) >= 4 && runnerX(n) + 14 * 0.6 <= 140, `after ${n}`);
});

test('the runner is drawn at that place from the first frame', () => {
  installFakeDocument();
  const s = createScene({ sound: { play() {}, suspend() {}, resume() {} }, progress: { level: () => 1, outfit: () => null, unlockedOutfits: () => [] } }, 'mathSprint');
  s.enter({ player: 'D' }); const c = fakeCtx(), at = []; c.translate = (x, y) => at.push([x, y]); s.draw(c);
  assert.ok(at.some(([x, y]) => x === 4 && y > 30 && y < 62), JSON.stringify(at));
});
