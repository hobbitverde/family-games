# Family Games

An 8-bit, Spanglish mini-game collection for phones: the whole family on the home screen,
and one-minute sport and homework games for each kid (D, AJ and L), with a family scoreboard.

## Play it

Open https://hobbitverde.github.io/family-games/ in the phone's browser (Safari on iPhone, Chrome on Android).
Nothing to install. It is made for a phone held upright; sideways it is smaller.

**Put it on the home screen** so it opens like an app and works without internet:
- iPhone: tap the Share button, then "Add to Home Screen".
- Android: tap the ⋮ menu, then "Add to Home screen" or "Install app".

Scores are saved on the phone the kids play on.

The first time a kid opens a game, a short tutorial shows the moves. Tap the **?** under a kid to see it again.

## Make it easier to play

- **Sin prisa** (on the "¿Quién juega?" screen of the homework games): no clock, a set number of questions.
- **Con botones** (same place in the swipe games, and in their pause menu): buttons instead of swipes.
- Two fingers make any menu bigger; one finger then moves it around.
- The phone's own "reduce motion" setting calms the shakes, spins and sparkles.

## For grown-ups who tinker

- No build step: plain HTML and JavaScript. Serve the folder with any static server,
  e.g. `python3 -m http.server`, and open `http://localhost:8000`.
- Tests: `npm test` (Node 20 or newer).
- When you change any file, bump `VERSION` in `sw.js` so phones fetch the new version.
