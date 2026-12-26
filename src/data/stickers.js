// The sticker book: 4 stickers per game. name and how show on its card (how = what to do to win it). test(stats, totals) sees this game's stats and the
// player's running totals (already including this game).
export const STICKERS = [
  { id: 'pen_goal', gameId: 'penalty', icon: 'ball', name: 'Primer Gol', how: 'Mete 1 gol', test: (s) => s.goals >= 1 },
  { id: 'pen_escuadra', gameId: 'penalty', icon: 'star', name: 'A la Escuadra', how: 'Mete un gol en la escuadra', test: (s) => s.escuadras >= 1 },
  { id: 'pen_semis', gameId: 'penalty', icon: 'i_medal', name: '¡A Semis!', how: 'Gana una ronda', test: (s) => s.roundsWon >= 1 },
  { id: 'pen_cup', gameId: 'penalty', icon: 'i_trophy', name: '¡La Copa!', how: 'Gana la Copa', test: (s) => !!s.cupWon },
  { id: 'reg_ole', gameId: 'dribble', icon: 'star', name: '¡Olé!', how: 'Haz un ¡Olé!', test: (s) => s.oles >= 1 },
  { id: 'reg_500', gameId: 'dribble', icon: 'i_shoe', name: 'Medio Kilómetro', how: 'Corre 500 m en un juego', test: (s) => s.metres >= 500 },
  { id: 'reg_1000', gameId: 'dribble', icon: 'i_trophy', name: 'Mil Metros', how: 'Corre 1000 m en un juego', test: (s) => s.metres >= 1000 },
  { id: 'reg_100', gameId: 'dribble', icon: 'i_medal', name: 'Imparable', how: 'Pasa a 100 defensas en total', test: (s, t) => t.defenders >= 100 },
  { id: 'dom_10', gameId: 'dominadas', icon: 'ball', name: 'Buen Toque', how: 'Haz 10 toques en un juego', test: (s) => s.touches >= 10 },
  { id: 'dom_50', gameId: 'dominadas', icon: 'i_shoe', name: 'Pies de Oro', how: 'Haz 50 toques en un juego', test: (s) => s.touches >= 50 },
  { id: 'dom_100', gameId: 'dominadas', icon: 'i_trophy', name: 'Crack Total', how: 'Haz 100 toques en un juego', test: (s) => s.touches >= 100 },
  { id: 'dom_tricks', gameId: 'dominadas', icon: 'star', name: 'Magia Pura', how: 'Haz los 3 trucos', test: (s, t) => (t.tricks || []).length >= 3 },
  { id: 'beam_clean', gameId: 'beam', icon: 'i_medal', name: 'Sin Caer', how: 'Termina sin caerte', test: (s) => s.finalMark > 0 && !s.fell },
  { id: 'beam_9', gameId: 'beam', icon: 'star', name: '¡Qué Nivel!', how: 'Saca 9 o más', test: (s) => s.finalMark >= 9 },
  { id: 'beam_10', gameId: 'beam', icon: 'i_trophy', name: 'Perfect 10', how: 'Saca un 10', test: (s) => s.finalMark === 10 },
  { id: 'beam_fan', gameId: 'beam', icon: 'heart', name: 'Fan del Beam', how: 'Juega 5 veces', test: (s, t) => t.beamPlays >= 5 },
  { id: 'dance_5', gameId: 'dance', icon: 'i_note', name: 'Buen Ritmo', how: 'Copia un baile de 5 pasos', test: (s) => s.longest >= 5 },
  { id: 'dance_8', gameId: 'dance', icon: 'star', name: 'Súper Memoria', how: 'Copia un baile de 8 pasos', test: (s) => s.longest >= 8 },
  { id: 'dance_12', gameId: 'dance', icon: 'i_trophy', name: 'Baile Legendario', how: 'Copia un baile de 12 pasos', test: (s) => s.longest >= 12 },
  { id: 'dance_fan', gameId: 'dance', icon: 'heart', name: 'Fan del Baile', how: 'Juega 5 veces', test: (s, t) => t.dancePlays >= 5 },
  { id: 'tal_first', gameId: 'taller', icon: 'i_dress', name: 'Primer Diseño', how: 'Termina 1 diseño', test: (s) => !!s.isNew },
  { id: 'tal_all', gameId: 'taller', icon: 'i_scissors', name: 'De Todo', how: 'Diseña con las 4 piezas', test: (s, t) => (t.pieces || []).length >= 4 },
  { id: 'tal_extra', gameId: 'taller', icon: 'i_bow', name: 'Puro Glamour', how: 'Un diseño con 3 extras o más', test: (s) => s.extras >= 3 },
  { id: 'tal_10', gameId: 'taller', icon: 'i_trophy', name: 'Alta Costura', how: 'Termina 10 diseños en total', test: (s, t) => t.designs >= 10 },
  { id: 'ballet_first', gameId: 'ballet', icon: 'i_note', name: 'Primer Baile', how: 'Termina una canción', test: (s) => !!s.finished },
  { id: 'ballet_all', gameId: 'ballet', icon: 'i_flower', name: 'Las 3 Songs', how: 'Baila las 3 canciones', test: (s, t) => (t.songs || []).length >= 3 },
  { id: 'ballet_star', gameId: 'ballet', icon: 'star', name: 'Súper Ballet', how: '30 pasos bien en un baile', test: (s) => s.hits >= 30 },
  { id: 'ballet_fan', gameId: 'ballet', icon: 'heart', name: 'Fan del Ballet', how: 'Juega 5 veces', test: (s, t) => t.balletPlays >= 5 },
  { id: 'math_10', gameId: 'mathSprint', icon: 'i_bolt', name: 'Mente Rápida', how: '10 bien en un juego', test: (s) => s.correct >= 10 },
  { id: 'math_streak', gameId: 'mathSprint', icon: 'star', name: '¡Qué Racha!', how: '8 bien seguidas', test: (s) => s.bestStreak >= 8 },
  { id: 'math_lvl5', gameId: 'mathSprint', icon: 'i_medal', name: 'Nivel 5', how: 'Llega al nivel 5', test: (s) => s.level >= 5 },
  { id: 'math_100', gameId: 'mathSprint', icon: 'i_trophy', name: 'Genio de Mate', how: '100 bien en total', test: (s, t) => t.mathCorrect >= 100 },
  { id: 'aj_words5', gameId: 'ajHomework', icon: 'i_book', name: 'Spelling Star', how: '5 palabras en un juego', test: (s) => s.words >= 5 },
  { id: 'aj_facts10', gameId: 'ajHomework', icon: 'star', name: 'As de Tablas', how: '10 tablas bien en un juego', test: (s) => s.facts >= 10 },
  { id: 'aj_words20', gameId: 'ajHomework', icon: 'i_pencil', name: 'Come Libros', how: '20 palabras en total', test: (s, t) => t.words >= 20 },
  { id: 'aj_100', gameId: 'ajHomework', icon: 'i_trophy', name: 'Puro Diez', how: '100 bien en total', test: (s, t) => (t.words || 0) + (t.facts || 0) >= 100 },
  { id: 'sm_cat', gameId: 'merge', icon: 'i_cat', name: 'Gatito', how: 'Haz un gatito', test: (s) => s.best >= 4 },
  { id: 'sm_bear', gameId: 'merge', icon: 'i_medal', name: 'Osito', how: 'Haz un osito', test: (s) => s.best >= 5 },
  { id: 'sm_uni', gameId: 'merge', icon: 'i_trophy', name: 'Unicornio', how: 'Haz un unicornio', test: (s) => s.best >= 6 },
  { id: 'sm_fan', gameId: 'merge', icon: 'heart', name: 'Squishy Fan', how: 'Juega 5 veces', test: (s, t) => t.mergePlays >= 5 },
  { id: 'ap_10', gameId: 'apachurra', icon: 'heart', name: 'Puro Amor', how: 'Gana 10 ♥ en un juego', test: (s) => s.hearts >= 10 },
  { id: 'ap_streak', gameId: 'apachurra', icon: 'star', name: 'Manos Suaves', how: '8 ♥ seguidos', test: (s) => s.bestStreak >= 8 },
  { id: 'ap_all', gameId: 'apachurra', icon: 'i_flower', name: 'Amigos Squishy', how: 'Apachurra bien a los 7 squishies', test: (s, t) => (t.squishies || []).length >= 7 },
  { id: 'ap_100', gameId: 'apachurra', icon: 'i_trophy', name: 'Corazonzote', how: 'Gana 100 ♥ en total', test: (s, t) => t.hearts >= 100 },
  { id: 'count_10', gameId: 'counting', icon: 'star', name: '¡Diez Bien!', how: 'Cuenta 10 bien en un juego', test: (s) => s.correct >= 10 },
  { id: 'count_streak', gameId: 'counting', icon: 'heart', name: '¡Sin Fallar!', how: '10 bien seguidas', test: (s) => s.bestStreak >= 10 },
  { id: 'count_50', gameId: 'counting', icon: 'i_trophy', name: 'Súper Counter', how: 'Cuenta 50 bien en total', test: (s, t) => t.countCorrect >= 50 },
  { id: 'count_fan', gameId: 'counting', icon: 'i_flower', name: 'Fan de Contar', how: 'Juega 5 veces', test: (s, t) => t.countPlays >= 5 },
];

// What a finished game adds to the player's running totals.
// A game stopped early keeps what was done, but is not a play.
export function totalsDelta(gameId, s) {
  const all = delta(gameId, s);
  return s.stopped ? Object.fromEntries(Object.entries(all).filter(([k]) => !k.endsWith('Plays'))) : all;
}
function delta(gameId, s) {
  switch (gameId) {
    case 'penalty': return { penaltyPlays: 1, goals: s.goals || 0 };
    case 'dribble': return { dribblePlays: 1, defenders: s.defenders || 0, moves: s.moves || [] };
    case 'dominadas': return { dominadasPlays: 1, touches: s.touches || 0, tricks: s.tricks || [] };
    case 'beam': return { beamPlays: 1 };
    case 'dance': return { dancePlays: 1 };
    case 'ballet': return { balletPlays: 1, songs: s.finished && s.song ? [s.song] : [] };
    case 'mathSprint': return { mathPlays: 1, mathCorrect: s.correct || 0 };
    case 'ajHomework': return { ajPlays: 1, words: s.words || 0, facts: s.facts || 0 };
    case 'merge': return { mergePlays: 1, merges: s.merges || 0 };
    case 'apachurra': return { apachurraPlays: 1, hearts: s.hearts || 0, squishies: s.kinds || [] };
    case 'counting': return { countPlays: 1, countCorrect: s.correct || 0 };
    case 'taller': return { designs: s.isNew ? 1 : 0, pieces: s.piece ? [s.piece] : [] };
    default: return {};
  }
}
