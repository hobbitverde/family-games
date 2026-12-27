// Scene manager: one active scene, pause when hidden or sideways, input lock after switches.
export const INPUT_LOCK_MS = 300;
// Up to this far, a slide where nothing can be swiped is a tap by a finger that moved (kids press and roll).
export const SLIDE_MAX = 24;
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < SLIDE_MAX;

export function createSceneManager({ now = () => performance.now() } = {}) {
  let scene = null, enteredAt = 0, lockedUntil = 0, tapping = null, lockAt = null, hidden = false, portrait = true;
  // onResume: a scene may want to help you back in after the phone was locked or sideways
  function change(set) { const was = m.paused; set(); if (was && !m.paused && scene && scene.onResume) scene.onResume(); }
  const m = {
    get scene() { return scene; },
    get paused() { return hidden || !portrait; },
    go(next, params) {
      if (scene && scene.exit) scene.exit();
      scene = next;
      enteredAt = now(); lockedUntil = enteredAt + INPUT_LOCK_MS;
      lockAt = tapping; // opened by a tap: only a second tap on the same spot is a double tap
      if (scene.enter) scene.enter(params);
    },
    update(dt) { if (scene && !m.paused) scene.update(dt); },
    draw(ctx) { if (scene) scene.draw(ctx); },
    input(e) {
      if (!scene || m.paused) return;
      // a finger that was down before the newest one: only menus hear its tap, if it began on this screen
      if (e.other && (!scene.menu || now() - e.held < enteredAt)) return;
      if (e.type === 'swipe' && scene.onTap && (!scene.onSwipe || scene.tapOnly) && Math.hypot(e.dx, e.dy) < SLIDE_MAX) e = { type: 'tap', x: e.x, y: e.y };
      if (now() < lockedUntil && !(e.type === 'tap' && lockAt && !near(e, lockAt))) return;
      if (e.type === 'tap' && scene.onTap) { tapping = e; try { scene.onTap(e); } finally { tapping = null; } }
      else if (e.type === 'swipe' && scene.onSwipe) scene.onSwipe(e);
      else if (e.type === 'down' && scene.onDown) scene.onDown(e);
      else if (e.type === 'up' && scene.onUp) scene.onUp(e);
      else if (e.type === 'cancel' && scene.onCancel) scene.onCancel(e);
      else if (e.type === 'move' && scene.onMove) scene.onMove(e);
    },
    setHidden(v) { change(() => { hidden = v; }); },
    setPortrait(v) { change(() => { portrait = v; }); },
  };
  return m;
}
