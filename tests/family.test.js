import test from 'node:test';
import assert from 'node:assert/strict';
import { FAMILY, FAMILY_KEYS } from '../src/art/family.js';
import { SPRITES } from '../src/art/sprites.js';
import { PLAYER_SPRITES } from '../src/scenes/ui.js';
import { PAL } from '../src/art/palette.js';

const SIZES = { dad: [14, 34], dad_phone_up: [14, 34], mom: [14, 34], d: [14, 38], d_siuuu: [18, 38], aj: [14, 30], aj_smile: [14, 30], l: [12, 22], l_talk: [12, 22], l_twirl: [12, 22] };
const has = (rows, k) => rows.join('').includes(k);

test('same names and on-screen sizes as before, double detail', () => {
  for (const [n, [w, h]] of Object.entries(SIZES)) {
    const s = FAMILY[n]; assert.ok(s, n);
    assert.equal(s.w, w, n); assert.equal(s.h, h, n); assert.equal(s.detail, 2);
    for (const rows of n === 'd_siuuu' ? FAMILY_KEYS[n] : [FAMILY_KEYS[n]]) {
      assert.equal(rows.length, h * 2, `${n} rows`);
      for (const r of rows) { assert.equal(r.length, w * 2, `${n} width`); for (const c of r) assert.ok(c in PAL, `${n}: ${c}`); }
    }
  }
});

test('D: white kit, gold trim and glasses', () => {
  const d = FAMILY_KEYS.d; assert.ok(has(d, 'w') && has(d, 'g') && has(d, 'v'));
});

test('skin: Mom light brown (s), Dad and kids lighter brown (t)', () => {
  assert.ok(has(FAMILY_KEYS.mom, 's') && !has(FAMILY_KEYS.mom, 't'));
  for (const n of ['dad', 'd', 'aj', 'l']) assert.ok(has(FAMILY_KEYS[n], 't') && !has(FAMILY_KEYS[n], 's'), n);
});

test('L talking only changes her face', () => {
  const a = FAMILY_KEYS.l, b = FAMILY_KEYS.l_talk;
  const diff = a.map((r, i) => (r !== b[i] ? i : -1)).filter((i) => i >= 0);
  assert.ok(diff.length > 0 && diff.every((i) => i >= 12 && i <= 18), JSON.stringify(diff));
});

test('SIUUU back view shows no glasses', () => {
  assert.ok(has(FAMILY_KEYS.d_siuuu[0], 'v')); assert.ok(!has(FAMILY_KEYS.d_siuuu[1], 'v'));
});

test('Dad has glasses and a beard below his mouth; D is the tallest', () => {
  assert.ok(has(FAMILY_KEYS.dad, 'v'));
  assert.ok(FAMILY.d.h > FAMILY.dad.h && FAMILY.d.h > FAMILY.mom.h);
});

test('new animation frames exist with the base sprite size (same baseline)', () => {
  const base = { d_run: 'd', d_kick: 'd', aj_jump: 'aj', aj_turn: 'aj', aj_split: 'aj', aj_arabesque: 'aj', l_plie: 'l', l_arabesque: 'l' };
  for (const [n, b] of Object.entries(base)) {
    assert.ok(SPRITES[n], n);
    assert.equal(SPRITES[n].w, SPRITES[b].w, n); assert.equal(SPRITES[n].h, SPRITES[b].h, n);
    assert.equal(SPRITES[n].detail, 2, n);
  }
  assert.equal(SPRITES.d_run.frames.length, 3);
  assert.equal(SPRITES.aj_turn.frames.length, 2);
  assert.notDeepEqual(SPRITES.d_run.frames[0], SPRITES.d_run.frames[2]);
});

test('every player has run, kick and dance poses', () => {
  for (const p of ['D', 'AJ', 'L']) for (const k of ['idle', 'happy', 'run', 'kick', 'jump', 'turn', 'split', 'arabesque', 'plie']) assert.ok(SPRITES[PLAYER_SPRITES[p][k]], `${p}.${k}`);
});

test("AJ's shirt is one flat colour in every pose and outfit: no dots, belt or shading", async () => {
  const { FAMILY_KEYS, dressedSprite } = await import('../src/art/family.js'), { OUTFITS } = await import('../src/data/outfits.js'), { PAL } = await import('../src/art/palette.js');
  const { FAMILY } = await import('../src/art/family.js'); let seen = 0;
  for (const name of Object.keys(FAMILY_KEYS).filter((n) => n.startsWith('aj'))) for (const o of OUTFITS.AJ) {
    const raw = FAMILY_KEYS[name], keys = Array.isArray(raw[0]) ? raw : [raw], s = dressedSprite(name, o.swaps), px = s.frames || [s.pixels], want = o.swaps.L || PAL.L;
    keys.forEach((k, f) => k.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'L') { seen++; assert.equal(px[f][y][x], want, `${name} ${o.id} ${x},${y}`); }
      if (c === 'P' && y >= 24 && y < 41) assert.ok(x >= 23, `${name}: pink on the shirt at ${x},${y}`); // only a lifted shoe
    })));
  }
  assert.ok(seen > 1000); assert.ok(FAMILY.aj);
});

test('AJ smiles: the corners of her mouth turn up and her lashes are level with her eyes', () => {
  for (const n of ['aj', 'aj_smile', 'aj_jump', 'aj_split', 'aj_arabesque']) {
    const a = FAMILY_KEYS[n]; assert.equal(a[17][10] + a[17][17], 'mm', n); assert.equal(a[18].slice(10, 18), 'meeeeeem', n);
    assert.ok(!a[11].includes('k'), n); assert.equal(a[12][9] + a[12][18], 'kk', n);
  }
  const mom = FAMILY_KEYS.mom; assert.equal(mom[11][9] + mom[11][18], 'kk', "Mom's face stays");
});

test('dance moves: four clearly different shapes for every kid', () => {
  for (const p of ['D', 'AJ', 'L']) {
    const names = ['dUp', 'dDown', 'dLeft', 'dTap'].map((k) => PLAYER_SPRITES[p][k]);
    for (const n of names) { assert.ok(SPRITES[n], n); assert.ok(SPRITES[n].w > 14, n); assert.equal(SPRITES[n].h % 1, 0, n); }
    const cells = names.map((n) => { const s = new Set(), k = FAMILY_KEYS[n], drop = 80 - k.length; k.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && s.add(`${x},${y + drop}`))); return s; });
    cells.forEach((a, i) => cells.slice(i + 1).forEach((b, j) => { const diff = [...a].filter((x) => !b.has(x)).length + [...b].filter((x) => !a.has(x)).length; assert.ok(diff > 0.2 * a.size, `${names[i]} ${j} ${diff}/${a.size}`); }));
    assert.ok(names.every((n) => SPRITES[n].h <= SPRITES[PLAYER_SPRITES[p].idle].h));
  }
});
