// Home: the whole family on the street. L hosts, Mom drives, Dad is on his phone.
import { W, H } from '../engine/screen.js';
import { drawText } from '../engine/font.js';
import { SPRITES, drawSprite } from '../art/sprites.js';
import { T } from '../data/text.js';
import { gameById } from '../games/index.js';
import { hit, button, bubble, drawBig, speaker, MUTE_RECT, outfitSprite } from './ui.js';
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

// Today's challenge: its game, the task, stars. Tapping it opens that game.
export const RETO_BOX = { x: 0, y: 40, w: 122, h: 28 };
export const retoTitle = (c) => `${T.reto}: ${T['ts_' + c.gameId] || T[gameById(c.gameId).titleKey]}`;

export const BASE = 206, FAMILY_SCALE = 1.5, BUBBLE_BOTTOM = 144;
export const PEOPLE = [
  { id: 'dad', x: 6 }, { id: 'mom', x: 33 }, { id: 'D', sprite: 'd', x: 60 },
  { id: 'AJ', sprite: 'aj', x: 87 }, { id: 'L', sprite: 'l', x: 114 },
];
const sizeOf = (p) => { const s = SPRITES[p.sprite || p.id]; return { w: s.w * FAMILY_SCALE, h: s.h * FAMILY_SCALE }; };
const centerOf = (p) => Math.round(p.x + sizeOf(p).w / 2);
// touch area: the person, and a kid's name tag below
export const personRect = (p) => { const { w, h } = sizeOf(p); return { x: p.x - 3, y: BASE - h - 3, w: w + 6, h: h + (p.sprite ? 18 : 6) }; };
// the person under the finger; where two areas meet, the nearest one
const personAt = (x, y) => PEOPLE.filter((p) => hit(personRect(p), x, y)).sort((a, b) => Math.abs(centerOf(a) - x) - Math.abs(centerOf(b) - x))[0];
const DROP_SPEED = 0.3, DROP_WAIT = 200; // Mom hurries: a picked kid is never kept waiting
const SCORES_BTN = { x: 10, y: 224, w: 60, h: 18 };
const STICKERS_BTN = { x: 74, y: 224, w: 60, h: 18 };

export function createHome(app) {
  let t = 0, say = null, lastL = null, nextLine = 0, dadUp = 0;
  let car = null, nextCar = 4000, hearts = [], drop = null;

  const spriteOf = (p) => (p.id === 'dad' ? (dadUp > 0 ? 'dad_phone_up' : 'dad') : p.id === 'mom' ? 'mom'
    : p.id === 'L' && say && say.who === 'L' && Math.floor(t / 180) % 2 ? 'l_talk' : p.sprite);
  const talk = (who, text, ms = 3500) => { say = { who, text, until: t + ms }; };

  return {
    get saying() { return say; },
    menu: true,
    get chosen() { return drop ? drop.kid : null; },
    get carX() { return car ? car.x : null; },
    edges: ['#3d7fd6', '#4fae46'],
    enter() {
      t = 0; drop = null; lastL = L_LINES[0]; nextLine = 5000;
      const day = app.progress && app.progress.daily();
      talk('L', day && !day.done ? T.retoAsk : L_LINES[0]);
    },
    update(dt) {
      t += dt; dadUp = Math.max(0, dadUp - dt);
      if (say && t > say.until) say = null;
      if (t > nextLine && !say) {
        const who = pickSpeaker();
        if (who === 'L') { lastL = pickLine(L_LINES, Math.random, lastL); talk('L', lastL); } else talk(who, pickLine(KID_LINES[who]));
        nextLine = t + 6000;
      }
      hearts = hearts.filter((h) => (h.life -= dt) > 0).map((h) => ({ ...h, y: h.y - dt * 0.03 }));
      if (!car && t > nextCar) car = { x: W, speed: 0.06 };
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
      if (car) drawSprite(ctx, SPRITES.car, car.x, 184);
      // the family
      PEOPLE.forEach((p, i) => {
        const { w, h } = sizeOf(p);
        drawShadow(ctx, p.x + w / 2, BASE, w);
        const hop = drop && drop.kid === p.id ? -Math.abs(Math.sin((t - drop.at) / 90)) * 6 : breath(t, i * 270); // the picked kid jumps
        drawBig(ctx, p.id === 'AJ' ? outfitSprite(app, 'AJ') : SPRITES[spriteOf(p)], p.x, BASE - h + hop, FAMILY_SCALE);
      });
      for (const p of PEOPLE) if (p.sprite) {
        const x = centerOf(p), on = drop && drop.kid === p.id; ctx.fillStyle = on ? '#f8d84a' : '#1a1420'; ctx.fillRect(x - 7, BASE + 3, 14, 9);
        drawText(ctx, p.id, x, BASE + 4, on ? '#1a1420' : '#f8d84a', { align: 'center' });
      }
      for (const h of hearts) drawSprite(ctx, SPRITES.heart, h.x, h.y);
      // title + hint
      ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(0, 4, W, 35);
      drawText(ctx, T.title, W / 2, 7, '#f8d84a', { align: 'center' });
      drawText(ctx, T.tapKid, W / 2, 18, '#ffffff', { align: 'center' });
      drawText(ctx, T.tapKid2, W / 2, 28, '#ffffff', { align: 'center' });
      speaker(ctx, 128, 45, app.sound.muted);
      if (say) { const p = PEOPLE.find((q) => q.id === say.who); bubble(ctx, say.text, centerOf(p), BUBBLE_BOTTOM, 22, BASE - sizeOf(p).h - 2); }
      button(ctx, SCORES_BTN, '★ ' + T.scores);
      button(ctx, STICKERS_BTN, T.stickers, { fill: '#f28cb8' });
      // daily family challenge
      if (app.progress) {
        const day = app.progress.daily();
        ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(RETO_BOX.x, RETO_BOX.y, RETO_BOX.w, RETO_BOX.h);
        drawText(ctx, day.done ? T.retoDone : retoTitle(day.challenge), 3, RETO_BOX.y + 2, day.done ? '#7be07b' : '#ffffff');
        drawText(ctx, T[day.challenge.textKey], 3, RETO_BOX.y + 11, '#ffffff');
        drawText(ctx, `★ ${day.stars}   ${day.streak} ${T.dias}`, 3, RETO_BOX.y + 20, '#f8d84a');
      }
    },
    onTap({ x, y }) {
      if (app.sound.once) app.sound.once('jingle');
      if (hit({ ...MUTE_RECT, y: 41 }, x, y)) { app.sound.toggleMute(); app.sound.play('tap'); return; }
      if (app.progress && hit(RETO_BOX, x, y)) { app.sound.play('tap'); openGame(app, app.progress.daily().challenge.gameId); return; }
      if (hit(SCORES_BTN, x, y)) { app.sound.play('tap'); app.goTo('scoreboard'); return; }
      if (hit(STICKERS_BTN, x, y)) { app.sound.play('tap'); app.goTo('stickers'); return; }
      const p = personAt(x, y);
      if (p) {
        if (drop && drop.kid === p.id) { app.goTo('kidMenu', { kid: p.id }); return; } // tapped again: no more waiting
        if (p.id === 'dad') { dadUp = 2500; talk('dad', pickLine(DAD_LINES), 2500); app.sound.play('tap'); return; }
        if (p.id === 'mom') { app.sound.play('beep_beep'); talk('mom', pickLine(MOM_LINES), 2500); return; }
        if (p.id === 'L') {
          hearts.push({ x: centerOf(p) - 6 + Math.random() * 6, y: BASE - sizeOf(p).h - 4, life: 1500 });
          lastL = pickLine(L_LINES, Math.random, lastL); talk('L', lastL);
        } else talk(p.id, pickLine(KID_LINES[p.id]));
        // Mom's car drops the kid off at their games.
        app.sound.play('beep_beep');
        drop = { kid: p.id, x: centerOf(p), wait: DROP_WAIT, at: t };
        if (!car) car = { x: W, speed: 0.06 };
        return;
      }
      // the car drives behind the family, so they come first
      if (car && hit({ x: car.x, y: 184, w: 28, h: 14 }, x, y)) { app.sound.play('beep_beep'); talk('mom', pickLine(MOM_LINES), 2500); return; }
    },
  };
}
