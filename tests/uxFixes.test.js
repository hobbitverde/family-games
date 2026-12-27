// The five fixes from the UX check of 2026-12-27.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, fakeCtx } from './fakeCanvas.js';
import { GAMES } from '../src/games/index.js';
import { SPRITES } from '../src/art/sprites.js';
import { SONGS } from '../src/data/songs.js';
import { T } from '../src/data/text.js';
import { textWidth } from '../src/engine/font.js';
import { W, H } from '../src/engine/screen.js';
import { createSound } from '../src/engine/sound.js';
import { createProgress, PLAYERS } from '../src/core/progress.js';
import { createScores } from '../src/core/scores.js';
import { BACK } from '../src/scenes/ui.js';
import { PAGE_BTN, PAGES, kidPage, pageGames, pageKid } from '../src/scenes/pages.js';
import { createStickerBook, slotRect } from '../src/scenes/stickers.js';
import { createKidMenu, NAME_X } from '../src/scenes/kidMenu.js';
import { createHome, RETO_BOX } from '../src/scenes/home.js';
import { createPlayerPick, HELP_BTN } from '../src/scenes/playerPick.js';
import { createBalletPick } from '../src/scenes/balletPick.js';
import { createResults, AGAIN, MORE, HOME, READY_MS } from '../src/scenes/results.js';
import { PAUSE_BTN, RESUME_BTN, END_BTN, SOUND_BTN } from '../src/scenes/pause.js';
import { createScene as createTaller } from '../src/games/taller/scene.js';

installFakeDocument();
const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
function makeApp() {
  const went = [], started = [];
  const sound = { muted: false, play() {}, suspend() {}, resume() {}, toggleMute() { sound.muted = !sound.muted; } };
  return { went, started, sound, progress: createProgress(null), scores: createScores(null), goTo: (...a) => went.push(a), startGame: (...a) => started.push(a) };
}

test('sticker book: every tab opens on the games of that kid', () => {
  const s = createStickerBook(makeApp()), tab = { D: 60, AJ: 95, L: 125 }; s.enter();
  for (const kid of ['L', 'AJ', 'D', 'L']) {
    s.onTap({ x: tab[kid], y: 8 }); s.onTap(mid(slotRect(0, 0)));
    const mine = GAMES.filter((g) => g.kid === kid);
    assert.deepEqual(pageGames(kidPage(kid)), mine); assert.equal(s.open, { D: 'pen_goal', AJ: 'beam_clean', L: 'ballet_first' }[kid]);
    s.onTap({ x: 72, y: 200 });
  }
  s.enter(); s.onTap(mid(slotRect(0, 0))); assert.equal(s.open, 'ballet_first', 'comes back to the same kid');
});

test('the page button names whose games are shown, and fits', () => {
  for (let p = 0; p < PAGES; p++) {
    assert.ok(pageGames(p).every((g) => g.kid === pageKid(p))); assert.equal(kidPage(pageKid(p)), p);
    assert.ok(textWidth(`< ${T.gamesOf} ${pageKid(p)} >`) <= PAGE_BTN.w - 4);
  }
});

test('every game has its own picture within its kid menu; the title clears the back button', () => {
  for (const kid of PLAYERS) {
    const icons = GAMES.filter((g) => g.kid === kid).map((g) => g.icon);
    icons.forEach((i) => assert.ok(SPRITES[i], i)); assert.equal(new Set(icons).size, icons.length);
    const w = textWidth(`${T.gamesOf} ${kid}`); assert.ok(NAME_X - w / 2 > BACK.x + BACK.w && NAME_X + w / 2 <= W);
    const app = makeApp(), s = createKidMenu(app); s.enter({ kid }); s.draw(fakeCtx());
    GAMES.forEach((g) => app.scores.add(g.id, 'AJ', 12345)); s.draw(fakeCtx());
  }
});

test('every game: the sound switch in pause flips the sound and stays paused', async () => {
  assert.ok(SOUND_BTN.y >= END_BTN.y + END_BTN.h && SOUND_BTN.y + SOUND_BTN.h <= H);
  for (const t of [T.soundOn, T.soundOff]) assert.ok(textWidth(t) <= SOUND_BTN.w - 4);
  for (const g of GAMES.filter((x) => !x.studio)) {
    const app = makeApp(); app.finish = () => assert.fail(); app.speech = { say() {}, can: () => false }; Object.assign(app.sound, { crowd() {}, playTune() {}, stopTune() {} });
    const s = (await g.load()).createScene(app, g.id); s.enter({ player: g.kid, song: SONGS[0] });
    const press = (r) => { const p = mid(r); s.onDown(p); if (s.onUp) s.onUp(p); s.onTap(p); };
    press(SOUND_BTN); assert.equal(app.sound.muted, false, 'only while paused'); s.enter({ player: g.kid, song: SONGS[0] });
    press(PAUSE_BTN); press(SOUND_BTN); s.draw(fakeCtx()); assert.equal(app.sound.muted, true, g.id);
    press(SOUND_BTN); assert.equal(app.sound.muted, false); assert.deepEqual(app.went, []);
    press(RESUME_BTN); s.exit();
  }
});

function fakeAudio() {
  const nodes = [], param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = () => { const n = { frequency: param(), gain: param(), connect() {}, start(t) { n.at = t; }, stop(t) { if (t === 0) n.stopped = true; } }; return n; };
  const c = { nodes, state: 'running', currentTime: 0, sampleRate: 8000, resume() {}, createGain: node, createBiquadFilter: node, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }) };
  c.createOscillator = c.createBufferSource = () => { const n = node(); nodes.push(n); return n; };
  return c;
}
test('muting in a game and back picks up the music where it is, and the crowd', () => {
  const c = fakeAudio(), s = createSound({ AudioContextCtor: function () { return c; } }); s.unlock();
  s.playTune([[60, 1], [62, 1], [64, 1], [65, 1]], 60); s.crowd(true); assert.equal(c.nodes.length, 5);
  c.currentTime = 1.5; s.toggleMute(); assert.ok(c.nodes.every((n) => n.stopped));
  s.toggleMute(); const back = c.nodes.slice(5).filter((n) => !n.loop);
  assert.deepEqual(back.map((n) => n.at), [2.05, 3.05]); assert.equal(c.nodes.slice(5).filter((n) => n.loop).length, 1);
  s.toggleMute(); s.stopTune(); s.crowd(false); const n = c.nodes.length; s.toggleMute(); assert.equal(c.nodes.length, n, 'nothing comes back after the game');
  s.toggleMute(); s.playTune([[60, 1], [62, 1]], 60); assert.equal(c.nodes.length, n); s.toggleMute(); assert.ok(c.nodes.length > n, 'a song started without sound can be switched on');
});

test('results: taps left over from the game do nothing until the score has been seen', () => {
  const app = makeApp(), s = createResults(app); s.enter({ gameId: 'mathSprint', player: 'D', score: 9 });
  for (let t = 0; t < READY_MS - 50; t += 50) { for (const b of [AGAIN, MORE, HOME]) s.onTap(mid(b)); s.draw(fakeCtx()); s.update(50); }
  assert.deepEqual([app.went, app.started], [[], []]);
  s.update(50); s.onTap(mid(AGAIN)); assert.deepEqual(app.started, [['mathSprint', 'D']]);
});

test('Atrás goes back to Casa when the game was opened from the reto, and to the kid otherwise', () => {
  const app = makeApp(), pick = createPlayerPick(app), song = createBalletPick(app), taller = createTaller(app, 'taller'), last = () => app.went.at(-1); app.progress.markTutorial('beam', 'AJ');
  app.progress.daily = () => ({ challenge: { gameId: 'ballet', textKey: 'ch_mariposa' }, done: false, streak: 0, stars: 0 });
  const home = createHome(app); home.enter(); home.onTap(mid(RETO_BOX)); assert.deepEqual(last(), ['playerPick', { gameId: 'ballet', from: 'home' }]);
  pick.enter(last()[1]); pick.onTap(mid(BACK)); assert.deepEqual(last(), ['home']);
  pick.onTap({ x: 26, y: 130 }); assert.deepEqual(app.started.at(-1), ['ballet', 'D', { from: 'home' }]);
  pick.onTap(mid(HELP_BTN(0))); assert.deepEqual(app.started.at(-1), ['ballet', 'D', { tutorial: true, from: 'home' }]);
  pick.enter({ gameId: 'ballet' }); pick.onTap(mid(BACK)); assert.deepEqual(last(), ['kidMenu', { kid: 'L' }]);
  song.enter({ gameId: 'ballet', player: 'L', from: 'home' }); song.onTap(mid(BACK)); assert.deepEqual(last(), ['home']);
  song.enter({ gameId: 'ballet', player: 'L' }); song.onTap(mid(BACK)); assert.deepEqual(last(), ['kidMenu', { kid: 'L' }]);
  taller.enter({ player: 'AJ', from: 'home' }); taller.update(1000); taller.onTap(mid(BACK)); assert.deepEqual(last(), ['home']);
  taller.enter({ player: 'AJ' }); taller.update(1000); taller.onTap(mid(BACK)); assert.deepEqual(last(), ['kidMenu', { kid: 'AJ' }]);
});
