// Switches that make the games easier to play, for the whole phone. Kept apart from scores and progress.
//   calm     homework without a clock: a set number of questions
//   buttons  the swipe games are played with taps only
const KEY = 'familyGames.options.v1', NAMES = ['calm', 'buttons'];

export function createOptions(storage) {
  let on = [];
  try { const raw = JSON.parse(storage && storage.getItem(KEY)); on = NAMES.filter((n) => raw && raw[n] === true); } catch { /* the defaults */ }
  return {
    get: (name) => on.includes(name),
    toggle(name) {
      on = on.includes(name) ? on.filter((n) => n !== name) : [...on, name];
      try { storage && storage.setItem(KEY, JSON.stringify(Object.fromEntries(on.map((n) => [n, true])))); } catch { /* memory only */ }
    },
  };
}
export const option = (app, name) => !!(app && app.options && app.options.get(name));
