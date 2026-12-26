import test from 'node:test';
import assert from 'node:assert/strict';
import { createScores, PLAYERS } from '../src/core/scores.js';

const memStore = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };

test('players are D, AJ, L', () => assert.deepEqual(PLAYERS, ['D', 'AJ', 'L']));

test('keeps best 5, sorted high to low', () => {
  const s = createScores(memStore());
  for (const [p, v] of [['D', 3], ['AJ', 9], ['L', 1], ['D', 7], ['AJ', 5], ['L', 8]]) s.add('penalty', p, v);
  assert.deepEqual(s.top('penalty').map((e) => e.score), [9, 8, 7, 5, 3]);
});

test('ties keep the earlier entry first', () => {
  const s = createScores(memStore());
  s.add('beam', 'D', 5); s.add('beam', 'AJ', 5);
  assert.deepEqual(s.top('beam').map((e) => e.player), ['D', 'AJ']);
});

test('isRecord only when beating the previous best', () => {
  const s = createScores(memStore());
  assert.equal(s.add('ballet', 'L', 10).isRecord, true);
  assert.equal(s.add('ballet', 'AJ', 10).isRecord, false);
  assert.equal(s.add('ballet', 'D', 4).isRecord, false);
  const r = s.add('ballet', 'AJ', 11); assert.equal(r.isRecord, true); assert.equal(r.rank, 1);
  assert.equal(s.add('ballet', 'D', 0).rank, 5);
  assert.equal(s.add('ballet', 'L', 0).rank, null);
});

test('zero score on an empty board is not a record', () => {
  assert.equal(createScores(memStore()).add('counting', 'L', 0).isRecord, false);
});

test('best of an unplayed game is null', () => assert.equal(createScores(memStore()).best('penalty'), null));

test('scores survive a reload', () => {
  const st = memStore(); createScores(st).add('mathSprint', 'D', 42);
  assert.deepEqual(createScores(st).best('mathSprint'), { player: 'D', score: 42 });
});

test('storage throws: still works in memory', () => {
  const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  const s = createScores(bad); s.add('penalty', 'D', 3);
  assert.equal(s.best('penalty').score, 3);
  const s2 = createScores(null); s2.add('penalty', 'L', 1); assert.equal(s2.top('penalty').length, 1);
});

test('corrupt saved data starts empty', () => {
  const st = memStore(); st.setItem('familyGames.scores.v1', '{oops');
  assert.equal(createScores(st).best('penalty'), null);
});
