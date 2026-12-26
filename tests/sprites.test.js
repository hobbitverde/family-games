import test from 'node:test';
import assert from 'node:assert/strict';
import { PAL } from '../src/art/palette.js';
import { SPRITES } from '../src/art/sprites.js';
import { FAMILY_KEYS } from '../src/art/family.js';

const NEEDED = ['mom','dad','dad_phone_up','d','d_siuuu','aj','aj_smile','l','l_talk','car','ball','keeper','heart','star','flag_es','flag_en'];

test('palette has at most 24 colours plus transparent', () => {
  assert.equal(PAL['.'], null);
  assert.ok(Object.keys(PAL).length <= 25);
  for (const k of ['s','t','h','b','w','g','k']) assert.ok(PAL[k], `palette key ${k}`);
});

test('all sprites exist and are well-formed', () => {
  for (const name of NEEDED) assert.ok(SPRITES[name], `missing ${name}`);
  for (const [name, s] of Object.entries(SPRITES)) {
    if (s.detail) {
      for (const g of s.frames || [s.pixels]) {
        assert.equal(g.length, s.h * s.detail, `${name} detail height`);
        for (const r of g) assert.equal(r.length, s.w * s.detail, `${name} detail width`);
      }
      continue;
    }
    const frames = s.frames || [s.rows];
    for (const rows of frames) {
      assert.equal(rows.length, s.h, `${name} height`);
      for (const r of rows) {
        assert.equal(r.length, s.w, `${name} row width: "${r}"`);
        for (const c of r) assert.ok(c in PAL, `${name} uses unknown colour ${c}`);
      }
    }
  }
});

test('heights: D tallest of the family, AJ taller than L', () => {
  const S = SPRITES;
  assert.ok(S.d.h > S.dad.h && S.d.h > S.mom.h);
  assert.ok(S.aj.h > S.l.h);
});

test('D wears white kit with gold trim', () => {
  const all = FAMILY_KEYS.d.join('');
  assert.ok(all.includes('w') && all.includes('g'));
});

test('skin tones: Mom light brown, Dad and kids lighter brown', () => {
  const uses = (n, k) => FAMILY_KEYS[n].join('').includes(k);
  assert.ok(uses('mom', 's') && !uses('mom', 't'));
  for (const n of ['dad', 'd', 'aj', 'l']) assert.ok(uses(n, 't') && !uses(n, 's'), n);
});

test('the sideways screen has a pixel picture of a phone turning upright', () => {
  assert.ok(SPRITES.phone_rotate && SPRITES.phone_rotate.h > SPRITES.phone_rotate.w);
});
