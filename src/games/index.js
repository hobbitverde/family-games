// The games. swipes: can also be played with buttons (core/options.js). icon: its picture on the kid's menu. studio: no points, no pause and no "who plays?"; it belongs to one kid. Each scene module exports createScene(app, gameId); each lesson exports the tutorial STEPS.
export const GAMES = [
  { id: 'penalty', swipes: true, kid: 'D', kind: 'sport', icon: 'ball', titleKey: 't_penalty', load: () => import('./penalty/scene.js'), lesson: () => import('./penalty/lesson.js') },
  { id: 'dribble', swipes: true, kid: 'D', kind: 'sport', icon: 'cone', titleKey: 't_dribble', load: () => import('./dribble/scene.js'), lesson: () => import('./dribble/lesson.js') },
  { id: 'dominadas', swipes: true, kid: 'D', kind: 'sport', icon: 'i_shoe', titleKey: 't_dominadas', load: () => import('./dominadas/scene.js'), lesson: () => import('./dominadas/lesson.js') },
  { id: 'mathSprint', kid: 'D', kind: 'homework', icon: 'i_bolt', titleKey: 't_mathSprint', load: () => import('./mathSprint/scene.js'), lesson: () => import('./mathSprint/lesson.js') },
  { id: 'beam', swipes: true, kid: 'AJ', kind: 'sport', icon: 'i_medal', titleKey: 't_beam', load: () => import('./beam/scene.js'), lesson: () => import('./beam/lesson.js') },
  { id: 'dance', swipes: true, kid: 'AJ', kind: 'sport', icon: 'i_note', titleKey: 't_dance', load: () => import('./dance/scene.js'), lesson: () => import('./dance/lesson.js') },
  { id: 'ajHomework', kid: 'AJ', kind: 'homework', icon: 'i_book', titleKey: 't_ajHomework', load: () => import('./ajHomework/scene.js'), lesson: () => import('./ajHomework/lesson.js') },
  { id: 'taller', kid: 'AJ', kind: 'create', icon: 'i_dress', studio: true, titleKey: 't_taller', load: () => import('./taller/scene.js'), lesson: () => import('./taller/lesson.js') },
  { id: 'ballet', kid: 'L', kind: 'sport', icon: 'i_note', titleKey: 't_ballet', load: () => import('./ballet/scene.js'), lesson: () => import('./ballet/lesson.js') },
  { id: 'merge', kid: 'L', kind: 'fun', icon: 'i_cat', titleKey: 't_merge', load: () => import('./merge/scene.js'), lesson: () => import('./merge/lesson.js') },
  { id: 'apachurra', kid: 'L', kind: 'fun', icon: 'heart', titleKey: 't_apachurra', load: () => import('./apachurra/scene.js'), lesson: () => import('./apachurra/lesson.js') },
  { id: 'counting', kid: 'L', kind: 'homework', icon: 'i_apple', titleKey: 't_counting', load: () => import('./counting/scene.js'), lesson: () => import('./counting/lesson.js') },
];
export const gameById = (id) => GAMES.find((g) => g.id === id);
