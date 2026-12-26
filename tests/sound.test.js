import test from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../src/engine/sound.js';

function FakeCtx() {
  const ctx = this; ctx.created = 0; ctx.currentTime = 0; ctx.state = 'suspended'; ctx.destination = {};
  ctx.resume = () => { ctx.state = 'running'; return Promise.resolve(); };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  ctx.createOscillator = () => { ctx.created++; return { type: '', frequency: param(), connect() {}, start() {}, stop() {} }; };
  ctx.createGain = () => ({ gain: param(), connect() {} });
  ctx.sampleRate = 8000; ctx.sources = [];
  ctx.createBuffer = (ch, n) => ({ getChannelData: () => new Float32Array(n) });
  ctx.createBufferSource = () => { ctx.created++; const src = { buffer: null, loop: false, stopped: false, connect() {}, start() {}, stop() { src.stopped = true; } }; ctx.sources.push(src); return src; };
  ctx.createBiquadFilter = () => ({ type: '', frequency: param(), Q: param(), connect() {} });
  FakeCtx.last = ctx;
}
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };

test('unlock: nothing plays before the first tap, and nothing throws', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() });
  s.play('tap'); assert.equal(FakeCtx.last, undefined);
  s.unlock(); s.play('tap'); assert.ok(FakeCtx.last.created > 0);
});

test('muted plays nothing', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() });
  s.unlock(); const before = FakeCtx.last.created; s.toggleMute(); s.play('goal');
  assert.equal(FakeCtx.last.created, before); assert.equal(s.muted, true);
});

test('mute survives reload', () => {
  const st = mem(); createSound({ AudioContextCtor: FakeCtx, storage: st }).toggleMute();
  assert.equal(createSound({ AudioContextCtor: FakeCtx, storage: st }).muted, true);
});

test('no audio support: everything is a no-op', () => {
  const s = createSound({ AudioContextCtor: undefined, storage: null });
  s.unlock(); s.play('siuuu'); s.playTune([[60, 1]], 90); s.stopTune(); s.toggleMute();
});

test('every named effect plays', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.unlock();
  for (const n of ['tap', 'good', 'bad', 'goal', 'siuuu', 'cheer', 'beep_beep', 'cartwheel', 'record']) {
    const b = FakeCtx.last.created; s.play(n); assert.ok(FakeCtx.last.created > b, n);
  }
});

test('stopTune stops notes already scheduled', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.unlock();
  const stopped = []; const orig = FakeCtx.last.createOscillator;
  FakeCtx.last.createOscillator = () => { const o = orig(); o.stop = (t) => stopped.push(t); return o; };
  s.playTune([[60, 1], [62, 1], [64, 1]], 90); const n = stopped.length;
  s.stopTune(); assert.ok(stopped.length >= n + 3);
});

test('suspend and resume freeze the music clock while paused', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.unlock();
  let suspended = 0; FakeCtx.last.suspend = () => { suspended++; FakeCtx.last.state = 'suspended'; return Promise.resolve(); };
  s.suspend(); assert.equal(suspended, 1); assert.equal(FakeCtx.last.state, 'suspended');
  s.resume(); assert.equal(FakeCtx.last.state, 'running');
});

test('unlock resumes an interrupted context (iPhone after a call)', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.unlock();
  FakeCtx.last.state = 'interrupted'; s.unlock(); assert.equal(FakeCtx.last.state, 'running');
});

test('suspend/resume before unlock do nothing', () => {
  FakeCtx.last = undefined;
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.suspend(); s.resume();
  assert.equal(FakeCtx.last, undefined);
});

test('crowd starts and stops, silent when muted', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() });
  s.unlock(); s.crowd(true);
  const c = FakeCtx.last; assert.equal(c.sources.length, 1); assert.equal(c.sources[0].loop, true);
  s.crowd(true); assert.equal(c.sources.length, 1, 'only one crowd at a time');
  s.crowd(false); assert.equal(c.sources[0].stopped, true);
  s.crowd(true); s.toggleMute(); assert.equal(c.sources[1].stopped, true);
  const n = c.sources.length; s.crowd(true); assert.equal(c.sources.length, n);
});

test('cheer2 and ooh are noise swells', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() });
  s.unlock(); s.play('cheer2'); s.play('ooh'); assert.equal(FakeCtx.last.sources.length, 2);
});

test('tune with bass and drums schedules more nodes than melody alone', () => {
  const tune = [[72, 1], [74, 1], [76, 2], [72, 4]];
  const a = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); a.unlock(); a.playTune(tune, 90); const plain = FakeCtx.last.created;
  const b = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); b.unlock(); b.playTune(tune, 90, { bass: 'C3 G2', drums: 'k.h.' }); const full = FakeCtx.last.created;
  assert.ok(full > plain + 4, `${full} vs ${plain}`);
  const c = FakeCtx.last; b.stopTune(); assert.ok(c.sources.every((x) => x.stopped));
});

test('jingle once per session', () => {
  const s = createSound({ AudioContextCtor: FakeCtx, storage: mem() }); s.unlock();
  assert.equal(s.once('jingle'), true); const n = FakeCtx.last.created;
  assert.equal(s.once('jingle'), false); assert.equal(FakeCtx.last.created, n);
});
