// The games. studio: no points, no pause and no "who plays?"; it belongs to one kid. Each scene module exports createScene(app, gameId); each lesson exports the tutorial STEPS.
export const GAMES = [
  { id: 'penalty', kid: 'D', kind: 'sport', titleKey: 't_penalty', load: () => import('./penalty/scene.js'), lesson: () => import('./penalty/lesson.js') },
  { id: 'dribble', kid: 'D', kind: 'sport', titleKey: 't_dribble', load: () => import('./dribble/scene.js'), lesson: () => import('./dribble/lesson.js') },
  { id: 'dominadas', kid: 'D', kind: 'sport', titleKey: 't_dominadas', load: () => import('./dominadas/scene.js'), lesson: () => import('./dominadas/lesson.js') },
  { id: 'mathSprint', kid: 'D', kind: 'homework', titleKey: 't_mathSprint', load: () => import('./mathSprint/scene.js'), lesson: () => import('./mathSprint/lesson.js') },
  { id: 'beam', kid: 'AJ', kind: 'sport', titleKey: 't_beam', load: () => import('./beam/scene.js'), lesson: () => import('./beam/lesson.js') },
  { id: 'dance', kid: 'AJ', kind: 'sport', titleKey: 't_dance', load: () => import('./dance/scene.js'), lesson: () => import('./dance/lesson.js') },
  { id: 'ajHomework', kid: 'AJ', kind: 'homework', titleKey: 't_ajHomework', load: () => import('./ajHomework/scene.js'), lesson: () => import('./ajHomework/lesson.js') },
  { id: 'taller', kid: 'AJ', kind: 'create', studio: true, titleKey: 't_taller', load: () => import('./taller/scene.js'), lesson: () => import('./taller/lesson.js') },
  { id: 'ballet', kid: 'L', kind: 'sport', titleKey: 't_ballet', load: () => import('./ballet/scene.js'), lesson: () => import('./ballet/lesson.js') },
  { id: 'merge', kid: 'L', kind: 'fun', titleKey: 't_merge', load: () => import('./merge/scene.js'), lesson: () => import('./merge/lesson.js') },
  { id: 'apachurra', kid: 'L', kind: 'fun', titleKey: 't_apachurra', load: () => import('./apachurra/scene.js'), lesson: () => import('./apachurra/lesson.js') },
  { id: 'counting', kid: 'L', kind: 'homework', titleKey: 't_counting', load: () => import('./counting/scene.js'), lesson: () => import('./counting/lesson.js') },
];
export const gameById = (id) => GAMES.find((g) => g.id === id);
