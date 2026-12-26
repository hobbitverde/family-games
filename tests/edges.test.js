import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument } from './fakeCanvas.js';
import { edgeCss } from '../src/engine/screen.js';
import { GAMES } from '../src/games/index.js';
import { SONGS } from '../src/data/songs.js';
import { createProgress, PLAYERS } from '../src/core/progress.js';
import { createScores } from '../src/core/scores.js';
import { createHome } from '../src/scenes/home.js';
import { createKidMenu } from '../src/scenes/kidMenu.js';
import { createPlayerPick } from '../src/scenes/playerPick.js';
import { createBalletPick } from '../src/scenes/balletPick.js';
import { createScoreboard } from '../src/scenes/scoreboard.js';
import { createStickerBook } from '../src/scenes/stickers.js';
import { createResults } from '../src/scenes/results.js';
import { createTutorial } from '../src/scenes/tutorial.js';

installFakeDocument();
const quiet = () => {};
const app = () => ({ sound: { play: quiet, crowd: quiet, playTune: quiet, stopTune: quiet, suspend: quiet, resume: quiet }, speech: { say: quiet, can: () => false },
  progress: createProgress(null), scores: createScores(null), goTo: quiet, startGame: quiet, finish: quiet });
const good = (s, name) => { assert.equal(s.edges && s.edges.length, 2, name); for (const c of s.edges) assert.match(c, /^#[0-9a-f]{6}$/, name); };

test('every menu names the colours of its top and bottom edge', () => {
  const p = { gameId: 'penalty', player: 'D', score: 3 };
  for (const make of [createHome, createPlayerPick, createBalletPick, createScoreboard, createStickerBook, createResults]) { const s = make(app()); s.enter(p); good(s, make.name); }
  const seen = new Set(); for (const kid of PLAYERS) { const s = createKidMenu(app()); s.enter({ kid }); good(s, kid); seen.add(s.edges.join()); }
  assert.equal(seen.size, 3, 'each kid has their own colour');
});

test('every game does too, and so does its tutorial', async () => {
  for (const e of GAMES) {
    const mod = await e.load(), s = mod.createScene(app(), e.id); good(s, e.id);
    const t = createTutorial(app()); t.enter({ gameId: e.id, player: e.kid, steps: (await e.lesson()).STEPS, mod, extra: { song: SONGS[0] } });
    assert.deepEqual(t.edges, ['#20203a', s.edges[1]], e.id); // the caption bar is on top
  }
});

test('the space around the game: two colours when tall, plain when wide, black when sideways', () => {
  const e = ['#111111', '#222222'];
  assert.equal(edgeCss(e, 390, 844), 'linear-gradient(#111111 50%, #222222 50%)');
  assert.equal(edgeCss(e, 820, 1180), '#1a1420'); assert.equal(edgeCss(e, 844, 390), '#000');
  assert.equal(edgeCss(undefined, 390, 844), '#1a1420');
});
