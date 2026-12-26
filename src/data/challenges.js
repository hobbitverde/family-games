// Daily family challenge: one per day, picked from the date; anyone can do it.
export const CHALLENGES = [
  { id: 'pen_goals5', gameId: 'penalty', textKey: 'ch_goals5', test: (s) => s.goals >= 5 },
  { id: 'pen_escuadra', gameId: 'penalty', textKey: 'ch_escuadra', test: (s) => s.escuadras >= 1 },
  { id: 'pen_round', gameId: 'penalty', textKey: 'ch_round', test: (s) => s.roundsWon >= 1 },
  { id: 'reg_300', gameId: 'dribble', textKey: 'ch_run300', test: (s) => s.metres >= 300 },
  { id: 'reg_oles5', gameId: 'dribble', textKey: 'ch_oles5', test: (s) => s.oles >= 5 },
  { id: 'dom_20', gameId: 'dominadas', textKey: 'ch_dom20', test: (s) => s.touches >= 20 },
  { id: 'dom_trucos2', gameId: 'dominadas', textKey: 'ch_domTricks2', test: (s) => s.trickCount >= 2 },
  { id: 'beam_8', gameId: 'beam', textKey: 'ch_beam8', test: (s) => s.finalMark >= 8 },
  { id: 'beam_clean', gameId: 'beam', textKey: 'ch_beamClean', test: (s) => s.finalMark > 0 && !s.fell },
  { id: 'dance_5', gameId: 'dance', textKey: 'ch_dan5', test: (s) => s.longest >= 5 },
  { id: 'dance_20', gameId: 'dance', textKey: 'ch_dan20', test: (s) => s.moves >= 20 },
  { id: 'tal_new', gameId: 'taller', textKey: 'ch_talNew', test: (s) => !!s.isNew },
  { id: 'tal_bow', gameId: 'taller', textKey: 'ch_talBow', test: (s) => !!s.bow },
  { id: 'ballet_mariposa', gameId: 'ballet', textKey: 'ch_mariposa', test: (s) => s.finished && s.song === 'mariposa' },
  { id: 'ballet_any', gameId: 'ballet', textKey: 'ch_dance', test: (s) => !!s.finished },
  { id: 'math_10', gameId: 'mathSprint', textKey: 'ch_math10', test: (s) => s.correct >= 10 },
  { id: 'math_streak', gameId: 'mathSprint', textKey: 'ch_streak5', test: (s) => s.bestStreak >= 5 },
  { id: 'spell_4', gameId: 'ajHomework', textKey: 'ch_spell4', test: (s) => s.words >= 4 },
  { id: 'facts_6', gameId: 'ajHomework', textKey: 'ch_facts6', test: (s) => s.facts >= 6 },
  { id: 'sm_cat', gameId: 'merge', textKey: 'ch_smCat', test: (s) => s.best >= 4 },
  { id: 'sm_15', gameId: 'merge', textKey: 'ch_sm15', test: (s) => s.merges >= 15 },
  { id: 'ap_8', gameId: 'apachurra', textKey: 'ch_ap8', test: (s) => s.hearts >= 8 },
  { id: 'ap_row5', gameId: 'apachurra', textKey: 'ch_apRow5', test: (s) => s.bestStreak >= 5 },
  { id: 'count_10', gameId: 'counting', textKey: 'ch_count10', test: (s) => s.correct >= 10 },
];

function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const challengeFor = (dateKey) => CHALLENGES[hash(dateKey) % CHALLENGES.length];
