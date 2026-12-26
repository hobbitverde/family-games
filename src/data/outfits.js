// Unlockable outfits per kid. need = stickers that kid has earned. swaps recolour palette keys.
// D: original kits only, no crests. AJ: leotard (L key). L: tutu (U key).
export const OUTFITS = {
  D: [
    { id: 'home', need: 0, swaps: {} },
    { id: 'away', need: 4, swaps: { w: '#26262e', g: '#e2b33a' } },
    { id: 'third', need: 8, swaps: { w: '#2fa89a', g: '#f4f4f0' } },
  ],
  AJ: [
    { id: 'purple', need: 0, swaps: {} },
    { id: 'red', need: 3, swaps: { L: '#d8384a' } },
    { id: 'sky', need: 6, swaps: { L: '#4aa8e8' } },
  ],
  L: [
    { id: 'pink', need: 0, swaps: {} },
    { id: 'lilac', need: 0, swaps: { U: '#c49ae8' } },
    { id: 'sky', need: 2, swaps: { U: '#8fd0f4' } },
    { id: 'gold', need: 4, swaps: { U: '#f2c84a' } },
    { id: 'mint', need: 6, swaps: { U: '#8ee0b8' } },
  ],
};
// The colour shown on outfit picker dots.
export const swatch = (player, o) => o.swaps.U || o.swaps.L || o.swaps.w || { D: '#f4f4f0', AJ: '#9b4fd6', L: '#f28cb8' }[player];
