import test from 'node:test';
import assert from 'node:assert/strict';
import { adapt, levelMult, REVEAL_MS } from '../src/core/adapt.js';
import { createMathSprint } from '../src/games/mathSprint/logic.js';
import { createAjHomework, timesSet, LETTER_WAIT_MS } from '../src/games/ajHomework/logic.js';
import { createCounting } from '../src/games/counting/logic.js';
import { WORDS, tierOf } from '../src/data/words.js';
import { createSpeech } from '../src/engine/speech.js';
import { SPRITES } from '../src/art/sprites.js';
import { GLYPHS } from '../src/engine/font.js';

function seeded(seed) { let s = seed; return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); }

test('adapt moves up after 3 right and down after 2 wrong, clamped', () => {
  let s = { level: 1, up: 0, down: 0 };
  s = adapt(s, true, 3); s = adapt(s, true, 3); assert.equal(s.level, 1);
  s = adapt(s, true, 3); assert.equal(s.level, 2);
  s = adapt(s, false, 3); s = adapt(s, true, 3); s = adapt(s, false, 3); assert.equal(s.level, 2, 'wrongs must be in a row');
  s = adapt(s, false, 3); assert.equal(s.level, 1);
  s = adapt(s, false, 3); s = adapt(s, false, 3); assert.equal(s.level, 1, 'never below 1');
  s = { level: 3, up: 0, down: 0 }; for (let i = 0; i < 9; i++) s = adapt(s, true, 3); assert.equal(s.level, 3, 'never above max');
});

test('levelMult', () => {
  assert.equal(levelMult(1), 1); assert.equal(levelMult(3), 1.5); assert.equal(levelMult(5), 2);
});

test('mathSprint starts at the given level and scores more there', () => {
  const g = createMathSprint({ rng: seeded(1), level: 3 });
  assert.equal(g.level, 3);
  g.answer(g.question.answer); assert.equal(g.score, 15);
  assert.equal(g.stats().level, 3);
});

test('times tables follow the level', () => {
  assert.deepEqual(timesSet(1), [2, 5, 10]);
  assert.deepEqual(timesSet(2), [2, 3, 4, 5, 10]);
  assert.deepEqual(timesSet(3), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(Math.max(...timesSet(4)), 12);
  const g = createAjHomework({ rng: seeded(5), level: 1 });
  const [a, b] = g.round.q.text.split(' × ').map(Number);
  assert.ok([2, 5, 10].includes(a) || [2, 5, 10].includes(b));
});

test('missed fact comes back within 3', () => {
  for (let seed = 1; seed < 30; seed++) {
    const g = createAjHomework({ rng: seeded(seed), level: 3 });
    const missed = g.round.q.text;
    g.answer(g.round.q.answer + 1); g.update(REVEAL_MS); // wrong, then the next one
    let back = false;
    for (let n = 0; n < 3; n++) {
      if (g.round.kind === 'spell') { for (const ch of g.round.word) g.tapLetter(g.round.pool.findIndex((p) => !p.used && p.ch === ch)); }
      if (g.round.q.text === missed) { back = true; break; }
      g.answer(g.round.q.answer);
    }
    if (g.round.kind === 'times' && g.round.q.text === missed) back = true;
    assert.ok(back, `seed ${seed}: ${missed} did not come back`);
  }
});

test('120+ words, 60+ per language, tiers match length, icons exist', () => {
  const en = WORDS.filter((w) => w.lang === 'en'), es = WORDS.filter((w) => w.lang === 'es');
  assert.ok(WORDS.length >= 120); assert.ok(en.length >= 60 && es.length >= 60);
  assert.equal(new Set(WORDS.map((w) => w.lang + w.word)).size, WORDS.length);
  for (const w of WORDS) {
    assert.equal(w.tier, tierOf(w.word), w.word);
    if (w.icon) assert.ok(SPRITES[w.icon], w.icon);
    for (const ch of w.word) assert.ok(GLYPHS[ch], `${ch} in ${w.word}`);
  }
  assert.ok(WORDS.filter((w) => w.icon).length >= 70);
  for (const t of [1, 2, 3]) assert.ok(WORDS.filter((w) => w.tier === t && w.icon).length >= 8, `tier ${t}`);
});

test('spelling without a voice uses picture words only', () => {
  const g = createAjHomework({ rng: seeded(8), level: 5, speech: { available: false, say() { throw new Error('no'); } } });
  for (let i = 0; i < 40; i++) {
    if (g.round.kind === 'times') g.answer(g.round.q.answer);
    else { assert.ok(g.round.icon, g.round.word); for (const ch of g.round.word) g.tapLetter(g.round.pool.findIndex((p) => !p.used && p.ch === ch)); }
  }
  const v = createAjHomework({ rng: seeded(8), level: 5, speech: { available: true, say() {} } });
  let noIcon = false;
  for (let i = 0; i < 200 && !noIcon; i++) {
    if (v.round.kind === 'times') v.answer(v.round.q.answer);
    else { if (!v.round.icon) noIcon = true; for (const ch of v.round.word) v.tapLetter(v.round.pool.findIndex((p) => !p.used && p.ch === ch)); }
  }
  assert.ok(noIcon, 'with a voice, spoken-only words appear');
});

test('speech: unavailable without the API, silent when muted', () => {
  assert.equal(createSpeech({}).available, false);
  const said = [];
  const win = { speechSynthesis: { getVoices: () => [{ lang: 'en-US' }, { lang: 'es-MX' }], speak: (u) => said.push(u), cancel() {}, addEventListener() {} },
    SpeechSynthesisUtterance: function (t) { this.text = t; } };
  let muted = false;
  const sp = createSpeech(win, () => muted);
  assert.equal(sp.available, true);
  sp.say('gato', 'es'); assert.equal(said.length, 1); assert.equal(said[0].voice.lang, 'es-MX');
  muted = true; sp.say('cat', 'en'); assert.equal(said.length, 1);
  const none = createSpeech({ ...win, speechSynthesis: { ...win.speechSynthesis, getVoices: () => [] } });
  assert.equal(none.available, false);
});

test('Spanish words use a Mexican voice when the phone has one, else any Spanish voice', () => {
  const voiceFor = (langs) => {
    const said = [];
    createSpeech({ speechSynthesis: { getVoices: () => langs.map((lang) => ({ lang })), speak: (u) => said.push(u), cancel() {}, addEventListener() {} },
      SpeechSynthesisUtterance: function (t) { this.text = t; } }).say('gato', 'es');
    return said[0].voice.lang;
  };
  assert.equal(voiceFor(['en-US', 'es-ES', 'es-MX']), 'es-MX');
  assert.equal(voiceFor(['es-ES', 'es_MX']), 'es_MX'); // Android writes it with an underscore
  assert.equal(voiceFor(['en-US', 'es-ES']), 'es-ES');
});

test('counting level 4: "which has more" never ties', () => {
  const g = createCounting({ rng: seeded(3), level: 4 });
  for (let i = 0; i < 40; i++) {
    const r = g.round;
    if (r.kind !== 'more') { g.answer(r.answer); continue; }
    assert.notEqual(r.a, r.b);
    assert.equal(r.answer, r.a > r.b ? 'left' : 'right');
    assert.deepEqual(r.choices, ['left', 'right']);
    g.answer(r.answer);
  }
});

// ---- a wrong answer shows the right one, then moves on ----
const ASKED = {
  counting: { make: (o) => createCounting(o), q: (g) => g.round },
  mathSprint: { make: (o) => createMathSprint(o), q: (g) => g.question },
  ajHomework: { make: (o) => createAjHomework(o), q: (g) => (g.round.kind === 'times' ? g.round.q : g.round) },
};
const wrongOf = (q) => q.choices.find((c) => c !== q.answer);

test('a wrong answer shows the right one, then a new question comes', () => {
  assert.equal(REVEAL_MS, 1500);
  for (const [id, { make, q }] of Object.entries(ASKED)) {
    const g = make({ rng: seeded(4) }); g.answer(q(g).answer);
    while (!q(g).choices) for (const ch of g.round.word) g.tapLetter(g.round.pool.findIndex((p) => !p.used && p.ch === ch));
    const same = q(g), before = g.score, wrong = wrongOf(same);
    assert.equal(g.answer(wrong), true); assert.equal(g.reveal, 1500, id); assert.equal(g.wrong, wrong); assert.equal(g.score, before);
    assert.equal(g.answer(same.answer), false, id); assert.equal(g.score, before);
    g.update(1499); assert.equal(q(g), same, id);
    g.update(1); assert.notEqual(q(g), same, id); assert.equal(g.reveal, 0); assert.equal(g.wrong, null);
  }
});

test('time can run out while the answer is showing', () => {
  for (const [id, { make, q }] of Object.entries(ASKED)) {
    const g = make({ rng: seeded(4) }), same = q(g); g.timeLeft = 1000; g.answer(wrongOf(same));
    g.update(1000); assert.equal(g.over, true, id); g.update(1000); assert.equal(q(g), same, id);
  }
});

test('in practice a wrong tap changes nothing', () => {
  for (const [id, { make, q }] of Object.entries(ASKED)) {
    const g = make({ rng: seeded(4), hold: true }), same = q(g); g.answer(wrongOf(same));
    assert.equal(g.reveal, 0, id); assert.equal(q(g), same); assert.equal(g.answer(same.answer), true, id);
  }
});

test('a wrong letter blocks taps for half a second and keeps the word', () => {
  assert.equal(LETTER_WAIT_MS, 500);
  for (const hold of [false, true]) {
    const g = createAjHomework({ rng: seeded(4), hold });
    g.round = { kind: 'spell', word: 'sol', lang: 'es', icon: 'i_sun', typed: '', pool: [...'lsox'].map((ch) => ({ ch, used: false })) };
    assert.equal(g.tapLetter(0), 'wrong'); assert.equal(g.tapLetter(1), hold ? 'letter' : null);
    if (hold) continue;
    g.update(499); assert.equal(g.tapLetter(1), null); g.update(1); assert.equal(g.tapLetter(1), 'letter'); assert.equal(g.round.word, 'sol');
  }
});

test('random tapping earns clearly less than careful play', () => {
  const rng = seeded(11);
  const play = (id, random) => {
    const { make, q } = ASKED[id], g = make({ rng }); let i = 0, n = 0;
    while (!g.over) {
      const r = q(g);
      if (r.choices) { g.update(random ? 300 : 4000); g.answer(random ? r.choices[i++ % r.choices.length] : ++n % 10 ? r.answer : wrongOf(r)); }
      else if (random) { g.update(300); const live = r.pool.map((p, k) => k).filter((k) => !r.pool[k].used); g.tapLetter(live[i++ % live.length]); }
      else { g.update(1000); g.tapLetter(r.pool.findIndex((p) => !p.used && p.ch === [...r.word][[...r.typed].length])); }
    }
    return g.score;
  };
  const avg = (id, random) => { let s = 0; for (let k = 0; k < 200; k++) s += play(id, random); return s / 200; };
  for (const id of Object.keys(ASKED)) { const a = avg(id, true), b = avg(id, false); assert.ok(a < 0.75 * b, `${id}: random ${a}, careful ${b}`); }
});
