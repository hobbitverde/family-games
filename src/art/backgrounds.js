// Scene backgrounds in the 16-bit style. Drawn in half-pixel units (288 x 512) for extra detail.
// t is the scene's own clock, so animation stops when the game is paused.
import { still } from '../core/motion.js';
const W2 = 288, H2 = 512;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function fine(ctx, fn) { ctx.save(); ctx.scale(0.5, 0.5); fn(); ctx.restore(); }

// Static parts of a background are painted once into an offscreen canvas and reused every frame.
const layers = new Map();
function layer(ctx, key, paint) {
  if (typeof document === 'undefined') { paint(ctx); return; }
  let c = layers.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = W2; c.height = H2; paint(c.getContext('2d')); layers.set(key, c); }
  ctx.drawImage(c, 0, 0);
}

// Vertical gradient in 2px bands with a light checker dither between bands.
export function gradient(ctx, y0, y1, top, bot, w = W2) {
  const a = hex(top), b = hex(bot);
  for (let y = y0; y < y1; y += 2) {
    const c = mix(a, b, (y - y0) / Math.max(1, y1 - y0));
    ctx.fillStyle = rgb(c); ctx.fillRect(0, y, w, 2);
    if ((y >> 1) % 2) { ctx.fillStyle = rgb(mix(c, [255, 255, 255], 0.05)); for (let x = (y >> 1) % 4; x < w; x += 4) ctx.fillRect(x, y, 2, 2); }
  }
}
function disc(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function cloud(ctx, cx, cy, s) {
  const puffs = [[0, 0, 14], [16, -6, 16], [34, 0, 13], [18, 6, 14]];
  for (const [dx, dy, r] of puffs) disc(ctx, cx + dx * s, cy + dy * s + 3, r * s, '#c9dcef');
  for (const [dx, dy, r] of puffs) disc(ctx, cx + dx * s, cy + dy * s, r * s - 1, '#ffffff');
}
function sun(ctx, x, y) {
  for (let r = 44; r > 0; r -= 4) disc(ctx, x, y, r, `rgba(255,236,140,${0.05 + (44 - r) / 300})`);
  disc(ctx, x, y, 16, '#fff6c8');
}
function hills(ctx, y, amp, freq, color, phase = 0) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H2);
  for (let x = 0; x <= W2; x += 8) ctx.lineTo(x, y + Math.sin(x / freq + phase) * amp);
  ctx.lineTo(W2, H2); ctx.fill();
}
function grass(ctx, y0, y1, base = '#4fae46') {
  ctx.fillStyle = base; ctx.fillRect(0, y0, W2, y1 - y0);
  for (let i = 0; i < 160; i++) { const x = (i * 97) % W2, y = y0 + 4 + ((i * 53) % (y1 - y0 - 8)); ctx.fillStyle = i % 3 ? '#3f9638' : '#6cc45a'; ctx.fillRect(x, y, 2, 3); }
}

const STREET_UP = 136;
// The house and the road are at the back; the grass in front is where the kids stand.
export function drawHomeBg(ctx, t) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'home-sky', (ctx) => {
    gradient(ctx, 0, 230, '#3d7fd6', '#bfe6ff');
    sun(ctx, 240, 116);
    });
    cloud(ctx, ((t / 45) % 380) - 60, 106, 1); cloud(ctx, ((t / 70 + 160) % 380) - 60, 70, 0.8); cloud(ctx, ((t / 90 + 290) % 380) - 60, 136, 0.7);
    layer(ctx, 'home-front', (ctx) => {
    ctx.save(); ctx.translate(0, -STREET_UP);
    hills(ctx, 300, 14, 40, '#6aa8a0'); hills(ctx, 330, 9, 26, '#4f9a4f', 1);
    // house: roof tiles, bricks, lit windows, door
    ctx.fillStyle = '#f1dcb6'; ctx.fillRect(28, 244, 88, 112);
    ctx.fillStyle = '#e0c597'; for (let y = 248; y < 356; y += 8) for (let x = 28 + ((y / 8) % 2) * 6; x < 116; x += 12) ctx.fillRect(x, y, Math.min(10, 116 - x), 1);
    ctx.fillStyle = '#c9b089'; ctx.fillRect(108, 244, 8, 112);
    for (let i = 0; i < 34; i++) { ctx.fillStyle = i % 4 < 2 ? '#c8323f' : '#a8262f'; ctx.fillRect(20 + i, 244 - i, 104 - i * 2, 1); }
    ctx.fillStyle = '#7e1a24'; for (let i = 4; i < 34; i += 6) ctx.fillRect(20 + i, 244 - i, 104 - i * 2, 1);
    for (const wx of [36, 88]) {
      ctx.fillStyle = '#5a3a26'; ctx.fillRect(wx - 2, 258, 24, 24); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(wx, 260, 20, 20);
      ctx.fillStyle = '#fff8d8'; ctx.fillRect(wx + 2, 262, 6, 6); ctx.fillStyle = '#5a3a26'; ctx.fillRect(wx + 9, 260, 2, 20); ctx.fillRect(wx, 269, 20, 2);
    }
    ctx.fillStyle = '#5a3a26'; ctx.fillRect(58, 306, 26, 50); ctx.fillStyle = '#7a4c2c'; ctx.fillRect(60, 308, 22, 48); ctx.fillStyle = '#f8d84a'; ctx.fillRect(76, 332, 3, 3);
    // road
    ctx.fillStyle = '#7d7d8a'; ctx.fillRect(0, 356, W2, 44); ctx.fillStyle = '#6a6a76'; ctx.fillRect(0, 356, W2, 4); ctx.fillRect(0, 396, W2, 4);
    ctx.fillStyle = '#f4f4f0'; for (let x = 4; x < W2; x += 32) ctx.fillRect(x, 376, 16, 2);
    ctx.restore();
    grass(ctx, 400 - STREET_UP, 388); grass(ctx, 388, H2);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#ffd0e4' : '#fff6a0'; ctx.fillRect((i * 71) % W2, 440 + (i * 37) % 60, 2, 2); }
    });
  });
}

// ---- game and menu backgrounds (all in the 288 x 512 fine grid) ----
const rng = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function stripes(ctx, y0, y1, h, a, b) { for (let y = y0; y < y1; y += h) { ctx.fillStyle = ((y - y0) / h) % 2 ? b : a; ctx.fillRect(0, y, W2, Math.min(h, y1 - y)); } }
function speckle(ctx, y0, y1, n, colors, size = 2) {
  for (let i = 0; i < n; i++) { ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(Math.floor(rng(i) * W2), y0 + Math.floor(rng(i + 999) * (y1 - y0)), size, size); }
}

// The 'D' below the penalty box, in fine units; its lowest dot must stay above the hint text at logical y 160.
export const PEN_ARC = { cx: 143, cy: 301, rx: 36, ry: 14 };

// D's penalty: stadium with a waving crowd, floodlights and a striped pitch.
export function drawStadium(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'stadium-back', (ctx) => {
    gradient(ctx, 0, 40, '#2f6fc8', '#8fd0f4');
    for (const x of [18, 270]) { ctx.fillStyle = '#5a5a66'; ctx.fillRect(x - 1, 4, 3, 36); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 6, 2, 13, 6); ctx.fillStyle = 'rgba(255,246,200,0.25)'; ctx.fillRect(x - 9, 0, 19, 10); }
    ctx.fillStyle = '#3c3450'; ctx.fillRect(0, 36, W2, 24);
    });
    const shirts = ['#f4f4f0', '#f8d84a', '#d8384a', '#9ad8f8', '#ffffff', '#c8c8d0'];
    for (let row = 0; row < 3; row++) for (let x = (row % 2) * 3; x < W2; x += 6) {
      const i = row * 97 + x, wave = Math.floor(t / 260 + x / 24) % 6 === row * 2 ? -2 : 0;
      const y = 38 + row * 7 + wave;
      ctx.fillStyle = ['#c08a5a', '#8a5a3a', '#e0b090'][i % 3]; ctx.fillRect(x + 1, y, 3, 3);
      ctx.fillStyle = shirts[i % shirts.length]; ctx.fillRect(x, y + 3, 5, 3);
    }
    layer(ctx, 'stadium-front', (ctx) => {
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(0, 58, W2, 2); // ad board edge
    stripes(ctx, 60, H2, 24, '#4fb04a', '#46a042');
    speckle(ctx, 60, H2, 220, ['#3f9638', '#5cc052']);
    ctx.fillStyle = 'rgba(0,0,0,0.06)'; ctx.fillRect(0, 60, W2, 30); // stand shadow on grass
    ctx.fillStyle = '#f4f4f0';
    ctx.fillRect(8, 180, W2 - 16, 2); ctx.fillRect(8, 180, 2, 120); ctx.fillRect(W2 - 10, 180, 2, 120); ctx.fillRect(8, 300, W2 - 16, 2);
    ctx.fillRect(142, 408, 4, 4); // penalty spot
    for (let a = 0.15; a < 0.86; a += 0.03) ctx.fillRect(Math.round(PEN_ARC.cx + Math.cos(a * Math.PI) * PEN_ARC.rx), Math.round(PEN_ARC.cy + Math.sin(a * Math.PI) * PEN_ARC.ry), 2, 2); // the D
    });
  });
}

// D's math sprint: night stadium track.
// The pitch seen from behind the player. scroll: screen pixels run so far.
export function drawPitch(ctx, scroll = 0, t = 0) {
  t = still(t);
  fine(ctx, () => {
    const s = scroll * 2, band = 56;
    for (let y = -band * 2 + (s % (band * 2)), i = 0; y < H2; y += band, i++) { ctx.fillStyle = i % 2 ? '#46a042' : '#4fb04a'; ctx.fillRect(0, y, W2, band); }
    for (let i = 0; i < 90; i++) { const y = (rng(i + 3) * H2 + s) % H2; ctx.fillStyle = i % 2 ? '#3f9638' : '#5cc052'; ctx.fillRect(Math.floor(rng(i) * W2), Math.floor(y), 2, 4); }
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(20, 0, 3, H2); ctx.fillRect(W2 - 23, 0, 3, H2); // touchlines
    // fans along both sides
    ctx.fillStyle = '#3c3450'; ctx.fillRect(0, 0, 14, H2); ctx.fillRect(W2 - 14, 0, 14, H2);
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(14, 0, 2, H2); ctx.fillRect(W2 - 16, 0, 2, H2);
    const shirts = ['#f4f4f0', '#f8d84a', '#d8384a', '#9ad8f8', '#ffffff', '#c8c8d0'], skins = ['#c08a5a', '#8a5a3a', '#e0b090'];
    const first = Math.floor(s / 12);
    for (let r = -1; r < H2 / 12 + 1; r++) for (const side of [2, 8, W2 - 13, W2 - 7]) {
      const id = r - first + 100000, k = Math.floor(rng((id % 997) + side) * 1000), hop = Math.floor(t / 220 + k) % 5 === 0 ? -2 : 0;
      const y = r * 12 + (s % 12) + (side % 4) + hop;
      ctx.fillStyle = skins[k % 3]; ctx.fillRect(side + 1, y, 3, 3); ctx.fillStyle = shirts[k % 6]; ctx.fillRect(side, y + 3, 5, 5);
    }
  });
}
// The neighbourhood cancha at dusk: city lights, a fence and a concrete court. Dark enough for the ball to stand out.
export const CANCHA_Y = 232;             // where the feet stand, in game pixels
export function drawCancha(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'cancha', (ctx) => {
      gradient(ctx, 0, 380, '#1c2450', '#c8607a');
      for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 3 ? '#8a8ac0' : '#ffffff'; ctx.fillRect(Math.floor(rng(i) * W2), 30 + Math.floor(rng(i + 50) * 150), 2, 2); }
      for (const [n, base, w, min, extra, color, light] of [[0, 380, 30, 60, 70, '#4a3a6a', '#8a6a90'], [40, 380, 38, 24, 60, '#2e2650', '#f8d88a']]) {
        for (let i = 0; i * w < W2; i++) {
          const h = min + Math.floor(rng(i + n) * extra), x = i * w;
          ctx.fillStyle = color; ctx.fillRect(x, base - h, w - 2, h);
          ctx.fillStyle = light;
          for (let y = base - h + 6; y < base - 8; y += 10) for (let xx = x + 5; xx < x + w - 8; xx += 9) if (rng(xx * 7 + y + n) > 0.62) ctx.fillRect(xx, y, 3, 4);
        }
      }
      ctx.fillStyle = '#1f3238'; ctx.fillRect(0, 380, W2, 36);   // hedge behind the fence
      for (let i = 0; i < 26; i++) disc(ctx, i * 12, 380 + (i % 3) * 2, 9, '#1f3238');
      speckle(ctx, 376, 408, 90, ['#2c464a', '#18282e']);
      ctx.fillStyle = 'rgba(200,200,220,0.22)';   // wire fence
      for (let y = 330; y < 412; y += 6) for (let x = (y / 6) % 2 ? 0 : 3; x < W2; x += 6) ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = '#7a7a90'; ctx.fillRect(0, 328, W2, 2); for (let x = 20; x < W2; x += 62) ctx.fillRect(x, 328, 3, 84);
      ctx.fillStyle = '#5a4a6a'; ctx.fillRect(0, 408, W2, 8); ctx.fillStyle = '#8a7a9a'; ctx.fillRect(0, 408, W2, 2);
      ctx.fillStyle = '#4a6a72'; ctx.fillRect(0, 416, W2, H2 - 416);
      speckle(ctx, 416, H2, 200, ['#42606a', '#547880']);
      ctx.fillStyle = '#d8e4e4'; ctx.fillRect(0, 484, W2, 3); // painted line
    });
    for (const x of [16, 272]) {                  // floodlights
      ctx.fillStyle = '#3a3a4e'; ctx.fillRect(x - 1, 250, 3, 160);
      ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 8, 244, 17, 7);
      ctx.fillStyle = `rgba(255,246,200,${Math.floor(t / 90) % 37 === 0 ? 0.1 : 0.2})`; ctx.fillRect(x - 12, 240, 25, 15);
    }
  });
}
export function drawTrack(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'track-sky', (ctx) => {
    gradient(ctx, 0, H2, '#1a1a34', '#2a2448');
    });
    for (let i = 0; i < 40; i++) { if ((Math.floor(t / 600) + i) % 7 === 0) continue; ctx.fillStyle = i % 3 ? '#8a8ab0' : '#ffffff'; ctx.fillRect(Math.floor(rng(i) * W2), 150 + Math.floor(rng(i + 7) * 340), 2, 2); }
    layer(ctx, 'track-front', (ctx) => {
    ctx.fillStyle = '#2f8a3a'; ctx.fillRect(0, 26, W2, 6); ctx.fillRect(0, 124, W2, 6);
    ctx.fillStyle = '#c4553e'; ctx.fillRect(0, 32, W2, 92);
    speckle(ctx, 32, 124, 260, ['#b04a36', '#d46a50']);
    ctx.fillStyle = '#f4f4f0'; for (let y = 32; y <= 124; y += 30) ctx.fillRect(0, y, W2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, 32, W2, 10);
    });
  });
}

// AJ's beam: gym hall with windows, banners, mats and the beam itself.
export function drawGym(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'gym-back', (ctx) => {
    gradient(ctx, 0, 420, '#4a2468', '#6e3c8e');
    for (let x = 0; x < W2; x += 48) { ctx.fillStyle = '#7a4a9a'; ctx.fillRect(x, 28, 24, 300); ctx.fillStyle = '#86569f'; ctx.fillRect(x, 28, 4, 300); }
    for (const wx of [28, 124, 220]) { ctx.fillStyle = '#2a1840'; ctx.fillRect(wx - 2, 278, 44, 60); ctx.fillStyle = '#8fd0f4'; ctx.fillRect(wx, 280, 40, 56); ctx.fillStyle = '#c8ecff'; ctx.fillRect(wx + 2, 282, 10, 20); ctx.fillStyle = '#2a1840'; ctx.fillRect(wx + 19, 280, 2, 56); }
    });
    const flags = ['#f28cb8', '#f8d84a', '#9ad8f8', '#4cad4c'];
    for (let i = 0; i < 12; i++) { const x = 6 + i * 24, sway = Math.round(Math.sin(t / 500 + i) * 1); ctx.fillStyle = flags[i % 4]; ctx.beginPath(); ctx.moveTo(x, 252); ctx.lineTo(x + 18, 252); ctx.lineTo(x + 9 + sway, 268); ctx.fill(); }
    layer(ctx, 'gym-front', (ctx) => {
    ctx.fillStyle = '#e0d0f0'; ctx.fillRect(0, 250, W2, 2);
    ctx.fillStyle = '#2e4690'; ctx.fillRect(0, 420, W2, H2 - 420);
    stripes(ctx, 424, H2, 22, '#3c56a6', '#3550a0');
    ctx.fillStyle = '#5a76c6'; ctx.fillRect(0, 420, W2, 4);
    // beam (logical y 186, 5 tall) with shading and padded legs
    ctx.fillStyle = 'rgba(16,16,40,0.35)'; ctx.fillRect(16, 432, W2 - 32, 6);
    ctx.fillStyle = '#7a7a86'; ctx.fillRect(32, 382, 6, 40); ctx.fillRect(W2 - 38, 382, 6, 40);
    ctx.fillStyle = '#a8a8b4'; ctx.fillRect(32, 382, 2, 40); ctx.fillRect(W2 - 38, 382, 2, 40);
    ctx.fillStyle = '#5a5a66'; ctx.fillRect(24, 418, 22, 4); ctx.fillRect(W2 - 46, 418, 22, 4);
    ctx.fillStyle = '#c8a06a'; ctx.fillRect(12, 372, W2 - 24, 10);
    ctx.fillStyle = '#f4dcaa'; ctx.fillRect(12, 372, W2 - 24, 3);
    ctx.fillStyle = '#a07a4a'; ctx.fillRect(12, 380, W2 - 24, 2);
    });
  });
}

// AJ's homework: chalkboard with chalk smudges, wooden frame, classroom floor.
export function drawChalkboard(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'chalk', (ctx) => {
    gradient(ctx, 0, 460, '#2e6250', '#244e40');
    for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(Math.floor(rng(i) * W2), 60 + Math.floor(rng(i + 3) * 380), 20 + Math.floor(rng(i + 5) * 40), 3); }
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; // faint old chalk doodles
    for (const [x, y] of [[20, 420], [240, 400], [250, 70]]) { ctx.fillRect(x, y, 14, 2); ctx.fillRect(x + 6, y - 6, 2, 14); }
    ctx.fillStyle = '#6a4220'; ctx.fillRect(0, 24, W2, 8);
    ctx.fillStyle = '#a8703c'; ctx.fillRect(0, 26, W2, 4);
    ctx.fillStyle = '#c88a50'; ctx.fillRect(0, 26, W2, 1);
    ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 444, W2, 10); ctx.fillStyle = '#c88a50'; ctx.fillRect(0, 444, W2, 2);
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(200, 438, 14, 6); ctx.fillStyle = '#f28cb8'; ctx.fillRect(220, 439, 10, 5);
    ctx.fillStyle = '#b98a5a'; ctx.fillRect(0, 454, W2, H2 - 454);
    for (let y = 454; y < H2; y += 12) { ctx.fillStyle = '#a07648'; ctx.fillRect(0, y, W2, 2); for (let x = (y / 12 % 2) * 40; x < W2; x += 80) ctx.fillRect(x, y, 2, 12); }
    });
  });
}

// L's ballet: theatre stage with folded curtains, valance, footlights and a soft spotlight.
export function drawStage(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'stage-back', (ctx) => {
    gradient(ctx, 0, 400, '#141430', '#2c2450');
    });
    const pulse = 0.10 + 0.03 * Math.sin(t / 400);
    ctx.fillStyle = `rgba(255,236,150,${pulse.toFixed(3)})`;
    for (let i = 0; i < 80; i++) ctx.fillRect(W2 / 2 - 20 - i, 110 + i * 3.6, 40 + i * 2, 4);
    layer(ctx, 'stage-front', (ctx) => {
    for (const side of [0, W2 - 34]) for (let x = 0; x < 34; x += 2) {
      const fold = Math.sin((x / 34) * Math.PI * 3);
      ctx.fillStyle = fold > 0.5 ? '#e8505e' : fold > -0.2 ? '#d03a4a' : '#9a2434';
      ctx.fillRect(side + x, 0, 2, 400 - (side ? x : 34 - x) * 0.6);
    }
    for (let x = 0; x < W2; x += 2) { const f = Math.sin(x / 9); ctx.fillStyle = f > 0.3 ? '#e04a58' : f > -0.3 ? '#c83446' : '#982232'; ctx.fillRect(x, 0, 2, 22 + Math.round(Math.abs(Math.sin(x / 18)) * 6)); }
    ctx.fillStyle = '#f8d84a'; ctx.fillRect(0, 26, W2, 2);
    ctx.fillStyle = '#7a4a26'; ctx.fillRect(0, 400, W2, H2 - 400);
    for (let y = 404; y < H2; y += 16) { ctx.fillStyle = '#9a6234'; ctx.fillRect(0, y, W2, 2); ctx.fillStyle = '#6a3e1e'; for (let x = (y / 16 % 2) * 48; x < W2; x += 96) ctx.fillRect(x, y + 2, 2, 14); }
    ctx.fillStyle = '#b07a44'; ctx.fillRect(0, 400, W2, 4);
    for (let x = 18; x < W2; x += 36) { ctx.fillStyle = 'rgba(255,236,150,0.5)'; ctx.fillRect(x - 4, 398, 10, 2); ctx.fillStyle = '#fff6c8'; ctx.fillRect(x - 1, 400, 4, 3); }
    });
  });
}

// L's counting: bright playroom with heart-and-dot wallpaper, shelf, rug and floor.
export function drawPlayroom(ctx, t = 0) {
  t = still(t);
  fine(ctx, () => {
    layer(ctx, 'playroom', (ctx) => {
    gradient(ctx, 0, 470, '#fff0f6', '#ffe0ec');
    for (let y = 36; y < 470; y += 32) for (let x = ((y / 32) % 2) * 16 + 8; x < W2; x += 32) {
      if ((x + y) % 64 === 8) { ctx.fillStyle = '#ffc4da'; ctx.fillRect(x, y + 1, 3, 3); ctx.fillRect(x + 4, y + 1, 3, 3); ctx.fillRect(x + 1, y + 4, 5, 2); ctx.fillRect(x + 2, y + 6, 3, 1); }
      else { ctx.fillStyle = '#ffd6e6'; ctx.fillRect(x + 2, y + 2, 4, 4); }
    }
    ctx.fillStyle = '#f2b8cc'; ctx.fillRect(0, 466, W2, 4);
    ctx.fillStyle = '#e8c49a'; ctx.fillRect(0, 470, W2, H2 - 470);
    for (let y = 476; y < H2; y += 10) { ctx.fillStyle = '#d8b088'; ctx.fillRect(0, y, W2, 2); }
    ctx.fillStyle = '#b48ae0'; ctx.fillRect(30, 482, 150, 24); ctx.fillStyle = '#c8a4f0'; ctx.fillRect(34, 486, 142, 16);
    ctx.fillStyle = '#ffe070'; for (let x = 40; x < 172; x += 16) ctx.fillRect(x, 492, 6, 4);
    });
  });
}

// Menus: a deep gradient from the kid's colour with soft diagonal stripes and slow floating motes.
export function drawMenuBg(ctx, t = 0, color = '#20203a') {
  t = still(t);
  const c = hex(color), top = rgb(mix(c, [255, 255, 255], 0.12)), bot = rgb(mix(c, [0, 0, 16], 0.45));
  const toHex = (s) => '#' + s.match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join('');
  fine(ctx, () => {
    layer(ctx, 'menu' + color, (ctx) => {
    gradient(ctx, 0, H2, toHex(top), toHex(bot));
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let k = -H2; k < W2; k += 32) for (let y = 0; y < H2; y += 4) ctx.fillRect(k + y / 2, y, 12, 4);
    });
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(rng(i) * W2), y = ((Math.floor(rng(i + 40) * H2) - t / (30 + i * 3)) % H2 + H2) % H2;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.35)' : 'rgba(248,216,74,0.35)'; ctx.fillRect(x, Math.floor(y), 2, 2);
    }
  });
}

// AJ's dance studio: mirrors, a barre and a floor of lights. gold: the player's turn, else blue.
export const STUDIO_Y = 214;
export function drawStudio(ctx, t = 0, gold = false) {
  t = still(t);
  const rgbLight = gold ? '248,216,74' : '90,170,248';
  fine(ctx, () => {
    layer(ctx, 'studio', (ctx) => {
      gradient(ctx, 0, 392, '#1d2a4a', '#3a5a78');
      for (let i = 0; i < 3; i++) { // mirrors
        const x = 12 + i * 90; ctx.fillStyle = '#16203a'; ctx.fillRect(x, 60, 84, 300); ctx.fillStyle = '#4a7090'; ctx.fillRect(x + 3, 63, 78, 294);
        for (let y = 63; y < 357; y += 2) { ctx.fillStyle = `rgba(20,30,60,${(0.45 - (y - 63) / 900).toFixed(3)})`; ctx.fillRect(x + 3, y, 78, 2); }
        ctx.fillStyle = 'rgba(255,255,255,0.07)'; for (let k = 0; k < 40; k++) { ctx.fillRect(x + 50 - k, 80 + k * 4, 12, 4); ctx.fillRect(x + 70 - k, 90 + k * 4, 4, 4); }
      }
      ctx.fillStyle = '#0f1830'; ctx.fillRect(0, 288, W2, 8); ctx.fillStyle = '#c08a52'; ctx.fillRect(0, 286, W2, 5); ctx.fillStyle = '#e2b078'; ctx.fillRect(0, 286, W2, 2); // barre
      ctx.fillStyle = '#16203a'; ctx.fillRect(0, 384, W2, 8);
      ctx.fillStyle = '#1a2036'; ctx.fillRect(0, 392, W2, H2 - 392);
    });
    // floor of lights, wider towards the front
    const beat = Math.floor(t / 430), rowsY = [392, 408, 430, 460, 512];
    for (let r = 0; r < 4; r++) for (let c = -4; c < 4; c++) {
      const y0 = rowsY[r], y1 = rowsY[r + 1], w0 = 46 + r * 14, w1 = 46 + (r + 1) * 14, on = (r * 3 + c * 5 + beat * 2 + 64) % 7 < 2;
      ctx.fillStyle = on ? `rgba(${rgbLight},0.55)` : (r + c + 8) % 2 ? '#2c3a5c' : '#24304e';
      ctx.beginPath(); ctx.moveTo(144 + c * w0 + 1, y0 + 1); ctx.lineTo(144 + (c + 1) * w0 - 1, y0 + 1); ctx.lineTo(144 + (c + 1) * w1 - 1, y1 - 1); ctx.lineTo(144 + c * w1 + 1, y1 - 1); ctx.fill();
    }
    // the spotlight
    const a = 0.13 + 0.03 * Math.sin(t / 300);
    ctx.fillStyle = `rgba(${rgbLight},${a.toFixed(3)})`; ctx.beginPath(); ctx.moveTo(120, 26); ctx.lineTo(168, 26); ctx.lineTo(244, 432); ctx.lineTo(44, 432); ctx.fill();
    ctx.fillStyle = `rgba(${rgbLight},0.3)`; ctx.beginPath(); ctx.ellipse(144, 430, 100, 16, 0, 0, Math.PI * 2); ctx.fill();
  });
}

// Mi Taller: a sunny sewing room, with the round stand AJ poses on.
export const TALLER_Y = 140;
export function drawTaller(ctx) {
  fine(ctx, () => {
    layer(ctx, 'taller', (ctx) => {
      gradient(ctx, 0, 262, '#ffe9d6', '#ffd3cf');
      for (let x = 0; x < W2; x += 24) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, 0, 10, 262); }
      ctx.fillStyle = '#f7b7bd'; ctx.fillRect(0, 256, W2, 6);
      // shelf with rolls of cloth
      ctx.fillStyle = '#a8703f'; ctx.fillRect(8, 128, 70, 5); ctx.fillStyle = '#7d4f2a'; ctx.fillRect(8, 133, 70, 2);
      ['#6ab8f0', '#f8d84a', '#9b4fd6', '#8ee0b8', '#d8384a'].forEach((c, i) => { const h = 34 + (i * 7) % 16; ctx.fillStyle = c; ctx.fillRect(12 + i * 13, 128 - h, 11, h); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(13 + i * 13, 128 - h, 3, h); });
      // sewing machine on its table
      ctx.fillStyle = '#a8703f'; ctx.fillRect(6, 218, 74, 6); ctx.fillStyle = '#7d4f2a'; ctx.fillRect(12, 224, 5, 42); ctx.fillRect(68, 224, 5, 42);
      ctx.fillStyle = '#3a3448'; ctx.fillRect(16, 210, 54, 8); ctx.fillRect(52, 182, 16, 28); ctx.fillRect(18, 178, 50, 13); ctx.fillRect(18, 190, 11, 10); ctx.fillStyle = '#c8c0d0'; ctx.fillRect(22, 200, 2, 10);
      ctx.fillStyle = '#e2b33a'; ctx.fillRect(30, 182, 20, 3); ctx.fillRect(68, 184, 5, 11); ctx.fillStyle = '#d8384a'; ctx.fillRect(56, 170, 8, 8);
      // floor and stand
      ctx.fillStyle = '#d99a72'; ctx.fillRect(0, 262, W2, H2 - 262); ctx.fillStyle = '#c98a62'; for (let y = 272; y < H2; y += 12) ctx.fillRect(0, y, W2, 2);
      ctx.fillStyle = '#b04a78'; ctx.beginPath(); ctx.ellipse(144, 284, 62, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f28cb8'; ctx.beginPath(); ctx.ellipse(144, 278, 62, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb6d2'; ctx.beginPath(); ctx.ellipse(144, 277, 52, 8, 0, 0, Math.PI * 2); ctx.fill();
    });
  });
}
