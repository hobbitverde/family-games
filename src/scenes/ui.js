// Shared drawing helpers for menus.
import { W } from '../engine/screen.js';
import { drawText, wrap, textWidth } from '../engine/font.js';
import { SPRITES, drawSprite } from '../art/sprites.js';
import { dressedSprite, designedSprite } from '../art/family.js';
import { OUTFITS } from '../data/outfits.js';

export const hit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export function rect(ctx, r, fill, border) {
  if (border) { ctx.fillStyle = border; ctx.fillRect(r.x, r.y, r.w, r.h); }
  ctx.fillStyle = fill; ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
}

export function button(ctx, r, label, { fill = '#f8d84a', border = '#1a1420', color = '#1a1420' } = {}) {
  rect(ctx, r, fill, border);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(r.x + 1, r.y + r.h - 2, r.w - 2, 1);
  drawText(ctx, label, r.x + r.w / 2, r.y + Math.floor((r.h - 7) / 2), color, { align: 'center' });
}

// A choice's colour: while the right answer is showing it is green, the tapped one red, the rest grey.
export const choiceFill = (g, answer, c, normal) => (!g.reveal ? normal : c === answer ? '#7be07b' : c === g.wrong ? '#ff8a8a' : '#c8c0d0');

// A tick and a cross, 5 by 5: right and wrong never depend on colour alone.
const TICK = [[4, 0], [4, 1], [3, 2], [0, 2], [1, 3], [3, 3], [2, 4]], CROSS = [0, 1, 2, 3, 4].flatMap((i) => (i === 2 ? [[2, 2]] : [[i, i], [4 - i, i]]));
export function drawMark(ctx, good, x, y, size = 1) {
  ctx.fillStyle = '#ffffff'; for (const [mx, my] of good ? TICK : CROSS) ctx.fillRect(x + mx * size, y + my * size, size, size);
}
// The mark on top of a choice's button r, while the right answer is showing.
export function choiceMark(ctx, g, answer, c, r) {
  const good = g.reveal ? c === answer : c === g.solved;
  if (!good && !(g.reveal && c === g.wrong)) return;
  const x = Math.round(r.x + r.w / 2) - 7, y = r.y - 6;
  rect(ctx, { x, y, w: 14, h: 14 }, good ? '#1f7a3a' : '#a02838', '#ffffff');
  drawMark(ctx, good, x + 2, y + 2, 2);
}

// Speech bubble whose tail points down at (tailX, bottom).
export function bubble(ctx, text, tailX, bottom, maxChars = 22, tailTo = null) {
  const lines = text.split('\n').flatMap((l) => wrap(l, maxChars));
  const w = Math.max(...lines.map(textWidth)) + 7, h = lines.length * 9 + 5;
  let x = Math.round(Math.min(Math.max(tailX - w / 2, 2), W - w - 2)), y = bottom - h - 4;
  rect(ctx, { x, y, w, h }, '#ffffff', '#1a1420');
  ctx.fillStyle = '#1a1420'; ctx.fillRect(tailX - 1, y + h, 3, 1); ctx.fillRect(tailX, y + h + 1, 2, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(tailX, y + h - 1, 1, 2);
  lines.forEach((l, i) => drawText(ctx, l, x + 4, y + 3 + i * 9, '#1a1420'));
  if (tailTo) { ctx.fillStyle = '#ffffff'; for (let yy = bottom - 1; yy < tailTo; yy += 3) ctx.fillRect(tailX, yy, 2, 2); }
}

// Top left on every menu. The label says where it goes.
export const BACK = { x: 1, y: 2, w: 48, h: 14 };
export function backButton(ctx, label) { button(ctx, BACK, label, { fill: '#ffffff' }); }

export function drawBig(ctx, sprite, x, y, scale, opts) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(scale, scale);
  drawSprite(ctx, sprite, 0, 0, opts); ctx.restore();
}

export function centerText(ctx, str, y, color = '#fff') { drawText(ctx, str, W / 2, y, color, { align: 'center' }); }

export function speaker(ctx, x, y, muted) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y + 4, 3, 5); ctx.fillRect(x + 3, y + 3, 1, 7); ctx.fillRect(x + 4, y + 2, 1, 9); ctx.fillRect(x + 5, y + 1, 1, 11);
  if (muted) { ctx.fillStyle = '#d8384a'; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 8 + i, y + 4 + i, 1, 1); ctx.fillRect(x + 12 - i, y + 4 + i, 1, 1); } }
  else { ctx.fillRect(x + 8, y + 5, 1, 3); ctx.fillRect(x + 10, y + 3, 1, 7); }
}
export const MUTE_RECT = { x: 124, y: 0, w: 20, h: 18 };

// Top bar; the pause button sits at its left end.
export function hud(ctx, left, right) {
  ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(0, 0, W, 13);
  drawText(ctx, left, 16, 3, '#ffffff');
  if (right) drawText(ctx, right, W - 3, 3, '#f8d84a', { align: 'right' });
}

// L's top bar: stars earned and the time left as a line, no reading needed.
export function starBar(ctx, score, left) {
  ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(0, 0, W, 13);
  drawSprite(ctx, SPRITES.star, 16, 3); drawText(ctx, String(score), 26, 3, '#f8d84a');
  ctx.fillStyle = '#4a4070'; ctx.fillRect(62, 5, 78, 3);
  ctx.fillStyle = '#f28cb8'; ctx.fillRect(62, 5, Math.round(78 * left), 3);
}

// One line of help on a dark strip, readable over any background.
export function strip(ctx, text, y, color) {
  ctx.fillStyle = 'rgba(26,20,32,0.78)'; ctx.fillRect(0, y - 3, W, 13);
  drawText(ctx, text, W / 2, y, color, { align: 'center' });
}

export function bigText(ctx, str, y, color = '#f8d84a', scale = 2) {
  while (scale > 1 && textWidth(str) * scale > W - 4) scale--;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(scale, scale);
  drawText(ctx, str, 1, 1, '#1a1420', { align: 'center' });
  drawText(ctx, str, 0, 0, color, { align: 'center' }); ctx.restore();
}

// Big words with a white edge, for bright backgrounds.
export function edgedText(ctx, str, x, y, color, scale = 2) {
  while (scale > 1 && textWidth(str) * scale > W - 4) scale--;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); const d = 1 / scale;
  for (const [a, b] of [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, d], [-d, d], [d, -d]]) { ctx.save(); ctx.translate(a, b); drawText(ctx, str, 0, 0, '#ffffff', { align: 'center' }); ctx.restore(); }
  drawText(ctx, str, 0, 0, color, { align: 'center' }); ctx.restore();
}

export const PLAYER_SPRITES = {
  D: { idle: 'd', back: 'd_back', happy: 'd_siuuu', run: 'd_run', kick: 'd_kick', kick_l: 'd_kick_l', knee: 'd_knee', knee_l: 'd_knee_l', jump: 'd_siuuu', turn: 'd', split: 'd_kick', arabesque: 'd_kick', plie: 'd', dUp: 'd_dance_up', dDown: 'd_dance_down', dLeft: 'd_dance_left', dTap: 'd_dance_tap' },
  AJ: { idle: 'aj', back: 'aj_back', happy: 'aj_smile', run: 'aj', kick: 'aj_arabesque', knee: 'aj_turn', jump: 'aj_jump', turn: 'aj_turn', split: 'aj_split', arabesque: 'aj_arabesque', plie: 'aj_turn', dUp: 'aj_dance_up', dDown: 'aj_dance_down', dLeft: 'aj_dance_left', dTap: 'aj_dance_tap' },
  L: { idle: 'l', back: 'l_back', happy: 'l_twirl', run: 'l', kick: 'l_arabesque', knee: 'l_knee', jump: 'l_twirl', turn: 'l_twirl', split: 'l_plie', arabesque: 'l_arabesque', plie: 'l_plie', dUp: 'l_dance_up', dDown: 'l_dance_down', dLeft: 'l_dance_left', dTap: 'l_dance_tap' },
};

// A kid's sprite in the outfit they picked (if they've unlocked it). name: a sprite of that kid, or 'idle'/'happy'.
export function outfitSprite(app, player, name = 'idle') {
  const sprite = PLAYER_SPRITES[player] && PLAYER_SPRITES[player][name] ? PLAYER_SPRITES[player][name] : name;
  const prog = app && app.progress, id = prog && prog.outfit(player);
  const o = id && prog.unlockedOutfits(player).find((x) => x.id === id);
  return o && o.design ? designedSprite(sprite, o.design) : dressedSprite(sprite, o ? o.swaps : {});
}
