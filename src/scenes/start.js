// Opens a game for a kid. The first time (or when asked with ?), the tutorial comes first.
import { gameById } from '../games/index.js';
import { createTutorial } from './tutorial.js';

// From a menu: first ask who plays, unless the game belongs to one kid.
// from: the screen to go back to, when it is not the kid's menu.
export function openGame(app, gameId, from) {
  const g = gameById(gameId);
  if (g.studio) app.startGame(gameId, g.kid, ...(from ? [{ from }] : [])); else app.goTo('playerPick', from ? { gameId, from } : { gameId });
}

// app.loading: null, { since } while a game downloads, or { since, failed } when it could not (main.js shows both).
// Back from a game's first screens: where it was opened.
export function goBack(app, gameId, from) { app.goTo(...(from ? [from] : ['kidMenu', { kid: gameById(gameId).kid }])); }

export function createStart(app, go, find = gameById) {
  let last = 0;
  return async (gameId, player, extra = {}) => {
    const { tutorial, ...rest } = extra;
    if (gameId === 'ballet' && !rest.song) { app.goTo('balletPick', { gameId, player, tutorial: !!tutorial, ...(rest.from ? { from: rest.from } : {}) }); return; }
    const entry = find(gameId), turn = ++last, from = app.scenes && app.scenes.scene;
    // tapped someone else, or went to another screen meanwhile: this start no longer counts
    const stale = () => turn !== last || !!app.scenes && app.scenes.scene !== from;
    app.loading = { since: performance.now() };
    let mod;
    try { mod = await entry.load(); } catch { if (turn === last) app.loading = stale() ? null : { since: performance.now(), failed: true }; return; }
    if (stale()) { if (turn === last) app.loading = null; return; }
    if (tutorial || !app.progress.tutorialSeen(gameId, player)) {
      // a lesson that fails to load must never keep a kid from playing
      const lesson = await entry.lesson().catch(() => null);
      if (stale()) { if (turn === last) app.loading = null; return; }
      app.loading = null;
      if (lesson) { go('tutorial', createTutorial(app), { gameId, player, extra: rest, mod, steps: lesson.STEPS }); return; }
    }
    app.loading = null;
    go(gameId, mod.createScene(app, gameId), { player, ...rest });
  };
}
