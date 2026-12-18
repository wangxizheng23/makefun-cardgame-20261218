[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/wangxizheng23/makefun-cardgame-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/wangxizheng23/makefun-cardgame-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

# Lantern Reef Duel

A 1280x720 canvas card duel against three reef captains, built for the make.fun bounty
[best-card-game-20261218-0000](https://make.fun/c/best-card-game-20261218-0000).
Everything is drawn with Canvas 2D code and every sound is synthesized with Web Audio:
no network requests, no image, audio or font assets, no libraries. The game runs offline
from plain static files.

## How to play

- You hold 5 cards (up to 7), drawn back to 5 at the start of every turn. Each card costs
  energy; you get 3 energy on turns 1-3, 4 on turns 4-6, and 5 from turn 7 on.
- Click a hand card or press its number key to play it. Cards deal damage, add shield,
  heal, apply burn/poison, draw cards, grant energy or double your next card.
- Shield absorbs damage before life. Burn fades by 1 each turn and hits shield first;
  poison fades by 1 each turn and ignores shield. Weaken halves the foe's next attack.
- Matching suits form combos within one turn: the 2nd+ EMBER card adds +2 damage, WAVE
  adds +2 shield, LEAF adds +2 heal, STAR adds +1 energy. Combos chain off the card's
  base effect, so cheap cards feed big turns.
- The enemy telegraphs its whole next turn in the intent panel (ATTACK / SHIELD / HEAL /
  CURSE and the cards it plans to play). The number updates live when it is weakened.
- Defeat Mira the Tidecaller (30 life), Captain Brine (34 life) and The Lantern Warden (38
  life) in order. Life carries over between duels and you heal +12 after each win; after
  each win you also choose 1 of 3 reward cards to add to your deck.
- The final score rewards damage dealt, duels won, remaining life and speed; it maps to
  a grade from C up to S (D on defeat). Your best score is kept in localStorage.

## Controls

| Input | Action |
| --- | --- |
| Click a card / `1`-`7` | Play that card |
| Click END TURN / `Space` / `Enter` | End your turn |
| `R` | Restart the ladder |
| `P` / `Esc` | Pause or resume |
| `M` | Mute or unmute sound |
| Click / `1`-`3` on reward screen | Choose a reward card |
| `Enter` / `R` on end screens | Play again / retry / restart |

## URL parameters

- `?seed=N` makes shuffles, AI plans and rewards deterministic for the whole run.
- `?shot=cover|duel|win|lose&seed=1` stages the four screenshot scenes through the real
  duel engine (title banner over live table, mid-duel vs Captain Brine, victory, defeat).

## Files

- `game/index.html` - page shell, canvas and accessible status line
- `game/src/config.js` - canvas/rule/score constants, suits, colors, font
- `game/src/random.js` - seeded mulberry32 RNG
- `game/src/cards.js` - 26-card pool with four suits and effect helpers
- `game/src/captains.js` - the three captains: life, deck, mood and AI weights
- `game/src/deck.js` - fighter creation, deck build, draw and reshuffle
- `game/src/duel.js` - DOM-free duel rules, intents, rewards, scoring and grading
- `game/src/card-icons.js` - code-drawn icons for every card and suit emblem
- `game/src/draw-utils.js` - rounded panels, outlined text, wrapping, glow helpers
- `game/src/layout.js` - shared 1280x720 rectangles for cards, buttons and panels
- `game/src/render-cards.js` - card faces and card backs
- `game/src/render-table.js` - reef backdrop, captains, table, log, hand and HUD
- `game/src/hud.js` - title, reward, pause, victory and defeat overlays plus buttons
- `game/src/audio.js` - Web Audio oscillator/noise synth with persisted mute
- `game/src/input.js` - pointer-to-canvas mapping and keyboard shortcuts
- `game/src/shots.js` - deterministic screenshot scene staging via engine calls
- `game/src/game.js` - controller, enemy-turn pacing, hit-testing and render order
- `game/src/main.js` - boot, resize, query params, input wiring and animation loop
- `test/sim.mjs` - Node simulation tests of the rules engine (`node test/sim.mjs`)
- `shots.json` - screenshot names and query strings for the four renders
- `screenshots/1-cover.jpg`, `2-duel.jpg`, `3-win.jpg`, `4-lose.jpg` - the four renders
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` - make.fun entry harness and static server

## Run locally

```sh
node serve.ts
# then open http://localhost:8080
# screenshots: http://localhost:8080/?shot=duel&seed=1
node test/sim.mjs
```

No build step or dependencies are required (Node 22+). To test the entry hand-in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT (see `LICENSE`). The game source and the vendored make.fun harness are provided
under the MIT License.
