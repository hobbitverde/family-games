// Chiptune sounds made with oscillators. Silent until the first tap (iPhone rule).
const MUTE_KEY = 'familyGames.muted';
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Each effect: list of [midi, beats(1 = 0.08s), wave]
const FX = {
  tap: [[84, 0.5, 'square']],
  good: [[76, 1, 'square'], [83, 1.5, 'square']],
  bad: [[52, 2, 'triangle'], [47, 3, 'triangle']],
  goal: [[72, 1, 'square'], [76, 1, 'square'], [79, 1, 'square'], [84, 3, 'square']],
  siuuu: [[67, 1, 'square'], [79, 2, 'square'], [91, 6, 'triangle']],
  cheer: [[79, 1, 'square'], [84, 1, 'square'], [79, 1, 'square'], [88, 3, 'square']],
  beep_beep: [[69, 1.5, 'square'], [null, 1], [69, 1.5, 'square']],
  cartwheel: [[72, 0.7, 'triangle'], [76, 0.7, 'triangle'], [79, 0.7, 'triangle'], [84, 1, 'triangle']],
  // dance moves: one note each, all from one scale, so any dance makes a tune
  paso_down: [[60, 3, 'triangle'], [72, 1, 'square']],
  paso_left: [[64, 3, 'triangle'], [76, 1, 'square']],
  paso_right: [[67, 3, 'triangle'], [79, 1, 'square']],
  paso_tap: [[69, 3, 'triangle'], [81, 1, 'square']],
  paso_up: [[72, 3, 'triangle'], [84, 1, 'square']],
  // squishies: a soft plop, a rising pair for each bigger one, a glow, a puff
  plop: [[55, 0.8, 'triangle'], [48, 1, 'triangle']],
  ...Object.fromEntries([0, 2, 4, 7, 9, 12, 16].map((n, i) => ['junta_' + i, [[60 + n, 1, 'triangle'], [67 + n, 1, 'triangle'], [72 + n, 2, 'square']]])),
  aprieta: [[52, 1, 'triangle'], [48, 1.5, 'triangle'], [45, 2, 'triangle']],
  brilla: [[88, 1, 'triangle'], [95, 2, 'triangle']],
  boing: [[55, 0.7, 'triangle'], [67, 0.7, 'triangle'], [60, 1.2, 'triangle']],
  record: [[72, 1, 'square'], [76, 1, 'square'], [79, 1, 'square'], [84, 1, 'square'], [88, 1, 'square'], [96, 4, 'square']],
  jingle: [[72, 1, 'square'], [76, 1, 'square'], [79, 1, 'square'], [77, 1, 'square'], [81, 1, 'square'], [84, 3, 'triangle'], [null, 1], [79, 1, 'square'], [84, 4, 'square']],
};
const STEP = 0.08;
// Noise sounds: [seconds, filter Hz start, filter Hz end, peak volume]
const NOISE = { cheer2: [1.4, 900, 1800, 0.16], ooh: [0.9, 700, 250, 0.12] };
const MIDI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = (tok) => 12 * (Number(tok[1]) + 1) + MIDI[tok[0]];

export function createSound({ AudioContextCtor, storage } = {}) {
  let ctx = null, tuneNodes = [], crowdNode = null, noiseBuf = null;
  const played = new Set();
  let muted = false;
  try { muted = storage ? storage.getItem(MUTE_KEY) === '1' : false; } catch { /* ignore */ }

  function note(midi, start, dur, wave = 'square', vol = 0.12) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(hz(midi), start);
    g.gain.setValueAtTime(vol, start); g.gain.linearRampToValueAtTime(0, start + dur);
    o.connect(g); g.connect(ctx.destination); o.start(start); o.stop(start + dur + 0.02);
    return o;
  }
  const ready = () => ctx && !muted;
  function noise(start, dur, f0, f1, vol, loop = false) {
    if (!noiseBuf) { const n = Math.floor((ctx.sampleRate || 44100) * 1); noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate || 44100); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass';
    f.frequency.setValueAtTime(f0, start); if (!loop) f.frequency.linearRampToValueAtTime(f1, start + dur);
    g.gain.setValueAtTime(loop ? vol : 0, start);
    if (!loop) { g.gain.linearRampToValueAtTime(vol, start + dur * 0.3); g.gain.linearRampToValueAtTime(0, start + dur); }
    src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(start); if (!loop) src.stop(start + dur + 0.05);
    return src;
  }

  let tune = null, wantCrowd = false;
  // The notes of the tune still to come.
  function schedule() {
    const { notes, bpm, bass, drums, t0 } = tune, now = ctx.currentTime, beat = 60 / bpm; let t = t0;
    for (const [m, beats] of notes) { if (m !== null && t >= now) tuneNodes.push(note(m, t, beats * beat * 0.9, 'square', 0.07)); t += beats * beat; }
    const beatsTotal = Math.round((t - t0) / beat), bassNotes = bass ? bass.split(' ').map(midiOf) : [];
    for (let b = 0; b < beatsTotal; b++) {
      const at = t0 + b * beat; if (at < now) continue;
      if (bassNotes.length && b % 4 === 0) tuneNodes.push(note(bassNotes[(b / 4) % bassNotes.length], at, beat * 3.6, 'triangle', 0.09));
      const d = drums && drums[b % drums.length];
      if (d === 'k') tuneNodes.push(note(36, at, 0.09, 'triangle', 0.12));
      else if (d === 'h') tuneNodes.push(noise(at, 0.04, 6000, 6000, 0.025));
    }
    return t - now;
  }
  function silenceTune() {
    for (const o of tuneNodes) { try { o.stop(0); } catch { /* already stopped */ } }
    tuneNodes = [];
  }
  const quiet = new Set(); // why the sound is stopped: 'hidden' (phone locked or sideways), 'pause'
  const api = {
    get muted() { return muted; },
    unlock() {
      if (!AudioContextCtor) return;
      try {
        if (!ctx) ctx = new AudioContextCtor();
        if (ctx.state !== 'running' && ctx.resume && !quiet.size) ctx.resume();
      } catch { ctx = null; }
    },
    play(name) {
      if (!ready()) return;
      if (NOISE[name]) { const [d, a, b, v] = NOISE[name]; noise(ctx.currentTime, d, a, b, v); return; }
      if (!FX[name]) return;
      let t = ctx.currentTime;
      for (const [m, beats, wave] of FX[name]) {
        if (m !== null) note(m, t, beats * STEP, wave);
        t += beats * STEP;
      }
    },
    // notes: [[midi|null, beats]], plays once; returns total seconds.
    // Once per session (e.g. the home jingle). Returns true if it played.
    once(name) { if (!ready() || played.has(name)) return false; played.add(name); api.play(name); return true; },
    // Soft stadium crowd, looping until switched off.
    crowd(on) {
      wantCrowd = on;
      if (!on || !ready()) { if (crowdNode) { try { crowdNode.stop(0); } catch { /* done */ } crowdNode = null; } return; }
      if (!crowdNode) crowdNode = noise(ctx.currentTime, 0, 600, 600, 0.03, true);
    },
    // notes: [[midi|null, beats]], plays once; opts.bass: one note per bar, opts.drums: per-beat k/h/. pattern.
    playTune(notes, bpm, { bass = '', drums = '' } = {}) {
      api.stopTune();
      if (!ctx) return 0;
      tune = { notes, bpm, bass, drums, t0: ctx.currentTime + 0.05 };
      return ready() ? schedule() : 0;
    },
    stopTune() { tune = null; silenceTune(); },
    // Freeze/unfreeze the audio clock while the game is paused, so music stays in step.
    // It only goes on once every reason has ended.
    suspend(why = 'hidden') { quiet.add(why); if (ctx && ctx.suspend) { try { ctx.suspend(); } catch { /* ignore */ } } },
    resume(why = 'hidden') { quiet.delete(why); if (!quiet.size && ctx && ctx.resume) { try { ctx.resume(); } catch { /* ignore */ } } },
    toggleMute() {
      muted = !muted;
      // the game goes on without sound: remember the music and the crowd, to pick them up again
      if (muted) { const crowd = wantCrowd; silenceTune(); api.crowd(false); wantCrowd = crowd; }
      else if (ready()) { if (tune) schedule(); if (wantCrowd) api.crowd(true); }
      try { storage && storage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* ignore */ }
      return muted;
    },
  };
  return api;
}
