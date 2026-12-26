// L's three dances. Original little melodies; '-' holds the previous note one more beat.
// bass: one note per bar (4 beats), looped. drums: per-beat pattern, k = kick, h = hat, . = rest.
const est = { A: 'C5 E5 G5 E5 F5 A5 G5 - E5 G5 C6 G5 F5 E5 D5 -', B: 'D5 F5 A5 F5 E5 G5 C6 - A5 G5 F5 E5 D5 E5 C5 -', END: 'C5 E5 G5 C6 - - - - - -' };
const mar = { A: 'E5 G5 A5 G5 E5 D5 C5 D5 E5 E5 G5 - A5 C6 A5 -', B: 'G5 A5 G5 E5 D5 E5 C5 - D5 F5 A5 F5 E5 D5 C5 -', END: 'C5 G5 E5 C6 - - - - - -' };
const cor = { A: 'A5 A5 G5 E5 C6 - A5 G5 F5 F5 E5 D5 E5 - - -', B: 'C5 E5 G5 A5 G5 E5 F5 A5 C6 A5 G5 F5 E5 D5 C5 -', END: 'C5 E5 G5 C6 - - - - - -' };

export const SONGS = [
  { id: 'estrellas', icon: 'star', bpm: 80, melody: [est.A, est.B, est.A, est.B, est.END].join(' '),
    bass: 'C3 F3 G3 C3', drums: 'k.h.', double: false },
  { id: 'mariposa', icon: 'i_butterfly', bpm: 92, melody: [mar.A, mar.B, mar.A, mar.B, mar.A, mar.END].join(' '),
    bass: 'C3 A2 F2 G2', drums: 'khkh', double: false },
  { id: 'corazones', icon: 'heart', bpm: 104, melody: [cor.A, cor.B, cor.A, cor.B, cor.A, cor.B, cor.END].join(' '),
    bass: 'A2 F2 C3 G2', drums: 'khhh', double: true },
];
