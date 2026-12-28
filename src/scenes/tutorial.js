// Teaches a game inside the real game: a hand plays each step, then the kid tries it.
// The hand sends the scene the same touch events a finger would.
//
// A step (see games/*/lesson.js):
//   text      caption
//   slow      game speed, 1 = normal
//   after     ms to enjoy the result before moving on
//   opts      extra options for the game's rules
//   setup(g)  puts the game at the moment to teach
//   ready(g)  true while the move should be made now
//   gesture(g) { type: 'tap' | 'swipe' | 'press' | 'release', x, y, dx, dy }: the move
//   done(g), missed(g)
//   waits     the game itself waits for the kid, so it never needs to be stopped to help
//   watching(g) true while the game itself is showing what to copy
//   quiz      a question: it waits, so a wrong tap just stays; key(g) changes when an answer is right, freeze(g) stops the clock
//   still     nothing moves until the kid does, so the hand waits a moment first
import { W, H } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { SPRITES } from '../art/sprites.js';
import { T } from '../data/text.js';
import { words } from './pad.js';
import { hit, rect, button, bigText, drawBig } from './ui.js';

export const SKIP_BTN = { x: W - 48, y: 0, w: 48, h: 28 };  // touch area; the drawn button is smaller
export const BANNER_H = 32;
const LOOK_MS = 700;                        // time to look before the hand moves
const TURN_MS = 1000, OOPS_MS = 900, END_MS = 1000, IDLE_MS = 8000, DEMO_MAX_MS = 15000;
const GESTURE_MS = { tap: 350, swipe: 550, press: 250, release: 250 };
const TOUCH_AT = 0.4;                       // the finger lands this far into the gesture

// The app as the practised game sees it: it can play sounds, but not save, finish or go anywhere.
export function practiceApp(app) {
  const p = app.progress, nothing = () => {};
  return {
    practice: true, speech: app.speech, scores: { best: () => null }, finish: nothing, goTo: nothing, startGame: nothing,
    options: app.options,
    sound: { play: (n) => app.sound.play(n), crowd: nothing, playTune: nothing, stopTune: nothing },
    progress: { level: () => 1, totals: () => ({}), stickers: () => [], outfit: (k) => p.outfit(k), unlockedOutfits: (k) => p.unlockedOutfits(k) },
  };
}

export function createTutorial(app) {
  let scene, gameId, player, extra, steps, i, step, phase, t, total, misses, idle, wait, finger, act, seenKey, st, left;

  const go = (name) => { phase = name; t = 0; finger = false; act = null; };
  function restart() {
    scene.enter({ player, ...extra, practice: step.opts });
    step.setup(scene.game); wait = 0; seenKey = step.key && step.key(scene.game);
  }
  function openStep(n) { i = n; step = steps[n]; misses = 0; idle = 0; total = 0; restart(); go('demo'); }
  function leave() {
    if (left) return;
    left = true; app.progress.markTutorial(gameId, player); app.startGame(gameId, player, extra);
  }
  const send = (name, e) => { if (scene[name]) scene[name](e); };
  // the move to show: a tap on a button, when the game is played with buttons
  const gestureNow = () => { const m = step.gesture(scene.game); return scene.asButton ? scene.asButton(m) : m; };
  const helping = () => misses >= 2 || idle > IDLE_MS;

  // --- the hand's own touch ---
  function startAct() { act = { ...gestureNow(), t: 0, down: false }; }
  function runAct(dt) {
    const a = act, dur = GESTURE_MS[a.type], dx = a.dx || 0, dy = a.dy || 0;
    a.t += dt;
    const p = Math.min(1, a.t / dur), move = Math.max(0, Math.min(1, (p - TOUCH_AT) / (1 - TOUCH_AT)));
    if (p >= TOUCH_AT && !a.down) { a.down = true; if (a.type !== 'release') send('onDown', { x: a.x, y: a.y }); }
    if (a.type === 'swipe' && move > 0) send('onMove', { x: a.x + dx * move, y: a.y + dy * move, dx: dx * move, dy: dy * move });
    if (p < 1) return;
    if (a.type !== 'press') {
      send('onUp', { x: a.x + dx, y: a.y + dy });
      if (a.type === 'swipe') send('onSwipe', { x: a.x, y: a.y, dx, dy, path: [{ x: a.x, y: a.y }, { x: a.x + dx / 2, y: a.y + dy / 2 }, { x: a.x + dx, y: a.y + dy }] });
      else if (a.type === 'tap') send('onTap', { x: a.x, y: a.y });
    }
    act = null; wait = 0;
  }

  // --- the kid's touch ---
  const live = () => phase === 'try';
  const forward = (name) => (e) => { if (live() && finger) { idle = 0; send(name, e); } };
  function endTouch(name) {
    return (e) => {
      if (!live() || !finger) return;
      idle = 0; finger = false; send(name, e);
      if (step.quiz && name === 'onTap') {
        const k = step.key(scene.game);
        if (k === seenKey) misses++; else { seenKey = k; misses = 0; }
      }
    };
  }

  return {
    // a little slide on Saltar, or in a game without swipes, is a tap
    get tapOnly() { return !finger || !scene.onSwipe; },
    get phase() { return phase; }, get step() { return step; }, get game() { return scene.game; }, get edges() { return ['#20203a', scene.edges[1]]; }, get helping() { return phase === 'try' && helping(); }, get index() { return i; },
    enter(p) {
      ({ gameId, player, steps } = p); extra = p.extra || {}; st = 0; left = false;
      scene = p.mod.createScene(practiceApp(app), gameId);
      openStep(0);
    },
    exit() { if (scene.exit) scene.exit(); },
    onResume() { if (scene.onResume) scene.onResume(); },
    update(dt) {
      if (left) return;
      t += dt; st += dt;
      const g = scene.game, run = () => { scene.update(dt * step.slow); if (step.quiz) step.freeze(g); };
      if (phase === 'demo') {
        wait += dt; total += dt;
        if (act) runAct(dt);
        else if (step.done(g)) { go('shown'); return; }
        else if (step.ready(g)) { if (wait >= LOOK_MS || !step.quiz && !step.still) startAct(); else run(); }
        else run();
        if (phase === 'demo' && total > DEMO_MAX_MS) go('shown'); // never leave a kid watching for ever
      } else if (phase === 'shown') { run(); if (t >= step.after) { restart(); go('turn'); } }
      else if (phase === 'turn') { if (t >= TURN_MS) { wait = 0; go('try'); } }
      else if (phase === 'try') {
        idle += dt; wait += dt;
        // after two misses the game waits at the right moment
        if (!(helping() && !step.quiz && !step.waits && step.ready(g))) run();
        if (step.done(g)) { app.sound.play('cheer'); go('good'); }
        else if (step.missed && step.missed(g)) { misses++; go('oops'); }
      } else if (phase === 'oops') { run(); if (t >= OOPS_MS) { restart(); go('try'); } }
      else if (phase === 'good') { run(); if (t >= step.after) { if (i + 1 < steps.length) openStep(i + 1); else go('end'); } }
      else if (phase === 'end' && t >= END_MS) leave();
    },
    draw(ctx) {
      scene.draw(ctx);
      if (phase === 'demo') drawHand(ctx, act);
      else if (phase === 'try' && step.ready(scene.game)) {
        const m = gestureNow();
        if (helping()) { ring(ctx, m); drawHand(ctx, { ...m, t: (st % 1100) / 1100 * GESTURE_MS[m.type] }); }
        else if (!step.quiz) ring(ctx, m);
      }
      if (phase === 'turn' || phase === 'end') {
        ctx.fillStyle = 'rgba(26,20,32,0.55)'; ctx.fillRect(0, BANNER_H, W, H - BANNER_H);
        bigText(ctx, phase === 'end' ? T.tuPlay : T.tuTurn, 116, '#f8d84a');
      }
      banner(ctx);
    },
    onDown(e) { finger = live() && !hit(SKIP_BTN, e.x, e.y); if (finger) { idle = 0; send('onDown', e); } },
    onMove: forward('onMove'),
    onUp: forward('onUp'),
    onSwipe: endTouch('onSwipe'),
    onCancel: endTouch('onCancel'),
    onTap(e) {
      if (!finger && hit(SKIP_BTN, e.x, e.y)) { app.sound.play('tap'); leave(); return; }
      endTouch('onTap')(e);
    },
  };

  function banner(ctx) {
    const [word, color] = { demo: [T.tuWatch, '#9ad8f8'], shown: [T.tuWatch, '#9ad8f8'], turn: [T.tuTurn, '#f8d84a'], try: [T.tuTurn, '#f8d84a'], oops: [T.tuOops, '#ff8a8a'], good: [T.tuGood, '#7be07b'], end: [T.tuPlay, '#f8d84a'] }[phase === 'try' && step.watching && step.watching(scene.game) ? 'demo' : phase];
    ctx.fillStyle = '#20203a'; ctx.fillRect(0, 0, W, BANNER_H - 1);
    ctx.fillStyle = color; ctx.fillRect(0, BANNER_H - 1, W, 1);
    drawText(ctx, word, 4, 4, color);
    button(ctx, { x: W - 46, y: 1, w: 45, h: 13 }, T.tuSkip, { fill: '#ffffff' });
    drawText(ctx, words(app, step.text), W / 2, 19, '#ffffff', { align: 'center' });
  }
  function ring(ctx, m) {
    const r = 13 + Math.sin(st / 120) * 3;
    ctx.lineWidth = 2; ctx.strokeStyle = '#f8d84a'; ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.stroke();
    if (m.type !== 'swipe') return;
    // dots running the way to swipe
    ctx.fillStyle = '#f8d84a';
    for (let n = 0; n < 4; n++) { const k = (n + (st % 400) / 400) / 4; ctx.globalAlpha = 1 - k * 0.7; ctx.fillRect(Math.round(m.x + m.dx * k) - 2, Math.round(m.y + m.dy * k) - 2, 4, 4); }
    ctx.globalAlpha = 1;
  }
  function drawHand(ctx, a) {
    const m = a || gestureNow(), dur = GESTURE_MS[m.type], p = a ? Math.min(1, a.t / dur) : 0;
    const down = m.type === 'release' ? p < 0.6 : p >= TOUCH_AT, slide = m.type === 'swipe' ? Math.max(0, (p - TOUCH_AT) / (1 - TOUCH_AT)) : 0;
    const x = m.x + (m.dx || 0) * slide, y = m.y + (m.dy || 0) * slide, lift = down ? 0 : 7;
    if (down) {
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 8 + (p * 4), 0, Math.PI * 2); ctx.stroke();
      if (slide) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(x, y); ctx.lineWidth = 5; ctx.stroke(); ctx.globalAlpha = 1; }
    }
    drawBig(ctx, SPRITES.hand, Math.min(W - 18, x - 4 + lift), Math.min(H - 24, y + lift), 2);
  }
}
