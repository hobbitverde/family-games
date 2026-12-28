import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games/index.js';
import { pickLine, L_LINES, DAD_LINES, MOM_LINES, D_LINES, AJ_LINES, PEOPLE, BASE, KID_SCALE, STREET, HINT_Y, KID_BUBBLE, PARENT_BUBBLE, RETO_BOX, SCORES_BTN, STICKERS_BTN, kidButton, gamesOfKid, BAND, personRect, createHome } from '../src/scenes/home.js';
import { createProgress } from '../src/core/progress.js';
import { SPRITES } from '../src/art/sprites.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { MUTE_RECT } from '../src/scenes/ui.js';
import { W, H } from '../src/engine/screen.js';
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
function openHome(before = () => {}) {
  const log = { went: [], played: [] };
  const app = { sound: { play: (n) => log.played.push(n), toggleMute() {} }, progress: createProgress(null), goTo: (...a) => log.went.push(a) }; before(app.progress);
  const s = createHome(app); s.enter(); return { s, log };
}
const rects = PEOPLE.map((p) => personRect(p));

const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const KIDS = PEOPLE.filter((p) => p.sprite), PARENTS = PEOPLE.filter((p) => !p.sprite);

test('everything you can tap is on screen, big enough and apart', () => {
  const all = [...rects, RETO_BOX, SCORES_BTN, STICKERS_BTN, MUTE_RECT];
  all.forEach((a, i) => {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H && a.w >= 20 && a.h >= 18, `${i}`);
    all.slice(i + 1).forEach((b, j) => assert.ok(apart(a, b), `${i} and ${i + 1 + j}`));
  });
});
test('the kids stand out: twice the size of their parents, each on a button inside their touch area', () => {
  const { s } = openHome(), c = fakeCtx(), scales = []; c.scale = (x) => scales.push(x); s.draw(c);
  assert.equal(KID_SCALE, 2); assert.equal(scales.filter((x) => x === 1).length, PARENTS.length);
  for (const p of KIDS) {
    const b = kidButton(p), r = personRect(p); assert.ok(b.x >= r.x && b.x + b.w <= r.x + r.w && b.y + b.h <= r.y + r.h);
  }
});
test('every button shows the pictures of that kid\'s own four games, inside the button', () => {
  const { s } = openHome();
  for (const p of KIDS) {
    const b = kidButton(p), games = gamesOfKid(p.id); assert.deepEqual(games.map((g) => g.id), GAMES.filter((g) => g.kid === p.id).map((g) => g.id)); assert.equal(games.length, 4);
    const c = fakeCtx(), at = []; c.translate = (x, y) => at.push([x, y]); s.draw(c);
    const mine = at.filter(([x, y]) => x > b.x && x < b.x + b.w && y >= b.y + BAND.y && y < b.y + b.h); assert.equal(mine.length, 4, p.id);
    mine.forEach(([x], i) => { assert.ok(x + 9 <= b.x + b.w); if (i) assert.ok(x - mine[i - 1][0] >= 8.5, p.id); });
  }
});
test('nobody has played yet: the hint stays, a hand points, and nothing else asks for attention', () => {
  const { s, log } = openHome(); assert.equal(s.fresh, true);
  for (let t = 0; t < 30000; t += 16) { s.update(16); assert.equal(s.saying, null); assert.equal(s.carX, null); }
  s.draw(fakeCtx()); s.onTap({ x: RETO_BOX.x + 10, y: RETO_BOX.y + 5 }); assert.deepEqual(log.went, []);
});
test('once anybody has played, L talks and the challenge is there', () => {
  for (const play of [(p) => p.markTutorial('beam', 'AJ'), (p) => p.award('L', 'x'), (p) => p.addTotals('D', { goals: 1 }), (p) => p.saveDesign({})]) {
    const progress = createProgress(null); assert.ok(!progress.started()); play(progress); assert.ok(progress.started());
    const s = createHome({ sound: { play() {} }, progress, goTo() {} }); s.enter(); assert.equal(s.fresh, false); assert.equal(s.saying.who, 'L');
  }
});

test('a tap on a kid, high, low or on the name, opens that kid; parents only talk', () => {
  PEOPLE.forEach((p, i) => {
    const r = rects[i]; for (const y of [r.y + 1, r.y + r.h / 2, BASE + 20]) {
      if (!p.sprite && y > STREET) continue;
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

test('speech bubbles fit under the challenge, above whoever talks', () => {
  const height = (l) => wrap(l, 22).length * 9 + 9, top = (p) => (p.sprite ? BASE : STREET) - SPRITES[p.sprite || p.id].h * (p.sprite ? KID_SCALE : 1);
  for (const p of KIDS) assert.ok(KID_BUBBLE <= top(p), p.id); for (const p of PARENTS) assert.ok(PARENT_BUBBLE <= top(p), p.id);
  for (const l of [...L_LINES, ...D_LINES, ...AJ_LINES, T.retoAsk]) assert.ok(KID_BUBBLE - height(l) > RETO_BOX.y + RETO_BOX.h, l);
  for (const l of [...DAD_LINES, ...MOM_LINES]) assert.ok(PARENT_BUBBLE - height(l) > RETO_BOX.y + RETO_BOX.h, l);
  assert.ok(HINT_Y + 10 <= Math.min(...KIDS.map(top)) && textWidth(T.tapKid) <= W - 4);
});

test("a kid standing in front of Mom's car gets the tap", () => {
  const { s, log } = openHome((p) => p.markTutorial('penalty', 'D')); let shown = 0;
  for (let t = 0; t < 12000 && !shown; t += 16) { s.update(16); if (s.carX !== null && s.carX < 25 && s.carX > 10) shown = 1; }
  assert.ok(shown); s.onTap({ x: 25, y: 128 }); for (let t = 0; t < 6000 && !log.went.length; t += 16) s.update(16);
  assert.deepEqual(log.went, [['kidMenu', { kid: 'D' }]]);
});
