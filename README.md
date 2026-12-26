# Family Games

An 8-bit, Spanglish mini-game collection for phones: the whole family on the home screen,
and one-minute sport and homework games for each kid (D, AJ and L), with a family scoreboard.

## Play it

Open https://hobbitverde.github.io/family-games/ in the phone's browser (Safari on iPhone, Chrome on Android).
Nothing to install. Hold the phone upright.

**Put it on the home screen** so it opens like an app and works without internet:
- iPhone: tap the Share button, then "Add to Home Screen".
- Android: tap the ⋮ menu, then "Add to Home screen" or "Install app".

Scores are saved on the phone the kids play on.

The first time a kid opens a game, a short tutorial shows the moves. Tap the **?** under a kid to see it again.

## For grown-ups who tinker

- No build step: plain HTML and JavaScript. Serve the folder with any static server,
  e.g. `python3 -m http.server`, and open `http://localhost:8000`.
- Tests: `npm test` (Node 20 or newer).
- When you change any file, bump `VERSION` in `sw.js` so phones fetch the new version.
