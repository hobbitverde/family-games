// The pause button and its menu (Seguir / Terminar / Sonido / Con botones), the same in every game.
import { W, H } from '../engine/screen.js';
import { T } from '../data/text.js';
import { gameById } from '../games/index.js';
import { option } from '../core/options.js';
import { hit, button, rect, bigText } from './ui.js';

export const PAUSE_BTN = { x: 0, y: 0, w: 26, h: 26 };   // touch area; the drawn button sits inside the top bar
export const RESUME_BTN = { x: 22, y: 112, w: 100, h: 30 }, END_BTN = { x: 22, y: 150, w: 100, h: 30 }, SOUND_BTN = { x: 22, y: 188, w: 100, h: 30 };
export const SWIPE_BTN = { x: 22, y: 222, w: 100, h: 30 }; // only where buttons can take the place of swipes
export const RESUME_MS = 1500;                          // 3, 2, 1 before the game goes on

// player() and game() give the current ones. cover: hide the game, so a pause is no extra thinking time.
export function createPause(app, { gameId, player, game, cover = false }) {
  let hold = null, count = 0, own = false, turns = app.turns;
  const quiet = (on) => { const f = on ? 'suspend' : 'resume'; if (app.sound[f]) app.sound[f]('pause'); };
  const canPause = () => !app.practice && !game().over && game().state !== 'over';
  const open = () => { hold = 'menu'; quiet(true); };
  const canSwitch = () => !!app.options && gameById(gameId).swipes;
  function end() {
    const g = game();
    if (!g.score) { app.goTo('kidMenu', { kid: gameById(gameId).kid }); return; }
    // stopping by choice is not a bad game: the level can go up but not down
    const s = { ...g.stats(), stopped: true };
    if (s.level != null) s.level = Math.max(app.progress.level(gameId, player()), s.level);
    app.finish(gameId, player(), g.score, s);
  }
  return {
    get held() { return !!hold; },
    get covering() { return cover && !!hold && hold !== 'ended'; },
    // true when this touch is not for the game: paused, or it began on the button or before the count ended
    get busy() { return !!hold || own; },
    reset() { hold = null; count = 0; own = false; turns = app.turns; quiet(false); },
    update(dt) {
      if (app.turns !== turns) { turns = app.turns; if (hold === 'count' || (!hold && canPause())) open(); } // the phone was turned: the game changed size
      if (hold === 'count' && (count -= dt) <= 0) { hold = null; quiet(false); }
    },
    down(e) { own = !!hold || !!(canPause() && e && hit(PAUSE_BTN, e.x, e.y)); return own; },
    // Returns true when the tap is not for the game.
    tap(e) {
      if (hold === 'menu') {
        if (hit(RESUME_BTN, e.x, e.y)) { hold = 'count'; count = RESUME_MS; }
        else if (hit(END_BTN, e.x, e.y)) { hold = 'ended'; quiet(false); app.sound.play('tap'); end(); }
        else if (hit(SOUND_BTN, e.x, e.y)) app.sound.toggleMute();
        else if (canSwitch() && hit(SWIPE_BTN, e.x, e.y)) { app.options.toggle('buttons'); app.sound.play('tap'); }
      } else if (!hold && canPause() && e && hit(PAUSE_BTN, e.x, e.y)) open();
      return !!hold || own;
    },
    draw(ctx) {
      if (hold && hold !== 'ended') {
        ctx.fillStyle = cover ? '#20203a' : 'rgba(26,20,32,0.7)';
        if (cover || hold === 'menu') ctx.fillRect(0, 13, W, H - 13);
      }
      if (hold === 'menu') {
        bigText(ctx, T.pause, 84, '#ffffff');
        button(ctx, RESUME_BTN, T.resume); button(ctx, END_BTN, T.endRun, { fill: '#9ad8f8' });
        button(ctx, SOUND_BTN, app.sound.muted ? T.soundOff : T.soundOn, { fill: '#ffffff' });
        if (canSwitch()) button(ctx, SWIPE_BTN, option(app, 'buttons') ? T.buttonsOn : T.buttonsOff, { fill: '#ffffff' });
      } else if (hold === 'count') bigText(ctx, String(Math.max(1, Math.ceil(count / (RESUME_MS / 3)))), 110, '#f8d84a', 4);
      else if (!hold && canPause()) {
        rect(ctx, { x: 1, y: 0, w: 12, h: 12 }, '#20203a', '#ffffff');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(4, 3, 2, 6); ctx.fillRect(8, 3, 2, 6);
      }
    },
  };
}
