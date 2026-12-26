// Sigue el Baile: watch one move and do it, then a dance of two.
const GESTURE = { up: [0, -45], down: [0, 45], left: [-45, 0], right: [45, 0] };
const lesson = (text, dance) => ({
  text, slow: 1, after: 900, still: true, waits: true, setup: (g) => g.start(dance),
  watching: (g) => g.state === 'show',
  ready: (g) => g.state === 'turn',
  gesture: (g) => { const [dx, dy] = GESTURE[g.dance[g.step]] || GESTURE.up; return { type: 'swipe', x: 72 - dx / 2, y: 170 - dy / 2, dx, dy }; },
  done: (g) => g.longest > 0, missed: (g) => g.wobbles > 0,
});
export const STEPS = [lesson('tu_move', ['up']), lesson('tu_dance', ['right', 'down'])];
