import test from 'node:test';
import assert from 'node:assert/strict';
import { createBallet, SPOTS, HIT_WINDOW, songTune } from '../src/games/ballet/logic.js';
import { SONGS } from '../src/data/songs.js';
import { SPRITES } from '../src/art/sprites.js';
import { W, H } from '../src/engine/screen.js';

const center = (i) => ({ x: SPOTS[i].x + SPOTS[i].w / 2, y: SPOTS[i].y + SPOTS[i].h / 2 });

test('every song lasts about a minute', () => {
  for (const song of SONGS) {
    const beats = songTune(song).reduce((s, [, b]) => s + b, 0);
    const sec = (beats * 60) / song.bpm;
    assert.ok(sec >= 50 && sec <= 70, `${song.id} ${sec}s`);
  }
});

test('three songs with distinct cue patterns', () => {
  assert.deepEqual(SONGS.map((s) => [s.id, s.bpm]), [['estrellas', 80], ['mariposa', 92], ['corazones', 104]]);
  const pats = SONGS.map((s) => createBallet(s).cues.slice(0, 16).map((c) => c.spot).join(''));
  assert.equal(new Set(pats).size, 3);
  for (const s of SONGS) assert.ok(SPRITES[s.icon], s.icon);
});

test('corazones has double cues', () => {
  const cues = createBallet(SONGS[2]).cues, beat = 60000 / 104;
  assert.ok(cues.some((c, i) => i > 0 && Math.abs(c.t - cues[i - 1].t - beat) < 1));
  const est = createBallet(SONGS[0]).cues, b0 = 60000 / 80;
  assert.ok(est.every((c, i) => i === 0 || c.t - est[i - 1].t >= 2 * b0 - 1));
});

test('every cue lies within the song', () => {
  for (const s of SONGS) { const g = createBallet(s); assert.ok(g.cues.length >= 20); for (const c of g.cues) assert.ok(c.t > 0 && c.t < g.duration - 1000 && c.spot >= 0 && c.spot <= 2); }
});

test('ballet stats name the song', () => {
  const g = createBallet(SONGS[1]); g.update(g.duration + 1);
  assert.deepEqual(g.stats(), { song: 'mariposa', finished: true, hits: 0 });
});

test('spots are big enough for small fingers and on screen', () => {
  assert.equal(SPOTS.length, 3);
  for (const s of SPOTS) { assert.ok(s.w >= 24 && s.h >= 24); assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= W && s.y + s.h <= H); }
});

test('tapping the glowing spot on the beat scores', () => {
  const g = createBallet(); const c = g.cues[0];
  g.update(c.t + 100);
  assert.equal(g.tap(center(c.spot).x, center(c.spot).y), 'hit'); assert.equal(g.score, 10);
  assert.equal(g.tap(center(c.spot).x, center(c.spot).y), null, 'same cue cannot score twice');
});

test('wrong spot or late tap scores nothing and never takes points away', () => {
  const g = createBallet(); const [c0, c1] = g.cues;
  g.update(c0.t); g.tap(center(c0.spot).x, center(c0.spot).y);
  const wrong = (c1.spot + 1) % 3;
  g.update(c1.t - c0.t); assert.equal(g.tap(center(wrong).x, center(wrong).y), null);
  g.update(HIT_WINDOW + 50); assert.equal(g.tap(center(c1.spot).x, center(c1.spot).y), null);
  assert.equal(g.score, 10); assert.equal(g.streak, 0);
});

test('streak bonus from the third hit in a row', () => {
  const g = createBallet(); let t = 0;
  for (const c of g.cues.slice(0, 3)) { g.update(c.t - t); t = c.t; g.tap(center(c.spot).x, center(c.spot).y); }
  assert.equal(g.score, 35);
});

test('game ends when the tune ends', () => {
  const g = createBallet(); g.update(g.duration - 1); assert.equal(g.over, false);
  g.update(2); assert.equal(g.over, true);
});
