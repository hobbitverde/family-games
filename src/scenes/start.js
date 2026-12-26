// Opens a game for a kid. The first time (or when asked with ?), the tutorial comes first.
import { gameById } from '../games/index.js';
import { createTutorial } from './tutorial.js';

// From a menu: first ask who plays, unless the game belongs to one kid.
export function openGame(app, gameId) {
  const g = gameById(gameId);
  if (g.studio) app.startGame(gameId, g.kid); else app.goTo('playerPick', { gameId });
}

export function createStart(app, go) {
  return async (gameId, player, extra = {}) => {
    const { tutorial, ...rest } = extra;
    if (gameId === 'ballet' && !rest.song) { app.goTo('balletPick', { gameId, player, tutorial: !!tutorial }); return; }
    const entry = gameById(gameId), mod = await entry.load();
    if (tutorial || !app.progress.tutorialSeen(gameId, player)) {
      // a lesson that fails to load must never keep a kid from playing
      const lesson = await entry.lesson().catch(() => null);
      if (lesson) { go('tutorial', createTutorial(app), { gameId, player, extra: rest, mod, steps: lesson.STEPS }); return; }
    }
    go(gameId, mod.createScene(app, gameId), { player, ...rest });
  };
}
