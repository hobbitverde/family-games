// L's ballet: tap the glowing spot in time with the music. Forgiving; you can't lose.
export const HIT_WINDOW = 300;
export const SPOTS = [
  { x: 10, y: 92, w: 30, h: 30 },
  { x: 57, y: 62, w: 30, h: 30 },
  { x: 104, y: 92, w: 30, h: 30 },
];

import { SONGS } from '../../data/songs.js';

const MIDI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parse(str) {
  const out = [];
  for (const tok of str.split(' ')) {
    if (tok === '-') out[out.length - 1][1]++;
    else out.push([12 * (Number(tok[1]) + 1) + MIDI[tok[0]], 1]);
  }
  return out;
}
export const songTune = (song) => parse(song.melody);
// Kept for the first song's defaults.
export const TUNE = songTune(SONGS[0]);
export const BPM = SONGS[0].bpm;
const spotOf = (midi) => (midi < 74 ? 0 : midi < 79 ? 1 : 2);

// A cue every 2 beats while the melody plays; on Corazones a quick second tap every 8 beats.
function makeCues(tune, bpm, double) {
  const beatMs = 60000 / bpm, total = tune.reduce((s, [, b]) => s + b, 0), at = [];
  let beat = 0; for (const [midi, len] of tune) { for (let i = 0; i < len; i++) at[beat + i] = midi; beat += len; }
  const cues = [];
  for (let b = 4; b <= total - 6; b += 2) {
    const spot = spotOf(at[b]);
    cues.push({ t: b * beatMs, spot, hit: false });
    if (double && b % 8 === 0) cues.push({ t: (b + 1) * beatMs, spot: (spot + 1) % 3, hit: false });
  }
  return cues;
}

export function createBallet(song = SONGS[0]) {
  const tune = songTune(song), beatMs = 60000 / song.bpm;
  const totalBeats = tune.reduce((s, [, b]) => s + b, 0);
  const g = {
    t: 0, score: 0, streak: 0, hits: 0, over: false, cues: makeCues(tune, song.bpm, song.double), song, duration: totalBeats * beatMs, lastHit: null,
    tap(x, y, at = g.t) {
      if (g.over) return null;
      const i = SPOTS.findIndex((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h);
      const cue = g.cues.find((c) => !c.hit && Math.abs(c.t - at) <= HIT_WINDOW);
      if (i < 0 || !cue || cue.spot !== i) { g.streak = 0; return null; }
      cue.hit = true; g.streak++; g.hits++;
      g.score += 10 + (g.streak >= 3 ? 5 : 0);
      g.lastHit = at;
      return 'hit';
    },
    stats: () => ({ song: song.id, finished: g.over, hits: g.hits }),
    update(dt) {
      if (g.over) return;
      g.t += dt;
      if (g.t >= g.duration) g.over = true;
    },
    // The cue currently glowing (from 600ms before its beat until it's missed).
    active() { return g.cues.find((c) => !c.hit && g.t >= c.t - 600 && g.t <= c.t + HIT_WINDOW); },
  };
  return g;
}
