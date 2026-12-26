import test from 'node:test';
import assert from 'node:assert/strict';
import { createBeam } from '../src/games/beam/logic.js';
import { createAjHomework } from '../src/games/ajHomework/logic.js';
import { createSpeech } from '../src/engine/speech.js';
import { createProgress } from '../src/core/progress.js';
import { nextOutfit } from '../src/scenes/kidMenu.js';
import { LETTER } from '../src/games/ajHomework/scene.js';
import { WORDS } from '../src/data/words.js';

const seeded = (s) => () => ((s = (s * 48271) % 2147483647) / 2147483647);
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };

test('hold taught by the hint: press entering the gold zone, release at the star, scores', () => {
  for (const player of ['D', 'AJ', 'L']) for (const level of [1, 5]) for (let s = 1; s < 40; s++) {
    const g = createBeam({ rng: seeded(s * 104729 + 7), player, level });
    let i = 0;
    while (!g.over && i++ < 20) {
      const m = g.current(), win = g.window();
      g.update(m.target - win / 2);
      if (m.input === 'hold') {
        g.input('holdStart'); g.update(win / 2);
        assert.notEqual(g.input('holdEnd'), 'miss', `${player} L${level} move ${g.move}`);
        break;
      }
      g.input(m.input === 'side' ? m.dir : m.input); g.update(400);
    }
  }
});

test('a muted phone, or a missing language voice, never gives a word without a picture', () => {
  const run = (can) => {
    const g = createAjHomework({ rng: seeded(5), level: 5, speech: { available: true, can, say() {} } });
    const seen = [];
    for (let i = 0; i < 400; i++) {
      const r = g.round;
      if (r.kind === 'times') g.answer(r.q.answer);
      else { seen.push(r); for (const ch of [...r.word]) g.tapLetter(r.pool.findIndex((p) => !p.used && p.ch === ch)); }
    }
    return seen;
  };
  for (const r of run(() => false)) assert.ok(r.icon, `muted: ${r.word}`);
  for (const r of run((l) => l === 'en')) assert.ok(r.icon || r.lang === 'en', `no es voice: ${r.word}`);
});

test('speech.can: needs that language and not muted; unlock speaks once', () => {
  const spoken = []; let muted = false;
  const win = { speechSynthesis: { getVoices: () => [{ lang: 'en-US' }], speak: (u) => spoken.push(u), cancel() {}, addEventListener() {} },
    SpeechSynthesisUtterance: function (t) { this.text = t; } };
  const sp = createSpeech(win, () => muted);
  assert.equal(sp.can('en'), true); assert.equal(sp.can('es'), false);
  muted = true; assert.equal(sp.can('en'), false); muted = false;
  sp.unlock(); sp.unlock(); assert.equal(spoken.length, 1);
  sp.unlock('up'); sp.unlock('up'); assert.equal(spoken.length, 2); // once more when the finger lifts
  assert.equal(createSpeech({}).can('en'), false);
});

test('clock moved back never counts a day twice', () => {
  let day = '2026-12-23'; const p = createProgress(mem(), () => day);
  assert.equal(p.completeDaily(), true);
  day = '2026-12-22'; assert.equal(p.daily().done, true); assert.equal(p.completeDaily(), false);
  day = '2026-12-23'; assert.equal(p.completeDaily(), false);
  assert.equal(p.daily().stars, 1); assert.equal(p.daily().streak, 1);
});

test('first outfit tap shows a new outfit', () => {
  const list = [{ id: 'pink' }, { id: 'lilac' }];
  assert.equal(nextOutfit(list, null).id, 'lilac');
  assert.equal(nextOutfit(list, 'lilac').id, 'pink');
});

test('letter buttons stay above the player, even for the longest word', () => {
  const most = Math.max(...WORDS.map((w) => [...w.word].length)) + 3;
  for (let i = 0; i < most; i++) assert.ok(LETTER(i, most).y + LETTER(i, most).h <= 224, `letter ${i}`);
});
