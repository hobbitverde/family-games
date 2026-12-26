import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games/index.js';
import { pickLine, L_LINES, DAD_LINES, MOM_LINES, PEOPLE, BASE, FAMILY_SCALE, BUBBLE_BOTTOM, RETO_BOX, personRect, createHome } from '../src/scenes/home.js';
import { createProgress } from '../src/core/progress.js';
import { SPRITES } from '../src/art/sprites.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { T } from '../src/data/text.js';
import { GLYPHS, wrap, textWidth } from '../src/engine/font.js';

test('twelve games: four for each kid', () => {
  assert.deepEqual(GAMES.map((g) => g.id), ['penalty', 'dribble', 'dominadas', 'mathSprint', 'beam', 'dance', 'ajHomework', 'taller', 'ballet', 'merge', 'apachurra', 'counting']);
  for (const [k, n] of [['D', 4], ['AJ', 4], ['L', 4]]) assert.equal(GAMES.filter((g) => g.kid === k).length, n);
  for (const g of GAMES) { assert.ok(T[g.titleKey], g.titleKey); assert.equal(typeof g.load, 'function'); }
});

test('pickLine never repeats the previous line', () => {
  let prev = null; let r = 0; const rng = () => ((r = (r * 7 + 3) % 10) / 10);
  for (let i = 0; i < 200; i++) { const l = pickLine(L_LINES, rng, prev); assert.notEqual(l, prev); prev = l; }
});

test('L greets with the spec line and has at least 8 lines', () => {
  assert.ok(L_LINES.includes('¡Quiubo! Wanna jugar?'));
  assert.ok(L_LINES.length >= 8);
  assert.ok(DAD_LINES.includes('Ahorita… ok, ¿qué pasó?'));
});

test('the words are Mexican, not from Spain', () => {
  for (const s of [...Object.values(T), ...L_LINES, ...DAD_LINES, ...MOM_LINES]) assert.ok(!/penalti|regate|caño|chuta|lo máximo/i.test(s), s);
  assert.deepEqual([T.t_penalty, T.t_dribble, T.mv_up], ['¡Penales!', '¡Dribles!', '¡Túnel!']);
});

test('every string is drawable and fits the screen', () => {
  const all = [...Object.values(T), ...L_LINES, ...DAD_LINES, ...MOM_LINES];
  for (const s of all) {
    for (const ch of s) assert.ok(GLYPHS[ch], `"${ch}" in "${s}"`);
    const lines = wrap(s, 22);
    assert.ok(lines.length <= 3, `too long: ${s}`);
    for (const l of lines) assert.ok(textWidth(l) <= 140, `too wide: ${l}`);
  }
});

test('one-line game hints fit the 144px screen', () => {
  for (const k of ['beamHint', 'beamUp', 'beamSide', 'beamSideL', 'beamHold', 'keeperKnows', 'penHint', 'penHint2', 'penHint3', 'spellIt', 'regHint', 'regHint2', 'teach_tap', 'teach_up', 'teach_down'])
   
    assert.ok(textWidth(T[k]) <= 140, `${k} is ${textWidth(T[k])}px`);
});

// ---- the family on the street ----
installFakeDocument();
function openHome() {
  const log = { went: [], played: [] };
  const app = { sound: { play: (n) => log.played.push(n), toggleMute() {} }, progress: createProgress(null), goTo: (...a) => log.went.push(a) };
  const s = createHome(app); s.enter(); return { s, log };
}
const rects = PEOPLE.map((p) => personRect(p));

test('the family is big, on screen and apart', () => {
  assert.equal(FAMILY_SCALE, 1.5); assert.deepEqual(PEOPLE.map((p) => p.x), [6, 33, 60, 87, 114]);
  rects.forEach((r, i) => {
    assert.ok(r.x >= 0 && r.x + r.w <= 144 && r.y + r.h <= 224, PEOPLE[i].id);
    assert.ok(r.w >= 24 && r.h >= 33); if (i) assert.ok(r.x >= rects[i - 1].x + rects[i - 1].w, PEOPLE[i].id);
  });
  const { s } = openHome(), c = fakeCtx(), scales = []; c.scale = (x) => scales.push(x); s.draw(c);
  assert.equal(scales.filter((x) => x === 1.5).length, 5);
});

test('a tap on a kid, high, low or on the name, opens that kid; parents only talk', () => {
  PEOPLE.forEach((p, i) => {
    const r = rects[i]; for (const y of [r.y + 1, r.y + r.h / 2, BASE + 8]) {
      if (!p.sprite && y > BASE + 3) continue;
      const { s, log } = openHome(); s.onTap({ x: r.x + r.w / 2, y }); for (let t = 0; t < 6000; t += 16) if (!log.went.length) s.update(16);
      assert.deepEqual(log.went, p.sprite ? [['kidMenu', { kid: p.id }]] : [], `${p.id} at ${y}`);
      if (!p.sprite) assert.equal(log.played.length, 1, p.id);
    }
  });
});

test('Dad says all of his lines, not only the first', () => {
  const { s } = openHome(), real = Math.random, dad = rects[0], shot = () => { const c = fakeCtx(); s.draw(c); return JSON.stringify(c.calls); };
  const shots = DAD_LINES.map((_, i) => { Math.random = () => (i + 0.5) / DAD_LINES.length; try { s.onTap({ x: dad.x + dad.w / 2, y: dad.y + 5 }); } finally { Math.random = real; } return shot(); });
  assert.equal(DAD_LINES.length, 3); assert.equal(new Set(shots).size, 3);
});

test('speech bubbles sit between the challenge box and the heads', () => {
  const tallest = Math.min(...PEOPLE.map((p) => BASE - SPRITES[p.sprite || p.id].h * FAMILY_SCALE)) - 1;
  assert.ok(BUBBLE_BOTTOM <= tallest);
  for (const l of [...L_LINES, ...DAD_LINES, ...MOM_LINES, T.retoAsk]) assert.ok(BUBBLE_BOTTOM - (wrap(l, 22).length * 9 + 5) - 4 > RETO_BOX.y + RETO_BOX.h, l);
});

test("a kid standing in front of Mom's car gets the tap", () => {
  const { s, log } = openHome(); let shown = 0;
  for (let t = 0; t < 12000 && !shown; t += 16) { s.update(16); if (s.carX !== null && s.carX < 70 && s.carX > 55) shown = 1; }
  assert.ok(shown); s.onTap({ x: 70, y: 190 }); for (let t = 0; t < 6000 && !log.went.length; t += 16) s.update(16);
  assert.deepEqual(log.went, [['kidMenu', { kid: 'D' }]]);
});
