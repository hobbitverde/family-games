// L's ballet: glowing spots pulse with the music; tap them and L twirls.
import { W, H } from '../../engine/screen.js';
import { drawText } from '../../engine/font.js';
import { SPRITES, drawSprite } from '../../art/sprites.js';
import { T } from '../../data/text.js';
import { bigText, drawBig, PLAYER_SPRITES, outfitSprite } from '../../scenes/ui.js';
import { drawStage } from '../../art/backgrounds.js';
import { createPause } from '../../scenes/pause.js';
import { createFx, drawShadow } from '../../art/fx.js';
import { createBallet, SPOTS, songTune } from './logic.js';
import { SONGS } from '../../data/songs.js';

function disc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1); }
}
function ring(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; ctx.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 2, 2); }
}

export function createScene(app, gameId) {
  let g, player, endT = 0, twirl = 0, st = 0;
  const fx = createFx(), pause = createPause(app, { gameId, player: () => player, game: () => g });
  return {
    enter(p) { player = p.player; const song = p.song || SONGS[0]; g = createBallet(song); endT = 0; twirl = 0; st = 0; app.sound.playTune(songTune(song), song.bpm, { bass: song.bass, drums: song.drums }); pause.reset(); },
    exit() { pause.reset(); app.sound.stopTune(); },
    update(dt) {
      pause.update(dt); if (pause.held) return;
      g.update(dt); twirl = Math.max(0, twirl - dt);
      st += dt; fx.update(dt);
      if (g.over) { endT += dt; if (endT > 1800) app.finish(gameId, player, g.score, g.stats()); }
    },
    draw(ctx) {
      drawStage(ctx, st); // curtains, floor and spotlight
      // spots
      const cue = g.active();
      SPOTS.forEach((s, i) => {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2, on = cue && cue.spot === i;
        disc(ctx, cx, cy, 13, on ? '#f28cb8' : '#3c3450');
        disc(ctx, cx, cy, 9, on ? '#ffd0e4' : '#4a4070');
        if (on) ring(ctx, cx, cy, 13 + Math.max(0, (cue.t - g.t) / 30), '#ffffff');
        drawSprite(ctx, SPRITES.star, cx - 3, cy - 3);
      });
      // L dancing (whoever plays)
      const ps = PLAYER_SPRITES[player];
      const spr = outfitSprite(app, player, twirl > 300 ? 'arabesque' : twirl ? 'plie' : 'idle');
      drawShadow(ctx, W / 2, 200, spr.w * 1.6);
      ctx.save(); ctx.translate(W / 2, 200 - spr.h); ctx.scale(twirl && Math.floor(twirl / 120) % 2 ? -2 : 2, 2);
      drawSprite(ctx, spr, -spr.w / 2, -spr.h / 2 - 2); ctx.restore();
      fx.draw(ctx);
      // score as stars, no reading needed
      ctx.fillStyle = 'rgba(26,20,32,0.8)'; ctx.fillRect(0, 0, W, 13);
      drawSprite(ctx, SPRITES.star, 16, 3); drawText(ctx, String(g.score), 26, 3, '#f8d84a');
      ctx.fillStyle = '#4a4070'; ctx.fillRect(62, 5, 78, 3);
      ctx.fillStyle = '#f28cb8'; ctx.fillRect(62, 5, Math.round(78 * Math.min(1, g.t / g.duration)), 3);
      if (g.over) bigText(ctx, '★ ♥ ★', 90, '#f28cb8', 3);
      pause.draw(ctx);
    },
    get game() { return g; },
    edges: ['#3b1a27', '#7a4a26'],
    onDown(e) { pause.down(e); },
    onTap({ x, y }) {
      if (pause.tap({ x, y })) return;
      if (g.tap(x, y) === 'hit') {
        twirl = 600; app.sound.play('good');
        fx.burst(x, y - 4, 'heart', 2); fx.burst(x, y - 4, 'sparkle', 8);
      }
    },
  };
}
