# BELLKEEPER

[![made with make.fun](https://img.shields.io/badge/made%20with-make.fun-gold?style=flat-square)](https://make.fun)
[![four staged shots 1280x800](https://img.shields.io/badge/screenshots-4%20%C3%97%201280%C3%97800-8b6b2f?style=flat-square)](screenshots)
[![checks 8 of 8](https://img.shields.io/badge/checks-8%20of%208-3f6b3f?style=flat-square)](tools/run-checks.ts)

Ash keeps a bell tower on a pine hill. By day you gather wood, stone, oil, berries,
herbs and fibre, and craft an axe, a torch, a lantern, a spear and a bell rope. By
night the wolves come and the wisps drift in the dark, invisible except when the
bell rings.

**The core mechanic is one resource, OIL, with two uses that cancel each other out.**
The choice happens live in combat, on keybinds, while the boss lunges:

```
OIL 6: [L] LIGHT THE LANTERN (−2 OIL, light +3m, wolves back)  vs  [B] RING THE BELL (−2 OIL, reveal + stun 5s, pack −5m)
```

Light holds the wolves. Sound reveals the wisps. There is never enough oil for both.

- **Lantern light pool** — a warm circle of light on the ground. Wolves will not enter it.
- **Bell sound ring** — a visible circle that expands from the tower when the bell rings,
  revealing the wisps inside it as glowing eyes and stunning them for five seconds.
- **THE PALE KING** — a pale wolf, 1.8x normal size, antlers like a crown. Its plan is
  numbered and shown on screen: 1. CIRCLE 11m (listen for the bell) → 2. TEST THE SILENCE
  (creep +2m when quiet) → 3. LUNGE WHEN THE BELL RINGS (strike as the sound fades).
- **Four creatures** — wolves (fear light), the Pale King (boss), wisps (fear sound, only
  revealed by the bell), ravens (steal stores: "RAVEN TOOK 2").

## Contents

| Path | What it is |
| --- | --- |
| `game/` | The playable three.js game (`game/index.html` → `game/game.js`) |
| `game/src/` | Sources, one clear job per file |
| `game/vendor/` | Vendored minified `three.min.js` and the copied, unchanged `makefun-game.ts` kit |
| `screenshots/` | Four staged shots at 1280x800, JPEG quality 82 |
| `main.ts` | Builds the whole bundle, copies `game` and `screenshots` to `/output`, writes `dossier.json` |
| `capture.ts` | Renders the four staged shots and writes `record.json` + `checks.json` |

## Run it

```bash
npm install
npm run build      # bundles game/src into game/game.js (three.js comes from game/vendor)
npm run capture    # renders the four staged shots into screenshots/
npm run main       # full build + copy to /output + dossier.json
```

Then open `game/index.html` in a browser. `?shot=cover|day|proof|dawn` jumps straight to
one of the four staged stills; the free-play night is the default.

## Data

48 recipes in six categories (Tools 8, Structures 10, Food 8, Traps 6, Lantern & Bell 8,
Clothing & Charms 8) over 12 materials (WOOD, STONE, OIL, FIBRE, BONE, HIDE, IRON, GLASS,
HERB, BERRY, FISH, FEATHER) across 12 numbered nights.

The game uses a seeded mulberry32 generator only — no `Math.random` anywhere in `game/` —
and no eval, no `new Function`, no service worker, no cookies and no network access.

MIT licensed. See `LICENSE`.
