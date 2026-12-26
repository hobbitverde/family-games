import test from 'node:test';
import assert from 'node:assert/strict';
import { createHome, D_LINES, AJ_LINES, PEOPLE, RETO_BOX, BUBBLE_BOTTOM, personRect, pickSpeaker } from '../src/scenes/home.js';
import { createKidMenu, PICTURE } from '../src/scenes/kidMenu.js';
import { T } from '../src/data/text.js';
import { WORDS } from '../src/data/words.js';
import { createProgress } from '../src/core/progress.js';
import { GLYPHS, wrap, textWidth } from '../src/engine/font.js';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
installFakeDocument();
const newApp = () => ({ sound: { play() {}, toggleMute() {} }, progress: createProgress(null), scores: { best: () => null }, goTo() {} });

test("D and AJ have their own phrases, and they fit a bubble", () => {
  assert.deepEqual([D_LINES, AJ_LINES], [['¡Guomperiguomguomp!'], ['¿Puedo un dulce?']]);
  for (const s of [...D_LINES, ...AJ_LINES]) {
    for (const ch of s) assert.ok(GLYPHS[ch], ch);
    const l = wrap(s, 22); assert.ok(l.every((x) => textWidth(x) + 7 <= 140)); assert.ok(BUBBLE_BOTTOM - l.length * 9 - 9 > RETO_BOX.y + RETO_BOX.h);
  }
});

test('D and AJ talk when tapped at home', () => {
  for (const id of ['D', 'AJ']) {
    const s = createHome(newApp()); s.enter(); s.update(4000); // L's greeting is over
    const r = personRect(PEOPLE.find((p) => p.id === id)); s.onTap({ x: r.x + r.w / 2, y: r.y + 10 });
    assert.equal(s.saying.who, id); assert.equal(s.saying.text, (id === 'D' ? D_LINES : AJ_LINES)[0]); s.draw(fakeCtx());
  }
});

test('when it is quiet L talks most, D and AJ now and then', () => {
  const n = { D: 0, AJ: 0, L: 0 }; for (let i = 0; i < 100; i++) n[pickSpeaker(() => i / 100)]++;
  assert.deepEqual(n, { D: 20, AJ: 20, L: 60 });
});

const tapPicture = (kid, times, gap) => {
  const s = createKidMenu(newApp()); s.enter({ kid });
  for (let i = 0; i < times; i++) { s.update(gap); s.onTap({ x: PICTURE.x + 20, y: PICTURE.y + 60 }); }
  return s;
};
test('L gets angry after four fast taps, then calms down', () => {
  assert.equal(tapPicture('L', 3, 200).cross, false);
  const s = tapPicture('L', 4, 200); assert.equal(s.cross, true); s.draw(fakeCtx());
  s.update(2600); assert.equal(s.cross, false);
  s.onTap({ x: PICTURE.x + 20, y: PICTURE.y + 60 }); assert.equal(s.cross, false);
});
test('slow taps are fine, and D and AJ never get angry', () => {
  assert.equal(tapPicture('L', 8, 900).cross, false);
  for (const k of ['D', 'AJ']) assert.equal(tapPicture(k, 10, 100).cross, false);
});

test('beam scores say Calificación, and the challenge fits its box', () => {
  assert.equal(T.mark, 'Calificación'); assert.equal(T.ch_beam8, 'Calificación 8');
  assert.ok(3 + textWidth(T.ch_beam8) <= RETO_BOX.x + RETO_BOX.w);
  assert.ok(!Object.values(T).some((s) => /\bnota\b/i.test(s)));
});
test('the Spanish kite is a papalote', () => {
  assert.deepEqual(WORDS.filter((w) => w.icon === 'i_kite').map((w) => w.word), ['kite', 'papalote']);
});
