// The family, drawn by hand at double detail (each cell is half a game pixel).
// Shapes are painted with small helpers, then shaded and outlined by upgrade.js.
import { finishDetailed } from './upgrade.js';
import { PAL } from './palette.js';
import { wear, clothColors, CLOTH_KEYS } from './clothes.js';

function grid(w, h) { return Array.from({ length: h }, () => Array(w).fill('.')); }
function rect(g, x, y, w, h, k) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(g, xx, yy, k); }
function set(g, x, y, k) { if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = k; }
function ell(g, cx, cy, rx, ry, k) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) set(g, x, y, k);
  }
}
function pts(g, list, k) { for (const [x, y] of list) set(g, x, y, k); }
function line(g, x0, y0, x1, y1, thick, k) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); rect(g, x - (thick >> 1), y - (thick >> 1), thick, thick, k); }
}
const rows = (g) => g.map((r) => r.join(''));
const copy = (g) => g.map((r) => [...r]);
function glasses(g, y, lx, rx) {
  for (const x of [lx, rx]) { rect(g, x, y, 6, 5, 'k'); rect(g, x + 1, y + 1, 4, 3, 'v'); }
  rect(g, lx + 6, y + 1, rx - lx - 6, 1, 'k');
  for (const x of [lx + 2, rx + 2]) { rect(g, x, y + 1, 2, 2, 'k'); set(g, x, y + 1, 'e'); }
}
function eyes(g, y, lx, rx, lashes) {
  for (const x of [lx, rx]) { rect(g, x, y, 2, 3, 'k'); set(g, x, y, 'e'); }
  if (lashes) { set(g, lx - 1, y - 1, 'k'); set(g, rx + 2, y - 1, 'k'); }
}

// ---------------- D (13): tall, skinny, bird's-nest hair, glasses, white #7 kit ----------------
function drawD() {
  const g = grid(28, 76);
  ell(g, 14, 9, 12.5, 8.5, 'h');
  pts(g, [[4, 1], [5, 0], [9, 0], [10, 1], [13, 0], [17, 0], [18, 1], [22, 1], [23, 0], [25, 3], [2, 4], [1, 6], [26, 6], [27, 9]], 'h');
  rect(g, 5, 15, 2, 3, 't'); rect(g, 21, 15, 2, 3, 't');               // ears
  ell(g, 14, 17, 7.5, 8, 't');                                         // face
  pts(g, [[7, 10], [8, 11], [9, 10], [11, 11], [12, 10], [14, 11], [16, 10], [17, 11], [19, 10], [20, 11]], 'h'); // messy fringe
  rect(g, 7, 9, 14, 1, 'h');
  glasses(g, 14, 7, 15);
  pts(g, [[13, 20], [14, 20]], 't');
  rect(g, 11, 22, 6, 1, 'm'); rect(g, 12, 22, 4, 1, 'e'); rect(g, 12, 23, 4, 1, 'm'); // grin
  rect(g, 12, 25, 4, 3, 't');                                          // neck
  rect(g, 5, 27, 18, 5, 'w'); rect(g, 7, 27, 14, 24, 'w');             // shirt
  pts(g, [[11, 27], [12, 28], [13, 29], [14, 29], [15, 28], [16, 27]], 'g'); rect(g, 13, 27, 2, 2, 't'); // gold V collar
  rect(g, 2, 28, 4, 7, 'w'); rect(g, 22, 28, 4, 7, 'w'); rect(g, 2, 35, 4, 1, 'g'); rect(g, 22, 35, 4, 1, 'g'); // sleeves
  rect(g, 3, 36, 3, 12, 't'); rect(g, 22, 36, 3, 12, 't'); rect(g, 3, 48, 3, 2, 't'); rect(g, 22, 48, 3, 2, 't'); // arms
  rect(g, 11, 32, 6, 2, 'g'); pts(g, [[16, 34], [15, 35], [15, 36], [14, 37], [14, 38], [13, 39], [13, 40], [16, 35], [15, 37], [14, 39]], 'g'); // number 7
  rect(g, 7, 50, 14, 2, 'g');                                          // hem
  rect(g, 7, 52, 14, 5, 'w'); rect(g, 7, 57, 6, 2, 'w'); rect(g, 15, 57, 6, 2, 'w'); // shorts
  rect(g, 9, 59, 3, 4, 't'); rect(g, 16, 59, 3, 4, 't');               // skinny legs
  rect(g, 8, 63, 4, 10, 'w'); rect(g, 16, 63, 4, 10, 'w'); rect(g, 8, 65, 4, 1, 'g'); rect(g, 16, 65, 4, 1, 'g'); // socks
  rect(g, 7, 73, 6, 3, 'k'); rect(g, 15, 73, 6, 3, 'k'); set(g, 9, 74, 'w'); set(g, 17, 74, 'w'); // boots
  return g;
}
function drawDSiuuu(d) {
  const f = grid(36, 76);
  d.forEach((r, y) => r.forEach((c, x) => { f[y][x + 4] = c; }));
  for (let y = 28; y < 50; y++) for (const x of [5, 6, 7, 8, 9, 26, 27, 28, 29, 30]) f[y][x] = '.'; // remove arms
  rect(f, 7, 28, 3, 5, 'w'); rect(f, 26, 28, 3, 5, 'w');               // short sleeves
  line(f, 7, 33, 1, 44, 3, 't'); line(f, 28, 33, 34, 44, 3, 't');      // arms flung out
  rect(f, 0, 44, 3, 3, 't'); rect(f, 33, 44, 3, 3, 't');
  const back = copy(f);
  for (let y = 9; y < 25; y++) for (let x = 0; x < 36; x++) if ('tvkme'.includes(back[y][x]) && y < 25 && x > 8 && x < 28) back[y][x] = 'h';
  return [f, back];
}

// ---------------- AJ (9): tall, long brown hair, big smile, purple leotard ----------------
function drawAJ() {
  const g = grid(28, 60);
  ell(g, 14, 12, 11, 11, 'b'); rect(g, 3, 12, 22, 20, 'b'); ell(g, 14, 32, 11, 4, 'b');
  ell(g, 14, 14, 7, 8, 't');
  rect(g, 7, 6, 8, 3, 'b'); rect(g, 15, 6, 4, 2, 'b'); pts(g, [[7, 9], [8, 9], [19, 8], [20, 9]], 'b'); // side-parted fringe
  eyes(g, 12, 10, 16, false); pts(g, [[9, 12], [18, 12]], 'k');         // lashes level with the eyes
  rect(g, 8, 17, 2, 1, 'P'); rect(g, 18, 17, 2, 1, 'P');               // blush
  pts(g, [[10, 17], [17, 17]], 'm'); rect(g, 10, 18, 8, 1, 'm'); rect(g, 11, 18, 6, 1, 'e');
  rect(g, 11, 19, 6, 1, 'm'); rect(g, 12, 20, 4, 1, 'm');              // big smile, corners up
  rect(g, 12, 22, 4, 3, 't');
  rect(g, 7, 24, 14, 4, 'L'); rect(g, 8, 28, 12, 13, 'L'); // plain leotard, one flat colour
  rect(g, 4, 25, 3, 13, 't'); rect(g, 21, 25, 3, 13, 't');             // arms
  rect(g, 9, 41, 4, 16, 't'); rect(g, 15, 41, 4, 16, 't');             // long legs
  rect(g, 8, 57, 5, 3, 'P'); rect(g, 15, 57, 5, 3, 'P');               // ballet shoes
  return g;
}
function drawAJUp(a) {
  const g = copy(a);
  for (let y = 25; y < 38; y++) for (const x of [4, 5, 6, 21, 22, 23]) g[y][x] = y < 32 ? 'b' : '.';
  rect(g, 1, 3, 3, 22, 't'); rect(g, 24, 3, 3, 22, 't'); rect(g, 4, 24, 3, 3, 'L'); rect(g, 21, 24, 3, 3, 'L');
  return g;
}

// ---------------- L (7): small, brown pigtails, pink dress, very smiley ----------------
function drawL() {
  const g = grid(24, 44);
  ell(g, 12, 9, 9, 8, 'b'); ell(g, 2.5, 13, 2.5, 4, 'b'); ell(g, 21.5, 13, 2.5, 4, 'b');
  pts(g, [[4, 9], [19, 9]], 'r');
  ell(g, 12, 11.5, 7, 7, 't');
  rect(g, 6, 4, 12, 2, 'b'); pts(g, [[6, 6], [8, 6], [11, 6], [13, 6], [16, 6], [17, 6]], 'b');
  eyes(g, 9, 8, 14, false);
  rect(g, 6, 13, 2, 1, 'P'); rect(g, 16, 13, 2, 1, 'P');
  rect(g, 9, 14, 6, 1, 'm'); rect(g, 10, 15, 4, 1, 'm');               // smile
  rect(g, 10, 18, 4, 2, 't');
  rect(g, 7, 20, 10, 7, 'U'); pts(g, [[11, 22], [12, 22], [10, 21], [13, 21], [11, 23]], 'r'); // bodice + heart
  for (let i = 0; i < 7; i++) rect(g, 6 - Math.floor(i * 0.6), 27 + i, 12 + Math.floor(i * 0.6) * 2, 1, 'U'); // skirt
  rect(g, 2, 33, 20, 1, 'w');
  rect(g, 4, 21, 3, 8, 't'); rect(g, 17, 21, 3, 8, 't');
  rect(g, 8, 34, 3, 6, 't'); rect(g, 13, 34, 3, 6, 't');
  rect(g, 7, 40, 5, 4, 'r'); rect(g, 12, 40, 5, 4, 'r');
  return g;
}
function drawLTalk(l) { const g = copy(l); rect(g, 9, 14, 6, 1, 't'); rect(g, 10, 14, 4, 1, 'm'); rect(g, 10, 15, 4, 2, 'k'); rect(g, 11, 17, 2, 1, 'm'); return g; }
function drawLMad(l) { // brows down to the nose, mouth turned down, red cheeks
  const g = copy(l);
  rect(g, 9, 14, 6, 2, 't'); rect(g, 10, 14, 4, 1, 'm'); pts(g, [[9, 15], [14, 15]], 'm');
  pts(g, [[7, 7], [8, 7], [8, 8], [9, 8], [10, 9], [16, 7], [15, 7], [15, 8], [14, 8], [13, 9]], 'k');
  rect(g, 6, 13, 2, 1, 'r'); rect(g, 16, 13, 2, 1, 'r');
  return g;
}
function drawLTwirl(l) {
  const g = copy(l);
  for (let y = 21; y < 29; y++) for (const x of [4, 5, 6, 17, 18, 19]) g[y][x] = y < 27 ? '.' : g[y][x];
  rect(g, 3, 4, 3, 17, 't'); rect(g, 18, 4, 3, 17, 't');
  return g;
}

// ---------------- Dad: curly hair, full beard, glasses, always on his phone ----------------
function drawDad() {
  const g = grid(28, 68);
  ell(g, 14, 9, 11, 8, 'h');
  for (const x of [4, 8, 12, 16, 20, 24]) ell(g, x, 3, 2.5, 2.5, 'h');
  rect(g, 5, 14, 2, 3, 't'); rect(g, 21, 14, 2, 3, 't');
  ell(g, 14, 15, 7.5, 8.5, 't');
  for (const x of [7, 10, 13, 16, 19]) ell(g, x + 0.5, 7.5, 1.6, 1.6, 'h');
  glasses(g, 12, 7, 15);
  ell(g, 14, 21, 8.5, 6.5, 'h'); rect(g, 7, 17, 14, 2, 't');           // full beard
  rect(g, 10, 19, 8, 1, 'h');                                          // moustache
  rect(g, 11, 21, 6, 1, 'm');                                          // mouth
  rect(g, 11, 27, 6, 3, 't');
  rect(g, 4, 29, 20, 4, 'n'); rect(g, 6, 33, 16, 15, 'n');             // shirt
  pts(g, [[12, 29], [13, 30], [14, 30], [15, 29]], 'N'); for (const y of [34, 44]) set(g, 14, y, 'N');
  rect(g, 2, 30, 4, 12, 'n'); rect(g, 22, 30, 4, 12, 'n');             // sleeves
  rect(g, 5, 38, 5, 4, 'n'); rect(g, 18, 38, 5, 4, 'n');               // forearms in
  rect(g, 11, 35, 6, 8, 'k'); rect(g, 12, 36, 4, 6, 'v');              // phone
  rect(g, 9, 38, 3, 4, 't'); rect(g, 16, 38, 3, 4, 't');               // hands
  rect(g, 6, 48, 16, 2, 'k'); rect(g, 13, 48, 2, 2, 'g');              // belt
  rect(g, 6, 50, 16, 6, 'j'); rect(g, 6, 56, 7, 9, 'j'); rect(g, 15, 56, 7, 9, 'j');
  rect(g, 4, 65, 9, 3, 'k'); rect(g, 15, 65, 9, 3, 'k');
  return g;
}
function drawDadUp(dd) {
  const g = copy(dd);
  rect(g, 9, 35, 10, 8, 'n'); rect(g, 5, 38, 5, 4, 'n'); rect(g, 18, 38, 5, 4, 'n');
  rect(g, 11, 21, 6, 1, 'm'); rect(g, 12, 21, 4, 1, 'e'); rect(g, 12, 22, 4, 1, 'm'); // big smile
  for (let y = 30; y < 42; y++) for (const x of [2, 3, 4, 5]) g[y][x] = '.';
  rect(g, 0, 14, 4, 17, 'n'); rect(g, 0, 9, 4, 5, 't');                // waving arm
  rect(g, 22, 42, 3, 4, 't'); rect(g, 22, 44, 4, 6, 'k'); rect(g, 23, 45, 2, 4, 'v'); // phone down by his side
  return g;
}

// ---------------- Mom: dark hair, light brown skin, orange top, car keys (the family Uber) ----------------
function drawMom() {
  const g = grid(28, 68);
  ell(g, 14, 11, 11, 11, 'h'); rect(g, 3, 11, 22, 17, 'h'); ell(g, 14, 28, 11, 3, 'h');
  ell(g, 14, 14, 7, 9, 's');
  rect(g, 7, 4, 7, 4, 'h'); rect(g, 14, 4, 6, 3, 'h'); pts(g, [[7, 8], [8, 8], [19, 7], [20, 8]], 'h');
  eyes(g, 12, 10, 16, true);
  rect(g, 11, 19, 6, 1, 'r'); rect(g, 12, 20, 4, 1, 'r');              // lipstick smile
  set(g, 6, 19, 'g'); set(g, 21, 19, 'g');                              // earrings
  rect(g, 12, 23, 4, 3, 's');
  rect(g, 5, 26, 18, 5, 'O'); rect(g, 6, 31, 16, 15, 'O'); pts(g, [[12, 26], [13, 27], [14, 27], [15, 26], [13, 26], [14, 26]], 's');
  rect(g, 3, 27, 3, 6, 'O'); rect(g, 22, 27, 3, 6, 'O');
  rect(g, 3, 33, 3, 12, 's'); rect(g, 22, 33, 3, 12, 's'); rect(g, 3, 45, 3, 2, 's'); rect(g, 22, 45, 3, 2, 's');
  rect(g, 23, 47, 3, 3, 'y'); set(g, 24, 46, 'x'); set(g, 25, 50, 'y');  // car keys
  rect(g, 6, 46, 16, 7, 'j'); rect(g, 6, 53, 7, 12, 'j'); rect(g, 15, 53, 7, 12, 'j');
  rect(g, 5, 65, 8, 3, 'k'); rect(g, 15, 65, 8, 3, 'k');
  return g;
}


// ---------------- animation frames (same size and baseline as the base sprite) ----------------
function clear(g, x0, y0, x1, y1) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(g, x, y, '.'); }
const mirror = (g) => g.map((r) => [...r].reverse());
function dLeg(g, hip, fx, lift, gold = true) {
  line(g, hip, 59, hip + Math.round((fx - hip) * 0.4), 62, 3, 't');                 // thigh
  line(g, hip + Math.round((fx - hip) * 0.4), 63, fx, 72 - lift, 4, 'w');            // sock
  if (gold) line(g, hip + Math.round((fx - hip) * 0.5), 65, hip + Math.round((fx - hip) * 0.5) + 1, 65, 1, 'g');
  rect(g, fx - 3, 72 - lift, 6, 3, 'k');                                              // boot
}
function dArms(g, l, r) {
  clear(g, 0, 36, 7, 51); clear(g, 21, 36, 28, 51);
  line(g, 4, 36, 4 + l, 48, 3, 't'); line(g, 23, 36, 23 + r, 48, 3, 't');
}
function drawDRun(d) {
  return [[-4, 4, 0, 3], [0, 0, 0, 0], [4, -4, 3, 0]].map(([lf, rf, ll, rl]) => {
    const g = copy(d); clear(g, 0, 59, 28, 76);
    dLeg(g, 10, 10 + lf, ll); dLeg(g, 17, 17 + rf, rl);
    dArms(g, -lf / 2, -rf / 2);
    return g;
  });
}
function drawDKick(d) {
  const g = copy(d); clear(g, 0, 59, 28, 76);
  dLeg(g, 10, 9, 0);
  line(g, 17, 59, 20, 63, 3, 't'); line(g, 20, 63, 25, 66, 4, 'w'); rect(g, 23, 64, 5, 4, 'k');
  dArms(g, -3, 3);
  return g;
}
// Same leg moves with the other leg. The shirt stays as it is, so the 7 never reads backwards.
function otherLeg(g, y) { const m = mirror(g); return g.map((r, i) => (i < y ? r : m[i])); }
function drawDKnee(d) {
  const g = copy(d); clear(g, 0, 57, 28, 76); rect(g, 7, 57, 6, 2, 'w');
  dLeg(g, 10, 9, 0);
  line(g, 17, 56, 22, 53, 6, 'w'); line(g, 24, 53, 24, 57, 3, 't'); line(g, 24, 59, 23, 65, 4, 'w'); rect(g, 21, 66, 6, 3, 'k');
  dArms(g, -3, 3);
  return g;
}
function ajLegs(g, a, b) {   // a, b: [hipX, footX, footY] for each leg
  clear(g, 0, 41, 28, 60);
  for (const [hx, fx, fy] of [a, b]) { line(g, hx, 42, fx, fy, 4, 't'); rect(g, fx - 2, fy, 5, 3, 'P'); }
}
function drawAJJump(up) { const g = copy(up); ajLegs(g, [10, 3, 52], [17, 24, 52]); return g; }
function drawAJTurn(a) {
  const g = copy(a); clear(g, 14, 41, 28, 60);
  line(g, 16, 42, 20, 48, 4, 't'); line(g, 20, 48, 14, 51, 3, 't'); rect(g, 11, 50, 4, 3, 'P');  // passé
  return [g, mirror(g)];
}
function drawAJSplit(up) { const g = copy(up); ajLegs(g, [10, 1, 54], [17, 26, 54]); return g; }
function drawAJArabesque(a) {
  const g = copy(a); clear(g, 14, 41, 28, 60);
  line(g, 17, 42, 25, 38, 4, 't'); rect(g, 24, 36, 4, 3, 'P');
  return g;
}
function drawLPlie(l) {
  const g = copy(l); clear(g, 0, 34, 24, 44);
  for (const [hx, kx, fx] of [[9, 6, 8], [14, 17, 15]]) { line(g, hx, 34, kx, 38, 3, 't'); line(g, kx, 38, fx, 40, 3, 't'); rect(g, fx - 2, 40, 5, 4, 'r'); }
  return g;
}
function drawLKnee(l) {
  const g = copy(l); clear(g, 12, 34, 24, 44);
  line(g, 14, 35, 19, 33, 3, 't'); line(g, 19, 34, 19, 37, 3, 't'); rect(g, 17, 38, 5, 3, 'r');
  return g;
}
function drawLArabesque(tw) {
  const g = copy(tw); clear(g, 12, 34, 24, 44);
  line(g, 14, 35, 21, 31, 3, 't'); rect(g, 20, 29, 4, 3, 'r');
  return g;
}

// ---------------- seen from behind, running up the pitch (Dribles) ----------------
function hairOver(g, x0, y0, x1, y1, hair) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (g[y][x] !== '.') g[y][x] = hair; }
function drawDBack(d) {
  return drawDRun(d).map((g) => {
    hairOver(g, 7, 9, 21, 24, 'h'); rect(g, 10, 24, 8, 1, 'h');
    rect(g, 11, 27, 6, 3, 'w'); rect(g, 12, 27, 4, 1, 'g');               // plain collar at the back
    return g;
  });
}
function runLegs(g, y, bottom, hips, skin, shoe, lifts) {
  clear(g, 0, y, g[0].length, bottom);
  hips.forEach((x, i) => { const end = bottom - 3 - lifts[i]; rect(g, x, y, 4, end - y, skin); rect(g, x - 1, end, 5, 3, shoe); });
}
const LIFTS = [[0, 5], [0, 0], [5, 0]];
function drawAJBack(a) {
  return LIFTS.map((lifts) => {
    const g = copy(a); hairOver(g, 6, 5, 22, 23, 'b'); rect(g, 6, 22, 16, 11, 'b'); ell(g, 14, 32, 8, 4, 'b');
    runLegs(g, 41, 60, [9, 15], 't', 'P', lifts); return g;
  });
}
function drawLBack(l) {
  return LIFTS.map((lifts) => {
    const g = copy(l); hairOver(g, 5, 4, 19, 18, 'b'); rect(g, 11, 6, 1, 11, 'h'); // centre parting
    pts(g, [[11, 22], [12, 22], [10, 21], [13, 21], [11, 23]], 'U');
    runLegs(g, 34, 44, [8, 13], 't', 'r', lifts.map((n) => Math.min(3, n))); return g;
  });
}
// A made-up rival defender in red, arms out to block the way.
function drawDefender() {
  return [0, 1].map((step) => {
    const g = grid(36, 72);
    ell(g, 18, 8, 7.5, 7, 'h'); ell(g, 18, 11, 6.5, 7.5, 's'); rect(g, 12, 4, 12, 3, 'h');
    rect(g, 14, 10, 2, 2, 'k'); rect(g, 20, 10, 2, 2, 'k'); rect(g, 13, 8, 4, 1, 'h'); rect(g, 19, 8, 4, 1, 'h'); // frown
    rect(g, 15, 15, 6, 1, 'm'); rect(g, 16, 18, 4, 3, 's');
    rect(g, 9, 21, 18, 5, 'r'); rect(g, 11, 26, 14, 18, 'r'); rect(g, 16, 21, 4, 1, 'k'); rect(g, 11, 32, 14, 3, 'k'); // hooped shirt
    line(g, 9, 23, 6, 27, 5, 'r'); line(g, 26, 23, 29, 27, 5, 'r');
    line(g, 5, 29, 2, 36 - step * 2, 3, 's'); line(g, 30, 29, 33, 34 + step * 2, 3, 's');  // arms wide
    rect(g, 11, 44, 14, 6, 'k'); line(g, 14, 50, 12 - step, 54, 6, 'k'); line(g, 22, 50, 24 + step, 54, 6, 'k'); // shorts
    line(g, 12 - step, 57, 11 - step, 60, 3, 's'); line(g, 24 + step, 57, 25 + step, 60, 3, 's');
    line(g, 11 - step, 61, 10 - step, 68, 4, 'r'); line(g, 25 + step, 61, 26 + step, 68, 4, 'r');
    rect(g, 6 - step, 69, 7, 3, 'k'); rect(g, 24 + step, 69, 7, 3, 'k');
    return g;
  });
}

// ---------------- dance moves (Sigue el Baile): four big, clearly different shapes per kid ----------------
// k: where the arms and legs start, and what they are made of. Sprites are widened by PAD on both sides.
const PAD = 12;
const DANCER = {
  d: { w: 28, h: 76, sh: 30, sx: [5, 22], hip: 59, hx: [10, 17], thick: 3, shoe: 'k', sleeve: 'w', noArms: (g) => { clear(g, 0, 28, 7, 52); clear(g, 21, 28, 28, 52); } },
  aj: { w: 28, h: 60, sh: 26, sx: [6, 21], hip: 42, hx: [10, 17], thick: 4, shoe: 'P', sleeve: 'L', noArms: (g) => { for (let y = 25; y < 38; y++) for (const x of [4, 5, 6, 21, 22, 23]) g[y][x] = y < 32 ? 'b' : '.'; } },
  l: { w: 24, h: 44, sh: 22, sx: [6, 17], hip: 34, hx: [9, 14], thick: 3, shoe: 'r', sleeve: null, noArms: (g) => { for (let y = 21; y < 29; y++) for (const x of [4, 5, 6, 17, 18, 19]) if (g[y][x] === 't') g[y][x] = '.'; } },
};
// arms, legs: [[left dx, left dy], [right dx, right dy]] from the shoulder / hip; h: height of the new sprite
function drawPose(base, k, { arms, legs, h = k.h }) {
  const src = copy(base), g = grid(k.w + PAD * 2, h);
  k.noArms(src); clear(src, 0, k.hip, k.w, k.h);
  src.forEach((r, y) => r.forEach((c, x) => { if (y < h) g[y][x + PAD] = c; }));
  arms.forEach(([dx, dy], i) => {
    const x = k.sx[i] + PAD, y = k.sh, part = (f) => [x + Math.round(dx * f), y + Math.round(dy * f)];
    line(g, x, y, ...part(1), 3, 't'); if (k.sleeve) line(g, x, y, ...part(k.sleeve === 'w' ? 0.45 : 0.15), k.sleeve === 'w' ? 5 : 3, k.sleeve);
  });
  legs.forEach(([dx, dy], i) => {
    const x = k.hx[i] + PAD, y = k.hip, fx = x + dx, fy = y + dy;
    line(g, x, y, fx, fy, k.thick, 't');
    if (k.sleeve === 'w') line(g, x + Math.round(dx * 0.35), y + Math.round(dy * 0.35), fx, fy, 4, 'w'); // football socks
    const side = Math.abs(dx) > Math.abs(dy); // a leg along the floor points its toes
    if (side) rect(g, dx < 0 ? fx - 3 : fx, fy - 2, 4, 4, k.shoe); else rect(g, fx - 2, fy, 5, 3, k.shoe);
  });
  return g;
}
function drawDance(base, name) {
  const k = DANCER[name], leg = k.h - k.hip - 3, up = -Math.round(k.sh * 0.75);
  return {
    up: drawPose(base, k, { arms: [[-12, up * 0.55], [12, up * 0.55]], legs: [[-9, leg - 2], [9, leg - 2]] }),          // star jump
    down: drawPose(base, k, { arms: [[-13, 0], [13, 0]], legs: [[-16, 2], [16, 2]], h: k.hip + 4 + (k.hip % 2) }),                     // split on the floor
    left: drawPose(base, k, { arms: [[-13, -2], [7, up]], legs: [[-17, 1], [0, leg]] }),                                 // arabesque
    tap: drawPose(base, k, { arms: [[-6, up], [6, up]], legs: [[0, leg], [0, leg]] }),                                   // both arms up
  };
}

const d = drawD(), aj = drawAJ(), l = drawL(), dad = drawDad(), mom = drawMom();
const ajUp = drawAJUp(aj), lTw = drawLTwirl(l);
const DANCES = Object.entries({ d, aj, l }).flatMap(([n, base]) => Object.entries(drawDance(base, n)).map(([m, g]) => [`${n}_dance_${m}`, g]));
export const FAMILY_KEYS = {
  d: rows(d), d_siuuu: drawDSiuuu(d).map(rows), aj: rows(aj), aj_smile: rows(drawAJUp(aj)),
  l: rows(l), l_talk: rows(drawLTalk(l)), l_mad: rows(drawLMad(l)), l_twirl: rows(drawLTwirl(l)),
  dad: rows(dad), dad_phone_up: rows(drawDadUp(dad)), mom: rows(mom),
  d_run: drawDRun(d).map(rows), d_kick: rows(drawDKick(d)),
  d_kick_l: rows(otherLeg(drawDKick(d), 59)), d_knee: rows(drawDKnee(d)), d_knee_l: rows(otherLeg(drawDKnee(d), 50)), l_knee: rows(drawLKnee(l)),
  aj_jump: rows(drawAJJump(ajUp)), aj_turn: drawAJTurn(aj).map(rows), aj_split: rows(drawAJSplit(ajUp)), aj_arabesque: rows(drawAJArabesque(aj)),
  l_plie: rows(drawLPlie(l)), l_arabesque: rows(drawLArabesque(lTw)),
  d_back: drawDBack(d).map(rows), aj_back: drawAJBack(aj).map(rows), l_back: drawLBack(l).map(rows), defender: drawDefender().map(rows),
  ...Object.fromEntries(DANCES.map(([n, g]) => [n, rows(g)])),
};
const SIZE = { d: [14, 38], d_siuuu: [18, 38], aj: [14, 30], aj_smile: [14, 30], l: [12, 22], l_talk: [12, 22], l_mad: [12, 22], l_twirl: [12, 22], dad: [14, 34], dad_phone_up: [14, 34], mom: [14, 34],
  d_run: [14, 38], d_kick: [14, 38], d_kick_l: [14, 38], d_knee: [14, 38], d_knee_l: [14, 38], l_knee: [12, 22], aj_jump: [14, 30], aj_turn: [14, 30], aj_split: [14, 30], aj_arabesque: [14, 30], l_plie: [12, 22], l_arabesque: [12, 22],
  d_back: [14, 38], aj_back: [14, 30], l_back: [12, 22], defender: [18, 36],
  ...Object.fromEntries(DANCES.map(([n, g]) => [n, [g[0].length / 2, g.length / 2]])) };
const FLAT = (n) => (n.startsWith('aj') ? 'L' : ''); // AJ's leotard is never shaded
export const FAMILY = Object.fromEntries(Object.entries(FAMILY_KEYS).map(([n, r]) => [n, finishDetailed(r, ...SIZE[n], PAL, FLAT(n))]));

// The same family sprite in another outfit: palette keys swapped, then shaded and outlined again.
const dressedCache = new Map();
export function dressedSprite(name, swaps = {}) {
  if (!swaps || !Object.keys(swaps).length || !FAMILY_KEYS[name]) return FAMILY[name];
  const key = name + JSON.stringify(swaps);
  if (!dressedCache.has(key)) dressedCache.set(key, finishDetailed(FAMILY_KEYS[name], ...SIZE[name], { ...PAL, ...swaps }, FLAT(name)));
  return dressedCache.get(key);
}

// AJ in a design from Mi Taller. She tries on many, so only the latest are kept.
const designCache = new Map(), KEEP = 240;
export function designedSprite(name, design) {
  if (!name.startsWith('aj') || !FAMILY_KEYS[name]) return FAMILY[name];
  const key = name + JSON.stringify(design), old = designCache.get(key);
  if (old) return old;
  if (designCache.size >= KEEP) designCache.delete(designCache.keys().next().value);
  const rows = FAMILY_KEYS[name], on = (r) => wear(name, r, design);
  const s = finishDetailed(Array.isArray(rows[0]) ? rows.map(on) : on(rows), ...SIZE[name], { ...PAL, ...clothColors(design) }, CLOTH_KEYS);
  designCache.set(key, s); return s;
}
