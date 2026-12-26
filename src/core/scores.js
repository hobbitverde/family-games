// Family scoreboard: top 5 per game, saved on this phone when storage works.
export const PLAYERS = ['D', 'AJ', 'L'];
const KEY = 'familyGames.scores.v1';
const KEEP = 5;

export function createScores(storage) {
  let data = {};
  try {
    const raw = storage && storage.getItem(KEY);
    if (raw) data = JSON.parse(raw) || {};
  } catch { data = {}; }
  const save = () => { try { storage && storage.setItem(KEY, JSON.stringify(data)); } catch { /* memory only */ } };

  const top = (gameId) => data[gameId] || [];
  return {
    top,
    best(gameId) {
      const e = top(gameId)[0];
      return e ? { player: e.player, score: e.score } : null;
    },
    add(gameId, player, score) {
      const list = top(gameId);
      const prevBest = list.length ? list[0].score : 0;
      const entry = { player, score, date: Date.now() };
      let i = list.findIndex((e) => e.score < score);
      if (i === -1) i = list.length;
      const next = [...list.slice(0, i), entry, ...list.slice(i)].slice(0, KEEP);
      data[gameId] = next;
      save();
      const rank = i < KEEP ? i + 1 : null;
      return { rank, isRecord: score > prevBest };
    },
  };
}
