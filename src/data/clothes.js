// What Mi Taller can make. A design is plain data: { piece, cut, sleeve, c1, c2, pattern, c3, extras }.
// c1: top (or the whole one-piece), c2: bottom, c3: pattern and extras; all are places in COLORS.
export const PIECES = ['vestido', 'falda', 'pantalon', 'leotardo'];
export const CUTS = { vestido: ['corto', 'campana', 'largo'], falda: ['mini', 'tutu', 'larga'], pantalon: ['short', 'pegado', 'acampanado'], leotardo: ['clasico', 'faldita', 'entero'] };
export const SLEEVES = ['tirantes', 'corta', 'larga'];
export const COLORS = ['#d8384a', '#f28cb8', '#f08a3c', '#f8d84a', '#4cad4c', '#8ee0b8', '#6ab8f0', '#3a5cc8', '#9b4fd6', '#c8a4f0', '#f4f4f0', '#3a3448'];
export const PATTERNS = ['liso', 'rayas', 'puntos', 'cuadros', 'corazones', 'estrellas'];
export const EXTRAS = ['mono', 'cinto', 'holanes', 'brillos', 'corazon', 'collar'];
export const MAX_DESIGNS = 12;

export const START = { piece: 'vestido', cut: 0, sleeve: 0, c1: 1, c2: 1, pattern: 'liso', c3: 10, extras: [] };
// Does the bottom have its own colour?
export const twoTone = (d) => d.piece === 'falda' || d.piece === 'pantalon' || (d.piece === 'leotardo' && d.cut === 1);

// Anything read from the phone becomes a design that can be drawn.
export function cleanDesign(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}, num = (v, n, or) => (Number.isInteger(v) && v >= 0 && v < n ? v : or);
  return {
    piece: PIECES.includes(r.piece) ? r.piece : START.piece, cut: num(r.cut, 3, 0), sleeve: num(r.sleeve, 3, 0),
    c1: num(r.c1, COLORS.length, START.c1), c2: num(r.c2, COLORS.length, START.c2), c3: num(r.c3, COLORS.length, START.c3),
    pattern: PATTERNS.includes(r.pattern) ? r.pattern : 'liso', extras: EXTRAS.filter((e) => Array.isArray(r.extras) && r.extras.includes(e)),
  };
}

// The dice: any piece, colours that differ, up to two extras.
export function surprise(rng = Math.random) {
  const pick = (l) => l[Math.floor(rng() * l.length)], n = COLORS.length;
  const c1 = Math.floor(rng() * n), c3 = (c1 + 1 + Math.floor(rng() * (n - 1))) % n, piece = pick(PIECES);
  let c2 = rng() < 0.4 ? c1 : Math.floor(rng() * n); if (c2 === c3) c2 = c1;
  return cleanDesign({ piece, cut: Math.floor(rng() * 3), sleeve: Math.floor(rng() * 3), c1, c2, c3, pattern: pick(PATTERNS), extras: [pick(EXTRAS), ...(rng() < 0.5 ? [pick(EXTRAS)] : [])] });
}
