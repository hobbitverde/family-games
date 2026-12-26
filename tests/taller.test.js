import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { CHALLENGES } from '../src/data/challenges.js';
import { COLORS, CUTS, EXTRAS, MAX_DESIGNS, PATTERNS, PIECES, SLEEVES, START, cleanDesign, surprise, twoTone } from '../src/data/clothes.js';
import { designedSprite, FAMILY, FAMILY_KEYS } from '../src/art/family.js';
import { clothColors, wear } from '../src/art/clothes.js';
import { createProgress } from '../src/core/progress.js';
import { createStudio } from '../src/games/taller/logic.js';
import * as S from '../src/games/taller/scene.js';
import { createKidMenu, designCount, KID_DOT, PICTURE } from '../src/scenes/kidMenu.js';
import { BACK, outfitSprite } from '../src/scenes/ui.js';
import { T } from '../src/data/text.js';
import { GLYPHS, textWidth } from '../src/engine/font.js';
import { W, H } from '../src/engine/screen.js';

installFakeDocument();
const KEY = 'familyGames.progress.v1';
const mem = (init = {}) => { const m = { ...init }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function open(storage = mem()) {
  const went = [], app = { storage, sound: { play() {} }, progress: createProgress(storage, () => '2026-12-26'), scores: { best: () => null }, goTo: (...a) => went.push(a), startGame: (...a) => went.push(a) };
  const s = S.createScene(app, 'taller'); s.enter({ player: 'AJ' });
  const tap = (r) => { s.update(16); s.onTap(mid(r)); s.draw(fakeCtx()); }, wait = (ms = 500) => { for (let t = 0; t < ms; t += 16) s.update(16); };
  wait(); return { s, app, went, tap, wait };
}
const everyDesign = () => PIECES.flatMap((piece) => [0, 1, 2].flatMap((cut) => SLEEVES.map((_, sleeve) => cleanDesign({ piece, cut, sleeve, c1: cut, c2: 5, c3: 7, pattern: PATTERNS[(cut * 3 + sleeve) % 6], extras: EXTRAS.slice(cut * 2, cut * 2 + 1 + sleeve) }))));
const AJ = Object.keys(FAMILY_KEYS).filter((n) => n.startsWith('aj'));

test('every design fits every pose: same size, face, hair and shoes untouched, no old leotard left', () => {
  assert.ok(AJ.length >= 11);
  for (const d of everyDesign()) for (const n of AJ) {
    const all = Array.isArray(FAMILY_KEYS[n][0]) ? FAMILY_KEYS[n] : [FAMILY_KEYS[n]];
    for (const rows of all) {
      const out = wear(n, rows, d), ox = (rows[0].length - 28) / 2, tag = `${n} ${JSON.stringify(d)}`;
      assert.equal(out.length, rows.length); assert.ok(out.every((r) => r.length === rows[0].length), tag);
      assert.ok(!out.some((r) => r.includes('L')), tag);
      for (let y = 0; y < 22; y++) assert.equal(out[y].slice(ox + 7, ox + 21), rows[y].slice(ox + 7, ox + 21), `${tag} face`);
      const count = (g, k) => g.join('').split(k).length - 1;
      assert.ok(count(out, '1') + count(out, '2') + count(out, '3') > (n === 'aj_back' ? 10 : 90), `${tag} dressed`);
    }
  }
});

test("AJ's own leotard and the other kids are as before; a design has its colours", () => {
  assert.equal(designedSprite('l', START), FAMILY.l);
  const s = designedSprite('aj', cleanDesign({ piece: 'falda', c1: 4, c2: 0 })), px = s.pixels.flat();
  assert.ok(px.includes(COLORS[4]) && px.includes(COLORS[0]) && !px.includes('#9b4fd6')); assert.equal(s.w, FAMILY.aj.w);
  assert.equal(s, designedSprite('aj', cleanDesign({ piece: 'falda', c1: 4, c2: 0 })));
});

test('every tap changes the picture: each cut, sleeve, pattern and extra looks different', () => {
  const look = (d) => JSON.stringify(designedSprite('aj', cleanDesign({ ...START, c1: 0, c2: 5, c3: 7, ...d })).pixels);
  for (const piece of PIECES) {
    assert.equal(new Set([0, 1, 2].map((cut) => look({ piece, cut }))).size, 3, piece); assert.equal(new Set([0, 1, 2].map((sleeve) => look({ piece, sleeve }))).size, 3, piece);
    for (let cut = 0; cut < 3; cut++) {
      assert.equal(new Set(PATTERNS.map((pattern) => look({ piece, cut, pattern }))).size, 6);
      assert.equal(new Set([look({ piece, cut }), ...EXTRAS.map((e) => look({ piece, cut, extras: [e] }))]).size, 7, `${piece} ${cut}`);
    }
  }
  assert.equal(new Set(PIECES.map((piece) => look({ piece }))).size, 4);
});

test('extras never have the colour of the cloth or its pattern', () => {
  for (let i = 0; i < 1728; i++) { const d = cleanDesign({ piece: 'falda', pattern: 'puntos', c1: i % 12, c2: Math.floor(i / 12) % 12, c3: Math.floor(i / 144) }), c = clothColors(d); assert.ok(c[4] && ![c[1], c[2], c[3]].includes(c[4])); }
  for (let c1 = 0; c1 < 12; c1++) for (let c2 = 0; c2 < 12; c2++) for (const c3 of [c1, c2]) { const c = clothColors(cleanDesign({ piece: 'falda', c1, c2, c3 })); assert.ok(c[4] !== c[1] && c[4] !== c[2]); assert.ok(c[5] !== c[1] && c[5] !== c[2]); }
});

test('the rules: one-piece clothes are one colour, two-piece ones have two, and the dice always gives a real design', () => {
  const g = createStudio(); g.color(6); assert.deepEqual([g.d.c1, g.d.c2], [6, 6]);
  g.piece(1); g.part = 'c2'; g.color(0); assert.deepEqual([g.d.c1, g.d.c2], [6, 0]); g.cut(2); g.piece(1); assert.equal(g.d.cut, 2, 'same piece keeps its cut');
  g.piece(0); assert.equal(g.part, 'c1'); assert.equal(g.d.cut, 0); g.extra(0); g.extra(1); g.extra(0); assert.deepEqual(g.d.extras, ['cinto']);
  for (let i = 0; i < 300; i++) { const d = surprise(); assert.deepEqual(cleanDesign(d), d); assert.notEqual(d.c3, d.c1); if (twoTone(d)) assert.notEqual(d.c3, d.c2); }
});

test('¡Listo!: saved, worn everywhere, stickers once, and changing a saved one is not a new design', () => {
  const { s, app, tap, wait, went } = open();
  tap(S.TAB(2)); tap(S.COLOR(4)); tap(S.TAB(4)); [0, 1, 2].forEach((i) => tap(S.EXTRA(i))); const made = s.game.d;
  tap(S.DONE); assert.equal(s.view, 'show'); const [one] = app.progress.designs(); assert.deepEqual(one.d, made); assert.equal(app.progress.outfit('AJ'), one.id);
  assert.deepEqual(app.progress.stickers('AJ'), ['tal_first', 'tal_extra']); assert.equal(outfitSprite(app, 'AJ'), designedSprite('aj', made)); assert.equal(outfitSprite(app, 'AJ', 'jump'), designedSprite('aj_jump', made));
  wait(5000); s.draw(fakeCtx()); tap(S.SHOW_BTN(1)); wait(); assert.equal(s.view, 'closet'); tap(S.SLOT(0)); tap(S.ACTION(1)); wait(); assert.equal(s.view, 'edit');
  tap(S.TAB(2)); tap(S.COLOR(0)); tap(S.DONE); assert.equal(app.progress.designs().length, 1); assert.equal(app.progress.designs()[0].d.c1, 0); assert.equal(app.progress.totals('AJ').designs, 1);
  wait(); tap(S.SHOW_BTN(2)); assert.deepEqual(went.at(-1), ['home']);
  for (let i = 1; i < 10; i++) app.progress.record('taller', 'AJ', { isNew: true, piece: PIECES[i % 4], extras: 0 }); assert.equal(app.progress.stickers('AJ').length, 4);
});

test('a double tap on ¡Listo! or on Nuevo does not press the next screen', () => {
  const { s, app, tap, wait } = open(); tap(S.DONE); tap(S.DONE); assert.equal(s.view, 'show');
  wait(); tap(S.SHOW_BTN(1)); wait(); tap(S.NEW_BTN); tap(S.NEW_BTN); assert.equal(s.view, 'edit'); assert.equal(app.progress.designs().length, 1);
});

test('unfinished work comes back, also after the page was closed', () => {
  const storage = mem(), a = open(storage); a.tap(S.TAB(3)); a.tap(S.PATTERN(4)); a.tap(S.COLOR(3)); a.tap(BACK); assert.deepEqual(a.went.at(-1), ['kidMenu', { kid: 'AJ' }]);
  const b = open(storage); assert.equal(b.s.game.d.pattern, 'corazones'); assert.equal(b.s.game.d.c3, 3); b.tap(S.DONE); const c = open(storage); assert.deepEqual(c.s.game.d, cleanDesign(START), 'a finished one does not');
});

test('the closet: full keeps the design, delete asks first, and a deleted outfit is taken off', () => {
  const { s, app, tap, wait } = open(); for (let i = 0; i < MAX_DESIGNS; i++) app.progress.saveDesign({ ...START, c1: i });
  tap(S.TAB(0)); tap(S.PIECE(2)); const mine = s.game.d; tap(S.DONE); assert.equal(s.view, 'closet'); assert.equal(s.note, T.talFull); assert.equal(app.progress.designs().length, MAX_DESIGNS);
  wait(); tap(S.SLOT(3)); tap(S.ACTION(0)); const id = app.progress.outfit('AJ'); assert.equal(id, app.progress.designs()[3].id);
  tap(S.ACTION(2)); assert.ok(s.sure); tap(S.SLOT(4)); assert.ok(!s.sure); assert.equal(app.progress.designs().length, MAX_DESIGNS);
  tap(S.SLOT(3)); tap(S.ACTION(2)); tap(S.ACTION(2)); assert.equal(app.progress.designs().length, MAX_DESIGNS - 1); assert.equal(app.progress.outfit('AJ'), null); assert.equal(outfitSprite(app, 'AJ'), FAMILY.aj);
  tap(BACK); wait(); assert.deepEqual(s.game.d, mine); tap(S.DONE); assert.equal(s.view, 'show'); assert.equal(new Set(app.progress.designs().map((e) => e.id)).size, MAX_DESIGNS);
});

test("AJ's menu: counts designs, opens the studio at once, and a tap on her picture goes through the closet too", () => {
  const { app, went } = open(), m = createKidMenu(app); assert.equal(designCount(app), ''); app.progress.saveDesign(START); assert.equal(designCount(app), '1 diseño'); const id = app.progress.saveDesign(START); assert.equal(designCount(app), '2 diseños');
  assert.ok(textWidth('12 diseños') <= 63); m.enter({ kid: 'AJ' }); m.draw(fakeCtx()); m.onTap({ x: 100, y: 225 }); assert.deepEqual(went.at(-1), ['taller', 'AJ']);
  m.onTap(mid(PICTURE)); m.onTap(mid(PICTURE)); assert.equal(app.progress.outfit('AJ'), id); m.onTap(mid(PICTURE)); assert.equal(app.progress.outfit('AJ'), 'purple');
  m.onTap(mid(KID_DOT(0))); assert.equal(app.progress.outfit('AJ'), 'purple'); assert.equal(app.progress.unlockedOutfits('L').length, 2);
});

test('old and broken saves load, and keep what is good', () => {
  for (const studio of [undefined, null, 5, [], { list: 'x', draft: 3 }, { list: [null, { id: 'purple', d: {} }, { id: 't1' }], draft: { d: null } }]) {
    const p = createProgress(mem({ [KEY]: JSON.stringify({ stickers: { AJ: ['beam_9'] }, outfits: { AJ: 't9' }, studio }) })); assert.deepEqual(p.designs(), []); assert.equal(p.draft(), null); assert.deepEqual(p.stickers('AJ'), ['beam_9']); assert.equal(outfitSprite({ progress: p }, 'AJ'), FAMILY.aj);
  }
  const p = createProgress(mem({ [KEY]: JSON.stringify({ studio: { list: [{ id: 't4', d: { piece: 'capa', cut: 9, c1: -1, extras: ['mono', 'x'] } }, { id: 't4', d: {} }], draft: { id: 't7', d: {} } } }) }));
  assert.deepEqual(p.designs(), [{ id: 't4', d: { ...START, extras: ['mono'] } }]); assert.equal(p.draft().id, null); assert.equal(p.saveDesign(START), 't5');
});

test('buttons are on screen, big enough, and never overlap; words fit', () => {
  const n = (f, k) => Array.from({ length: k }, (_, i) => f(i)), base = [BACK, S.HELP, S.CLOSET_BTN, S.DICE_BTN, S.DONE, ...n(S.TAB, 5)];
  for (const set of [[...base, ...n(S.PIECE, 4)], [...base, ...n(S.CUT, 6)], [...base, ...n(S.PART, 2), ...n(S.COLOR, 12)], [...base, ...n(S.PATTERN, 6), ...n(S.COLOR, 12)], [...base, ...n(S.EXTRA, 6)], [BACK, S.NEW_BTN, ...n(S.ACTION, 3), ...n(S.SLOT, 12)], n(S.SHOW_BTN, 3)])
    set.forEach((a, i) => { assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H && a.w >= 20 && a.h >= 14, JSON.stringify(a)); set.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, JSON.stringify([a, b]))); });
  for (const k of ['talWear', 'talEdit', 'talDelete', 'talSure', 'talAgain', 'talCloset', 'home']) assert.ok(textWidth(T[k]) <= 42, k);
  for (const [k, v] of Object.entries(T)) if (/^tal|^create|^noDes/.test(k)) for (const c of v) assert.ok(GLYPHS[c], `${c} in ${k}`);
  for (const k of ['talWow', 'talFull', 'talEmpty', 'talPick']) assert.ok(textWidth(T[k]) <= 140, k);
  assert.ok(CUTS && CHALLENGES.filter((c) => c.gameId === 'taller').length === 2);
});
