// Ballet Time: tap the glowing spot when the ring closes on it.
import { SPOTS, HIT_WINDOW } from './logic.js';
const cue = (g) => g.cues[0], spot = (g) => SPOTS[cue(g).spot];
export const STEPS = [
  { text: 'tu_ring', slow: 0.4, after: 900, setup(g) { g.cues = g.cues.slice(0, 1); g.t = cue(g).t - 900; },
    ready: (g) => !cue(g).hit && Math.abs(g.t - cue(g).t) <= 80,
    gesture: (g) => ({ type: 'tap', x: spot(g).x + spot(g).w / 2, y: spot(g).y + spot(g).h / 2 }),
    done: (g) => cue(g).hit, missed: (g) => g.t > cue(g).t + HIT_WINDOW },
];
