import test from 'node:test';
import assert from 'node:assert/strict';
import { createCounting, BUTTONS, CARDS, GAME_MS } from '../src/games/counting/logic.js';
import { createScene, numberScale } from '../src/games/counting/scene.js';
import { makeQuestion } from '../src/core/questions.js';
import { textWidth, drawText } from '../src/engine/font.js';
import { T } from '../src/data/text.js';
import { installFakeDocument, paintCtx } from './fakeCanvas.js';

function seeded(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); }

test('answers are never over 10', () => {
  const g = createCounting(seeded(2));
  for (let i = 0; i < 60; i++) { if (g.round.kind !== 'more') assert.ok(g.round.answer <= 10); g.answer(g.round.answer); }
});

test('level rises after 3 right in a row, up to 4', () => {
  const g = createCounting(seeded(3));
  assert.equal(g.level, 1);
  for (let i = 0; i < 3; i++) g.answer(g.round.answer);
  assert.equal(g.level, 2);
  for (let i = 0; i < 3; i++) g.answer(g.round.answer);
  assert.equal(g.level, 3);
  assert.ok(g.round.b >= 1, 'level 3 adds two groups');
  for (let i = 0; i < 20; i++) g.answer(g.round.answer);
  assert.equal(g.level, 4);
});

test('a wrong answer costs no points', () => {
  const g = createCounting(seeded(4)); const r = g.round; const s = g.score;
  g.answer(r.choices.find((c) => c !== r.answer));
  assert.equal(g.score, s);
});

test('number buttons are big (24x24 or more)', () => {
  assert.equal(BUTTONS.length, 4);
  for (const b of BUTTONS) assert.ok(b.w >= 24 && b.h >= 24);
});

test('60 second game', () => {
  const g = createCounting(seeded(1)); assert.equal(GAME_MS, 60000);
  g.update(60000); assert.equal(g.over, true);
});

function openScene(level = 4) {
  installFakeDocument();
  const sound = { play() {}, suspend() {}, resume() {} };
  const s = createScene({ sound, finish() {}, goTo() {}, progress: { level: () => level, totals: () => ({}), outfit: () => null, unlockedOutfits: () => [] } }, 'counting');
  s.enter({ player: 'L' }); return s;
}
const more = (a, b) => ({ kind: 'more', text: '', a, b, answer: a > b ? 'left' : 'right', icon: 'heart', choices: ['left', 'right'] });

test('answers fit their buttons at every level', () => {
  const rng = seeded(6);
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 500; i++) {
    const q = makeQuestion('l', level, rng); if (q.kind === 'more') continue;
    const s = numberScale(q.choices); assert.equal(s, q.choices.some((c) => c > 9) ? 2 : 3);
    for (const c of q.choices) assert.ok((textWidth(String(c)) - 1) * s <= BUTTONS[0].w - 4, String(c));
  }
});

test('level 4 mixes which-has-more, counting and adding', () => {
  const rng = seeded(8), n = { more: 0, count: 0, add: 0 };
  for (let i = 0; i < 2000; i++) { const q = makeQuestion('l', 4, rng); n[q.kind === 'more' ? 'more' : q.b ? 'add' : 'count']++; }
  assert.ok(n.more > 700 && n.more < 900, JSON.stringify(n)); assert.ok(n.count > 500 && n.add > 500, JSON.stringify(n));
});

test('which has more: the first tap on the fuller card counts, also low on the card', () => {
  for (const y of [40, 120, 215]) {
    const s = openScene(); s.game.round = more(3, 8);
    const c = CARDS[1], p = { x: c.x + c.w / 2, y }; s.onDown(p); s.onTap(p); assert.equal(s.game.correct, 1);
  }
});

test('which has more: the question is written, and there are no < > buttons', () => {
  const s = openScene(); s.game.round = more(9, 8); const c = paintCtx(); s.draw(c);
  const want = paintCtx(); drawText(want, T.whereMore, 72, 19, '#6a2a9a', { align: 'center' });
  assert.ok(want.rects.length > 50); for (const r of want.rects) assert.ok(c.rects.some((q) => q.x === r.x && q.y === r.y && q.w === 1 && q.color === r.color));
  for (const [fill, card] of [['#fff6c8', CARDS[0]], ['#dff2ff', CARDS[1]]]) assert.ok(c.rects.some((q) => q.color === fill && q.x === card.x + 1 && q.y === card.y + 1 && q.w === card.w - 2));
});

test('which has more: nine pictures stay on their card', () => {
  const s = openScene(); s.game.round = more(9, 8);
  const at = [], c = paintCtx(); const spy = new Proxy(c, { get(t, k) { return k === 'translate' ? (x, y) => at.push([x, y]) : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
  s.draw(spy); const pics = at.filter(([, y]) => y >= 50 && y < 190); assert.equal(pics.length, 17);
  pics.forEach(([x, y], i) => { const card = CARDS[i < 9 ? 0 : 1]; assert.ok(x > card.x && x + 27 <= card.x + card.w && y + 24 < card.y + card.h, `${i}: ${x},${y}`); });
});

test('numbers are in the middle of their buttons', () => {
  const s = openScene(1); s.game.round = { text: '', a: 10, b: 0, answer: 10, icon: 'heart', choices: [9, 10, 11, 12] };
  const c = paintCtx(); let ox = 0; const spy = new Proxy(c, { get(t, k) { return k === 'translate' ? (x) => { ox = x; } : k === 'restore' ? () => { ox = 0; } : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
  const ink = []; const fr = c.fillRect; const rec = new Proxy(spy, { get(t, k) { return k === 'fillRect' ? (x, y, w, h) => { if (ox > 7 && y >= 0 && w === 1) ink.push(ox + x * 2, ox + x * 2 + 2); return fr(x, y, w, h); } : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
  s.draw(rec);
  for (const b of BUTTONS) { const mine = ink.filter((x) => x > b.x && x < b.x + b.w); assert.ok(mine.length); const l = Math.min(...mine) - b.x, r = b.x + b.w - Math.max(...mine); assert.ok(Math.abs(l - r) <= 2, `${b.x}: ${l} ${r}`); }
});
