// Dresses AJ in a design from Mi Taller. Works on her key grids (family.js), so one design fits every pose:
// the body is always in the same place, and the clothes follow the skin of the arms and legs.
import { COLORS, CUTS, twoTone } from '../data/clothes.js';

// keys: 1 top, 2 bottom, 3 pattern, 4 extras, 5 sparkles, 6 gold
export const CLOTH_KEYS = '123456';
const WAIST = 34, HIP = 41, CX = 14;
const SHOULDERS = [[5.5, 26], [22.5, 26]], HIPS = [[11, 41], [17, 41]];
const near = (x, y, list) => Math.min(...list.map(([a, b]) => Math.hypot(x + 0.5 - a, y + 0.5 - b)));

// skirts: first row, last row, half width at the top and at the bottom, how the width grows
const SKIRTS = {
  corto: [34, 46, 6, 10, 1], campana: [34, 47, 6, 13, 0.5], largo: [34, 55, 6, 11, 0.8],
  mini: [35, 44, 6.5, 9, 0.8], tutu: [35, 42, 8, 13, 0.35], larga: [35, 55, 6.5, 11, 0.8], faldita: [36, 43, 6.5, 10, 0.7],
};
const STAMPS = {
  corazones: ['.#.#.', '#####', '.###.', '..#..'], estrellas: ['..#..', '#####', '.###.', '.#.#.'],
};
const HEART = ['.##.##.', '#######', '.#####.', '..###..', '...#...'], BOW = ['##...##', '###.###', '.#####.', '###.###', '##...##'];

export function patternAt(name, x, y) {
  if (name === 'rayas') return ((y % 4) + 4) % 4 < 2;
  if (name === 'cuadros') return (Math.floor(x / 3) + Math.floor(y / 3)) % 2 === 0;
  if (name === 'puntos') { const r = Math.floor(y / 3); return y % 3 < 2 && (x + (r % 2) * 3 + 60) % 6 < 2; }
  const st = STAMPS[name]; if (!st) return false;
  const r = Math.floor(y / 6), xx = (x + 60 + (r % 2) * 4 + 6) % 8, yy = y % 6;
  return yy < 4 && xx < 5 && st[yy][xx] === '#';
}

// The two or three colours a design needs, by key. Extras never vanish into the cloth or the pattern they sit on.
export function clothColors(d) {
  const c1 = COLORS[d.c1], c2 = COLORS[twoTone(d) ? d.c2 : d.c1], c3 = COLORS[d.c3];
  const other = (d.pattern === 'liso' ? [c3, '#f4f4f0', '#3a3448', '#f8d84a'] : ['#d8384a', '#f4f4f0', '#3a3448', '#f8d84a'].filter((c) => c !== c3)).find((c) => c !== c1 && c !== c2);
  return { 1: c1, 2: c2, 3: c3, 4: other, 5: [c1, c2].includes('#f4f4f0') ? '#f0c040' : '#ffffff', 6: '#e2b33a' };
}

// rows: a key grid of AJ. Returns the same grid with the design on.
export function wear(name, rows, d) {
  const src = rows.map((r) => [...r]), g = src.map((r) => [...r]), h = g.length, w = g[0].length, ox = (w - 28) / 2;
  const back = name === 'aj_back', cut = CUTS[d.piece][d.cut], has = (e) => d.extras.includes(e);
  const at = (x, y) => (y >= 0 && y < h && x + ox >= 0 && x + ox < w ? g[y][x + ox] : undefined);
  const put = (x, y, k) => { if (at(x, y) !== undefined) g[y][x + ox] = k; };
  const all = (f) => { for (let y = 0; y < h; y++) for (let x = -ox; x < w - ox; x++) f(x, y, g[y][x + ox]); };
  const isLeg = (x, y) => y >= 38 || (name === 'aj_arabesque' && y >= 35 && x >= 24);
  const isArm = (x, y) => !isLeg(x, y) && !(x >= 7 && x <= 20 && y < 24) && !(y < 25 && x >= 11 && x <= 16);
  const arms = new Set(), cell = (x, y) => y * 1000 + x;
  const split = d.piece !== 'vestido', cloth = (k) => k === '1' || k === '2';

  // body and arms
  all((x, y, k) => {
    if (k === 't' && isArm(x, y)) {
      arms.add(cell(x, y));
      if (near(x, y, SHOULDERS) < [0, 6, 11][d.sleeve]) put(x, y, '1');
    } else if (k === 'L') {
      const strap = d.sleeve === 0 && y <= 27 && (x <= 7 || x >= 20 || (y <= 26 && x >= 11 && x <= 16));
      const neck = d.sleeve > 0 && y <= 24 && x >= 12 && x <= 15;
      put(x, y, strap || neck ? 't' : split && twoTone(d) && d.piece !== 'leotardo' && y >= WAIST ? '2' : '1');
    }
  });
  // legs
  const legs = { short: 7.5, pegado: 99, acampanado: 99, entero: 99 }[cut];
  if (legs) {
    const key = d.piece === 'leotardo' ? '1' : '2', wide = [];
    all((x, y, k) => {
      if (k !== 't' || !isLeg(x, y)) return;
      const far = near(x, y, HIPS); if (far >= legs) return;
      put(x, y, key);
      if (cut === 'short' || (cut === 'acampanado' && far > 7)) wide.push([x, y]);
    });
    for (const [x, y] of wide) for (const dx of [-1, 1]) if (at(x + dx, y) === '.') put(x + dx, y, key);
  }
  // skirt, behind the arms and over the legs
  const sk = SKIRTS[cut], hem = [];
  if (sk) {
    const [y0, y1, a, b, grow] = sk, key = d.piece === 'vestido' ? '1' : '2';
    for (let y = y0; y <= y1; y++) {
      const half = a + (b - a) * ((y - y0) / (y1 - y0)) ** grow;
      for (let x = Math.ceil(CX - half); x < CX + half; x++) {
        if (arms.has(cell(x, y))) continue;
        if (cut === 'tutu' && y === y1 && (x + 20) % 4 > 1) continue; // feathery edge
        put(x, y, key); if (y >= y1 - 1) hem.push([x, y, y === y1]);
      }
    }
  }
  // pattern
  if (d.pattern !== 'liso') all((x, y, k) => { if (cloth(k) && patternAt(d.pattern, x, y)) put(x, y, '3'); });
  // extras
  const garment = (k) => cloth(k) || k === '3';
  if (has('holanes')) {
    if (hem.length) { for (const [x, y, low] of hem) if (at(x, y) !== undefined && !arms.has(cell(x, y))) put(x, y, low && (x + 20) % 4 === 0 ? '.' : '4'); }
    else for (let x = 7; x <= 20; x++) { put(x, HIP - 3, '4'); if ((x + 20) % 4) put(x, HIP - 2, '4'); }
  }
  if (has('brillos')) all((x, y, k) => { if (garment(k) && (x * 7 + y * 11 + 300) % 19 === 0) put(x, y, '5'); });
  if (has('cinto')) for (let y = WAIST - 1; y <= WAIST; y++) for (let x = 7; x <= 20; x++) if (garment(at(x, y)) || at(x, y) === '5') put(x, y, x >= 13 && x <= 14 && !back ? '6' : '4');
  const stamp = (art, x0, y0, k) => art.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') put(x0 + x, y0 + y, k); }));
  if (has('corazon') && !back) stamp(HEART, 10, 27, '4');
  if (has('mono')) stamp(BOW, 10, WAIST - 1, '4');
  if (has('collar') && !back) for (const [x, y] of [[11, 24], [12, 25], [13, 25], [14, 25], [15, 25], [16, 24]]) put(x, y, x === 13 || x === 14 ? '5' : '6');
  if (has('collar') && !back) for (const x of [13, 14]) put(x, 26, '6');
  return g.map((r) => r.join(''));
}
