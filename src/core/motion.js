// The phone's own "reduce motion" setting (main.js reads it). calm: no shakes, spins, bursts or moving scenery.
export const motion = { calm: false };
// A decorative movement or angle: nothing while calm.
export const still = (v) => (motion.calm ? 0 : v);
