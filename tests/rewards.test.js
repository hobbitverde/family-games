import test from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS } from '../src/data/stickers.js';
import { CHALLENGES, challengeFor } from '../src/data/challenges.js';
import { OUTFITS } from '../src/data/outfits.js';
import { createProgress } from '../src/core/progress.js';
import { dressedSprite, FAMILY } from '../src/art/family.js';
import { SPRITES } from '../src/art/sprites.js';
import { T } from '../src/data/text.js';
import { GAMES } from '../src/games/index.js';
import { textWidth } from '../src/engine/font.js';

const mem = () => { const d = {}; return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); } }; };

test('48 stickers, 4 per game, unique ids, icons exist', () => {
  assert.equal(STICKERS.length, 48);
  for (const g of GAMES) assert.equal(STICKERS.filter((s) => s.gameId === g.id).length, 4, g.id);
  assert.equal(new Set(STICKERS.map((s) => s.id)).size, 48);
  for (const s of STICKERS) assert.ok(SPRITES[s.icon], s.icon);
});

test('record awards a sticker once', () => {
  const p = createProgress(mem(), () => '2026-12-22');
  const r1 = p.record('penalty', 'D', { goals: 1, escuadras: 0, roundsWon: 0, cupWon: false });
  assert.ok(r1.newStickers.length >= 1);
  const r2 = p.record('penalty', 'D', { goals: 1, escuadras: 0, roundsWon: 0, cupWon: false });
  assert.ok(!r2.newStickers.some((id) => r1.newStickers.includes(id)));
  assert.deepEqual(p.stickers('AJ'), []);
});

test('challenges: at least 12, stable per date, text fits', () => {
  assert.ok(CHALLENGES.length >= 12);
  assert.equal(challengeFor('2026-12-22').id, challengeFor('2026-12-22').id);
  const ids = new Set(); for (let d = 1; d <= 28; d++) ids.add(challengeFor(`2027-02-${String(d).padStart(2, '0')}`).id);
  assert.ok(ids.size >= 6);
  for (const c of CHALLENGES) { assert.ok(T[c.textKey], c.textKey); assert.ok(textWidth('Reto: ' + T[c.textKey]) <= 122, c.textKey); assert.ok(GAMES.some((g) => g.id === c.gameId)); }
});

test('daily challenge completes once per day', () => {
  let day = '2026-12-22';
  const p = createProgress(mem(), () => day);
  const ch = p.daily().challenge;
  assert.equal(p.daily().done, false);
  const fake = { ...ch };
  // find stats that pass: try every game's generous stats
  const good = { goals: 99, escuadras: 9, roundsWon: 3, cupWon: true, finalMark: 10, fell: false, wobbles: 0, song: 'mariposa', finished: true, hits: 99, correct: 99, bestStreak: 99, words: 99, facts: 99, metres: 9999, oles: 99, touches: 99, trickCount: 9, longest: 99, moves: 99, best: 6, merges: 99, hearts: 99, isNew: true, bow: true, level: 1 };
  const r = p.record(fake.gameId, 'L', good);
  assert.equal(r.dailyDone, true);
  assert.equal(p.daily().done, true); assert.equal(p.daily().streak, 1); assert.equal(p.daily().stars, 1);
  assert.equal(p.record(fake.gameId, 'D', good).dailyDone, false);
  assert.equal(p.daily().stars, 1);
});

test('streak edge cases', () => {
  let day = '2026-12-22';
  const p = createProgress(mem(), () => day);
  const done = () => { const c = p.daily().challenge; p.completeDaily(); return c; };
  done(); assert.equal(p.daily().streak, 1);
  done(); assert.equal(p.daily().streak, 1);              // same day twice
  day = '2026-12-23'; assert.equal(p.daily().streak, 1);   // still alive until you miss a day
  done(); assert.equal(p.daily().streak, 2);              // yesterday -> +1
  day = '2026-12-31'; assert.equal(p.daily().streak, 0);   // skipped days
  done(); assert.equal(p.daily().streak, 1);
  day = '2027-01-01'; done(); assert.equal(p.daily().streak, 2); // across the new year
  day = '2026-12-01'; assert.ok(p.daily().streak >= 0);    // clock moved back
  done(); assert.equal(p.daily().streak, 2);              // already done on a later day: no second star
  assert.equal(p.daily().stars, 4);
});

test('outfits unlock by sticker count', () => {
  const p = createProgress(mem(), () => '2026-12-22');
  assert.deepEqual(p.unlockedOutfits('L').map((o) => o.id), ['pink', 'lilac']);
  assert.deepEqual(p.unlockedOutfits('D').map((o) => o.id), ['home']);
  for (const id of ['a', 'b', 'c', 'd']) p.award('D', id);
  assert.deepEqual(p.unlockedOutfits('D').map((o) => o.id), ['home', 'away']);
  assert.deepEqual(OUTFITS.AJ.map((o) => o.need), [0, 3, 6]);
  assert.deepEqual(OUTFITS.L.map((o) => o.id), ['pink', 'lilac', 'sky', 'gold', 'mint']);
});

test('dressedSprite keeps size and changes kit colour', () => {
  const away = dressedSprite('d', OUTFITS.D[1].swaps);
  assert.equal(away.w, FAMILY.d.w); assert.equal(away.h, FAMILY.d.h);
  assert.notDeepEqual(away.pixels, FAMILY.d.pixels);
  assert.equal(dressedSprite('d', {}).pixels, FAMILY.d.pixels);
  assert.equal(dressedSprite('d', OUTFITS.D[1].swaps), away); // cached
  const mint = dressedSprite('l', OUTFITS.L[4].swaps);
  const count = (s, hex) => s.pixels.flat().filter((c) => c === hex).length;
  assert.ok(count(mint, '#f28cb8') < count(FAMILY.l, '#f28cb8') / 2);
});

test('dribbling stickers and challenges', () => {
  const p = createProgress(mem(), () => '2026-12-26');
  const run = (o) => ({ metres: 0, oles: 0, defenders: 0, goals: 0, moves: [], level: 1, ...o });
  assert.deepEqual(p.record('dribble', 'D', run({ metres: 499 })).newStickers, []);
  assert.deepEqual(p.record('dribble', 'D', run({ metres: 500, oles: 1, defenders: 60, moves: ['tap'] })).newStickers, ['reg_ole', 'reg_500']);
  assert.deepEqual(p.record('dribble', 'D', run({ metres: 1000, defenders: 40, moves: ['tap', 'up'], level: 3 })).newStickers, ['reg_1000', 'reg_100']);
  assert.deepEqual(p.totals('D').moves, ['tap', 'up']); assert.equal(p.level('dribble', 'D'), 3);
  const ch = (id) => CHALLENGES.find((c) => c.id === id);
  assert.ok(ch('reg_300').test({ metres: 300 }) && !ch('reg_300').test({ metres: 299 }));
  assert.ok(ch('reg_oles5').test({ oles: 5 }) && !ch('reg_oles5').test({ oles: 4 }));
});

test('a save from before the dribbling game keeps everything', () => {
  const st = mem(); st.setItem('familyGames.progress.v1', JSON.stringify({ levels: { penalty: { D: 4 } }, stickers: { D: ['pen_goal', 'pen_cup'] }, totals: { D: { goals: 9 } }, outfits: {}, daily: {} }));
  const p = createProgress(st, () => '2026-12-26');
  assert.equal(p.level('dribble', 'D'), 1); assert.deepEqual(p.totals('D'), { goals: 9 });
  p.record('dribble', 'D', { metres: 10, oles: 0, defenders: 0, goals: 0, moves: [], level: 1 });
  assert.deepEqual(p.stickers('D'), ['pen_goal', 'pen_cup']); assert.equal(p.level('penalty', 'D'), 4); assert.equal(p.totals('D').goals, 9);
});

test('dominadas stickers, tricks over several games, and challenges', () => {
  const p = createProgress(mem(), () => '2026-12-26'), play = (o) => p.record('dominadas', 'D', { touches: 0, tricks: [], trickCount: 0, level: 1, ...o }).newStickers;
  assert.deepEqual(play({ touches: 9 }), []); assert.deepEqual(play({ touches: 50, tricks: ['arco'] }), ['dom_10', 'dom_50']);
  assert.deepEqual(play({ touches: 100, tricks: ['tacon'], level: 4 }), ['dom_100']); assert.deepEqual(play({ tricks: ['vuelta'], level: 4 }), ['dom_tricks']);
  assert.equal(p.level('dominadas', 'D'), 4); assert.equal(p.totals('D').touches, 159);
  const ch = (id) => CHALLENGES.find((c) => c.id === id);
  assert.ok(ch('dom_20').test({ touches: 20 }) && !ch('dom_20').test({ touches: 19 })); assert.ok(ch('dom_trucos2').test({ trickCount: 2 }) && !ch('dom_trucos2').test({ trickCount: 1 }));
});

test('squishy stickers and challenges', () => {
  const p = createProgress(mem(), () => '2026-12-26'), m = (o) => p.record('merge', 'L', { best: 0, merges: 0, ...o }).newStickers, a = (o) => p.record('apachurra', 'L', { hearts: 0, bestStreak: 0, kinds: [], ...o }).newStickers;
  assert.deepEqual(m({ best: 3 }), []); assert.deepEqual(m({ best: 6 }), ['sm_cat', 'sm_bear', 'sm_uni']); m({ stopped: true }); m({}); m({}); assert.deepEqual(m({}), ['sm_fan']);
  assert.deepEqual(a({ hearts: 9, bestStreak: 7, kinds: ['cat', 'bear', 'uni', 'frog'] }), []); assert.deepEqual(a({ hearts: 10, bestStreak: 8, kinds: ['cat', 'straw', 'bunny', 'chick'] }), ['ap_10', 'ap_streak', 'ap_all']); assert.deepEqual(a({ hearts: 81 }), ['ap_100']);
  const ch = (id) => CHALLENGES.find((c) => c.id === id).test;
  assert.ok(ch('sm_cat')({ best: 4 }) && !ch('sm_cat')({ best: 3 })); assert.ok(ch('sm_15')({ merges: 15 }) && !ch('sm_15')({ merges: 14 })); assert.ok(ch('ap_8')({ hearts: 8 }) && !ch('ap_8')({ hearts: 7 })); assert.ok(ch('ap_row5')({ bestStreak: 5 }) && !ch('ap_row5')({ bestStreak: 4 }));
});
