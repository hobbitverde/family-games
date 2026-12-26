// Scene manager: one active scene, pause when hidden or sideways, input lock after switches.
export const INPUT_LOCK_MS = 300;

export function createSceneManager({ now = () => performance.now() } = {}) {
  let scene = null, lockedUntil = 0, hidden = false, portrait = true;
  // onResume: a scene may want to help you back in after the phone was locked or sideways
  function change(set) { const was = m.paused; set(); if (was && !m.paused && scene && scene.onResume) scene.onResume(); }
  const m = {
    get scene() { return scene; },
    get paused() { return hidden || !portrait; },
    go(next, params) {
      if (scene && scene.exit) scene.exit();
      scene = next;
      lockedUntil = now() + INPUT_LOCK_MS;
      if (scene.enter) scene.enter(params);
    },
    update(dt) { if (scene && !m.paused) scene.update(dt); },
    draw(ctx) { if (scene) scene.draw(ctx); },
    input(e) {
      if (!scene || m.paused || now() < lockedUntil) return;
      if (e.type === 'tap' && scene.onTap) scene.onTap(e);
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
