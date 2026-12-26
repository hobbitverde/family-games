// Did this game end by losing? Timed games, a stopped game and a won Cup never do.
const LOST = {
  penalty: (s) => !s.cupWon, dribble: () => true, dominadas: () => true, dance: () => true, // these only end on a mistake, or with the Cup
  beam: (s) => !!s.fell, merge: (s) => !!s.full,
};
export const isLost = (gameId, stats = {}) => !stats.stopped && !!LOST[gameId] && LOST[gameId](stats);
