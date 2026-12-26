// ¡Apachurra!: hold it, let go while it glows. Then one that is quicker.
const lesson = (text, kind) => ({
  text, slow: 0.8, after: 1000, waits: false, opts: { noClock: true, queue: [kind, 'bear', 'straw', 'uni', 'chick'] }, setup: () => {},
  ready: (g) => (g.state === 'hold' ? g.glowing && g.since > 0 : g.state === 'wait' && g.puffs === 0 && g.since > 250), // not before it has popped in
  gesture: (g) => ({ type: g.state === 'hold' ? 'release' : 'press', x: 72, y: 150 }),
  done: (g) => g.hearts > 0, missed: (g) => g.last === 'early' || g.last === 'late',
});
export const STEPS = [lesson('tu_glow', 'cat'), lesson('tu_feel', 'frog')];
