// Home: the kids stand in front, each on a big button that opens their games. Mom and Dad are by the house.
// Until somebody has played, a hand shows where to tap and nothing else asks for attention.
import { W, H } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { SPRITES, drawSprite } from '../art/sprites.js';
import { T } from '../data/text.js';
import { GAMES, gameById } from '../games/index.js';
import { hit, button, bubble, drawBig, speaker, strip, MUTE_RECT, outfitSprite } from './ui.js';
import { openGame } from './start.js';
import { drawHomeBg } from '../art/backgrounds.js';
import { drawShadow, breath } from '../art/fx.js';

export const L_LINES = [
  '¡Quiubo! Wanna jugar?',
  '¡Abrazo de oso para todos!',
  'D always gana... ¡no se vale!',
  'AJ, ¡ándale, teach me el split!',
  '¡Te quiero un chorro!',
  'Ma, ¿vamos al park? ¡Porfis!',
  'I can count hasta 100, ¿a poco no?',
  '¡Ballet está bien padre!',
  'Pa, ¡ya deja el phone!',
  '¿Nos echamos otra?',
  '¡Yo qué sé!',
];
export const D_LINES = ['¡Guomperiguomguomp!']; // D's own word for "no me importa"
export const AJ_LINES = ['¿Puedo un dulce?'];
export const DAD_LINES = ['Ahorita… ok, ¿qué pasó?', 'Ahorita voy, one more email.', '¡Ámonos, familia!'];
export const MOM_LINES = ['Beep beep! ¿A dónde los llevo?', '¡Súbanse, que ya llegó su Uber!', 'Practice at 5, ¡córranle!'];

const KID_LINES = { D: D_LINES, AJ: AJ_LINES };
// Who speaks up when it is quiet: mostly L, now and then D or AJ.
export const pickSpeaker = (rng = Math.random) => { const r = rng(); return r < 0.2 ? 'D' : r < 0.4 ? 'AJ' : 'L'; };

export function pickLine(lines, rng = Math.random, prev = null) {
  let l;
  do { l = lines[Math.floor(rng() * lines.length)]; } while (l === prev && lines.length > 1);
  return l;
}

// Today's challenge, once somebody has played. Tapping it opens that game.
export const RETO_BOX = { x: 8, y: 19, w: 128, h: 24 };
export const retoTitle = (c) => `${T.reto}: ${T['ts_' + c.gameId] || T[gameById(c.gameId).titleKey]}`;

export const BASE = 206, KID_SCALE = 2;                 // where the kids stand
export const STREET = 113, HINT_Y = 116;                // where Mom and Dad stand; the line that says what to do
export const KID_BUBBLE = 126, PARENT_BUBBLE = 74;      // lowest point of a speech bubble
export const PEOPLE = [
  { id: 'dad', cx: 93 }, { id: 'mom', cx: 115 },
  { id: 'D', sprite: 'd', cx: 25 }, { id: 'AJ', sprite: 'aj', cx: 72 }, { id: 'L', sprite: 'l', cx: 119 },
];
const KIDS = PEOPLE.filter((p) => p.sprite);
const scaleOf = (p) => (p.sprite ? KID_SCALE : 1), feetOf = (p) => (p.sprite ? BASE : STREET);
const sizeOf = (p) => { const s = SPRITES[p.sprite || p.id], k = scaleOf(p); return { w: s.w * k, h: s.h * k }; };
const headOf = (p) => feetOf(p) - sizeOf(p).h;
export const kidButton = (p) => ({ x: p.cx - 22, y: BASE, w: 44, h: 27 });
// each kid's games, as the same pictures their menu has, on a dark band so that every colour shows
export const gamesOfKid = (kid) => GAMES.filter((g) => g.kid === kid);
export const BAND = { y: 15, h: 11 }, ICON_MAX = 9.5; // inside the button
function drawGames(ctx, kid, b) {
  const list = gamesOfKid(kid), step = (b.w - 2) / list.length;
  ctx.fillStyle = '#34304e'; ctx.fillRect(b.x + 1, b.y + BAND.y, b.w - 2, BAND.h);
  list.forEach((g, i) => {
    const s = SPRITES[g.icon], k = Math.min(1, ICON_MAX / Math.max(s.w, s.h));
    ctx.save(); ctx.translate(b.x + 1 + (i + 0.5) * step - s.w * k / 2, b.y + BAND.y + (BAND.h - s.h * k) / 2); // not rounded: they sit evenly
    if (k < 1) ctx.scale(k, k);
    drawSprite(ctx, s, 0, 0); ctx.restore();
  });
}
// touch area: a parent's body; for a kid the whole column, button included
export const personRect = (p) => { if (p.sprite) return { x: p.cx - 23, y: 127, w: 46, h: 106 }; const { w, h } = sizeOf(p); return { x: p.cx - w / 2 - 4, y: STREET - h - 3, w: w + 8, h: h + 6 }; };
// the person under the finger; where two areas meet, the nearest one
const personAt = (x, y) => PEOPLE.filter((p) => hit(personRect(p), x, y)).sort((a, b) => Math.abs(a.cx - x) - Math.abs(b.cx - x))[0];
const CAR_Y = 116, HAND_MS = 1500;                      // the hand stays this long with each kid
const DROP_SPEED = 0.3, DROP_WAIT = 200; // Mom hurries: a picked kid is never kept waiting
export const SCORES_BTN = { x: 10, y: 236, w: 60, h: 18 }, STICKERS_BTN = { x: 74, y: 236, w: 60, h: 18 };

export function createHome(app) {
  let t = 0, say = null, lastL = null, nextLine = 0, dadUp = 0;
  let car = null, nextCar = 4000, hearts = [], drop = null, fresh = false;

  const spriteOf = (p) => (p.id === 'dad' ? (dadUp > 0 ? 'dad_phone_up' : 'dad') : p.id === 'mom' ? 'mom'
    : p.id === 'L' && say && say.who === 'L' && Math.floor(t / 180) % 2 ? 'l_talk' : p.sprite);
  const talk = (who, text, ms = 3500) => { say = { who, text, until: t + ms }; };

  return {
    get saying() { return say; },
    menu: true,
    get chosen() { return drop ? drop.kid : null; },
    get fresh() { return fresh; },
    get carX() { return car ? car.x : null; },
    edges: ['#3d7fd6', '#4fae46'],
    enter() {
      t = 0; drop = null; say = null; car = null; nextCar = 4000; lastL = L_LINES[0]; nextLine = 5000;
      fresh = !!app.progress && !app.progress.started();
      const day = app.progress && app.progress.daily();
      if (!fresh) talk('L', day && !day.done ? T.retoAsk : L_LINES[0]);
    },
    update(dt) {
      t += dt; dadUp = Math.max(0, dadUp - dt);
      if (say && t > say.until) say = null;
      if (!fresh && t > nextLine && !say) {
        const who = pickSpeaker();
        if (who === 'L') { lastL = pickLine(L_LINES, Math.random, lastL); talk('L', lastL); } else talk(who, pickLine(KID_LINES[who]));
        nextLine = t + 6000;
      }
      hearts = hearts.filter((h) => (h.life -= dt) > 0).map((h) => ({ ...h, y: h.y - dt * 0.03 }));
      if (!fresh && !car && t > nextCar) car = { x: W, speed: 0.06 };
      if (car) {
        if (drop) {
          const target = drop.x - SPRITES.car.w / 2;
          const step = dt * DROP_SPEED; car.x += Math.max(-step, Math.min(step, target - car.x));
          if (car.x === target) { drop.wait -= dt; if (drop.wait <= 0) app.goTo('kidMenu', { kid: drop.kid }); }
        } else {
          car.x -= dt * car.speed;
          if (car.x < -30) { car = null; nextCar = t + 8000 + Math.random() * 7000; }
        }
      }
    },
    draw(ctx) {
      drawHomeBg(ctx, t);
      ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(0, 0, W, 15);
      drawText(ctx, T.title, W / 2 - 10, 4, '#f8d84a', { align: 'center' });
      speaker(ctx, 128, 1, app.sound.muted);
      if (app.progress && !fresh) drawReto(ctx, app.progress.daily());
      PEOPLE.filter((p) => !p.sprite).forEach((p, i) => drawPerson(ctx, p, breath(t, i * 270)));
      const speaking = say && PEOPLE.find((q) => q.id === say.who);
      // a kid's bubble, or the car driving by, takes the place of the hint
      if (!car && !drop && !(speaking && speaking.sprite)) strip(ctx, T.tapKid, HINT_Y, '#f8d84a');
      if (car) drawSprite(ctx, SPRITES.car, car.x, CAR_Y);
      const shown = fresh && !drop ? Math.floor(t / HAND_MS) % KIDS.length : -1, beat = t % HAND_MS;
      KIDS.forEach((p, i) => {
        // the picked kid jumps; so does the one the hand is showing
        const hop = drop && drop.kid === p.id ? -Math.abs(Math.sin((t - drop.at) / 90)) * 6 : i === shown && beat > 500 && beat < 900 ? -Math.sin((beat - 500) / 400 * Math.PI) * 4 : breath(t, 540 + i * 270);
        drawPerson(ctx, p, hop);
        const b = kidButton(p), on = drop && drop.kid === p.id;
        button(ctx, b, '', { fill: on ? '#ffffff' : '#f8d84a' });
        ctx.save(); ctx.translate(p.cx, b.y); ctx.scale(2, 2); drawText(ctx, p.id, 0, 0, '#1a1420', { align: 'center' }); ctx.restore();
        drawGames(ctx, p.id, b);
      });
      for (const h of hearts) drawSprite(ctx, SPRITES.heart, h.x, h.y);
      button(ctx, SCORES_BTN, T.scores, { fill: '#ffffff' });
      button(ctx, STICKERS_BTN, T.stickers, { fill: '#ffffff' });
      if (shown >= 0) drawBig(ctx, SPRITES.hand, Math.min(W - 19, KIDS[shown].cx + 8), beat > 400 && beat < 800 ? 180 : 186, 2);
      if (speaking) bubble(ctx, say.text, speaking.cx, speaking.sprite ? KID_BUBBLE : PARENT_BUBBLE, 22, headOf(speaking) - 2);
    },
    onTap({ x, y }) {
      if (app.sound.once) app.sound.once('jingle');
      if (hit(MUTE_RECT, x, y)) { app.sound.toggleMute(); app.sound.play('tap'); return; }
      if (app.progress && !fresh && hit(RETO_BOX, x, y)) { app.sound.play('tap'); openGame(app, app.progress.daily().challenge.gameId, 'home'); return; }
      if (hit(SCORES_BTN, x, y)) { app.sound.play('tap'); app.goTo('scoreboard'); return; }
      if (hit(STICKERS_BTN, x, y)) { app.sound.play('tap'); app.goTo('stickers'); return; }
      const p = personAt(x, y);
      if (p) {
        if (drop && drop.kid === p.id) { app.goTo('kidMenu', { kid: p.id }); return; } // tapped again: no more waiting
        if (p.id === 'dad') { dadUp = 2500; talk('dad', pickLine(DAD_LINES), 2500); app.sound.play('tap'); return; }
        if (p.id === 'mom') { app.sound.play('beep_beep'); talk('mom', pickLine(MOM_LINES), 2500); return; }
        if (p.id === 'L') {
          hearts.push({ x: p.cx - 6 + Math.random() * 6, y: headOf(p) - 4, life: 1500 });
          lastL = pickLine(L_LINES, Math.random, lastL); talk('L', lastL);
        } else talk(p.id, pickLine(KID_LINES[p.id]));
        // Mom's car drops the kid off at their games.
        app.sound.play('beep_beep');
        drop = { kid: p.id, x: p.cx, wait: DROP_WAIT, at: t };
        if (!car) car = { x: W, speed: 0.06 };
        return;
      }
      // the car drives behind the family, so they come first
      if (car && hit({ x: car.x, y: CAR_Y, w: 28, h: 14 }, x, y)) { app.sound.play('beep_beep'); talk('mom', pickLine(MOM_LINES), 2500); return; }
    },
  };

  function drawPerson(ctx, p, dy) {
    const { w, h } = sizeOf(p), feet = feetOf(p);
    if (!p.sprite) drawShadow(ctx, p.cx, feet, w);
    drawBig(ctx, p.id === 'AJ' ? outfitSprite(app, 'AJ') : SPRITES[spriteOf(p)], p.cx - w / 2, feet - h + dy, scaleOf(p));
  }
  function drawReto(ctx, day) {
    const { x, y, w } = RETO_BOX;
    button(ctx, RETO_BOX, '', { fill: day.done ? '#7be07b' : '#9ad8f8' });
    drawText(ctx, day.done ? T.retoDone : retoTitle(day.challenge), x + 6, y + 3, '#1a1420');
    drawText(ctx, day.done ? `${day.streak} ${T.dias}` : T[day.challenge.textKey], x + 6, y + 13, '#1a1420');
    drawText(ctx, day.stars ? `★${day.stars}>` : '>', x + w - 6, y + 13, '#1a1420', { align: 'right' });
  }
}
