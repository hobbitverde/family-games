import test from 'node:test';
import assert from 'node:assert/strict';
import { createProgress, dateKey, LEVELS } from '../src/core/progress.js';

const mem = (init = {}) => { const d = { ...init }; return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, d }; };

test('levels default to START_LEVEL and clamp to game range', () => {
  const p = createProgress(mem());
  assert.equal(p.level('mathSprint', 'D'), 3);
  assert.equal(p.level('mathSprint', 'L'), 1);
  assert.equal(p.level('penalty', 'AJ'), 1);
  p.setLevel('counting', 'L', 9); assert.equal(p.level('counting', 'L'), LEVELS.counting.max);
  p.setLevel('counting', 'L', 0); assert.equal(p.level('counting', 'L'), 1);
  p.setLevel('beam', 'AJ', 2.7); assert.equal(p.level('beam', 'AJ'), 3);
});

test('progress survives garbage and missing keys', () => {
  const s = mem({ 'familyGames.progress.v1': '{oops', 'familyGames.scores.v1': '{"penalty":[]}' });
  const p = createProgress(s);
  assert.equal(p.level('beam', 'AJ'), 1);
  assert.deepEqual(p.stickers('D'), []);
  p.setLevel('beam', 'AJ', 2);
  assert.equal(s.d['familyGames.scores.v1'], '{"penalty":[]}');
  const odd = createProgress(mem({ 'familyGames.progress.v1': '{"levels":5,"stickers":null}' }));
  assert.equal(odd.level('beam', 'AJ'), 1); assert.deepEqual(odd.stickers('L'), []);
  const throwing = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const t = createProgress(throwing); t.setLevel('beam', 'D', 2); assert.equal(t.level('beam', 'D'), 2);
});

test('progress persists across reloads', () => {
  const s = mem();
  const a = createProgress(s); a.setLevel('penalty', 'D', 3); a.setOutfit('D', 'away');
  const b = createProgress(s);
  assert.equal(b.level('penalty', 'D'), 3); assert.equal(b.outfit('D'), 'away');
});

test('record saves the level from stats', () => {
  const p = createProgress(mem());
  const r = p.record('mathSprint', 'AJ', { level: 4 });
  assert.equal(p.level('mathSprint', 'AJ'), 4);
  assert.ok(Array.isArray(r.newStickers)); assert.equal(typeof r.dailyDone, 'boolean');
});

test('dateKey uses the local date', () => {
  assert.equal(dateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});
