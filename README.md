# gullrock-light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/awnz12/gullrock-light/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/awnz12/gullrock-light/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# Gullrock Light — A Tiny Lighthouse Mystery

A hand-drawn **point-and-click adventure game** that runs entirely in the browser.
No build step, no server, no network: just open `game/index.html` and play.

## The story

The great lamp of **Gullrock Light** has gone dark on the stormiest night of the
year — and the supply ship is already on the water, steering straight for the
rocks. The keeper is away in the village. You are **Wren**, the keeper's
apprentice, and tonight the light is yours.

Explore the cottage, the yard, the spiral stairs and the lamp room. Gather what
a lamp needs — oil, a fresh wick, a polished lens, open shutters — trade with a
herring gull who drive a hard bargain, and relight the lamp before midnight.

## How to play

- **Mouse only.** Click anything in a scene to look at it, take it, or use it.
- **Hotspots glow** when you hover them, with a label saying what they are.
- **Inventory ("Satchel"):** click an item to hold it up, then click a place in
  the scene to use it there. Click the item again to put it away.
- **Combining:** hold up one item and click a second item in the satchel to use
  them together (a knife, a coil of rope, and a lamp that needs a wick…).
- **Narration box:** click it to advance multi-line text.
- Your **action count** is tracked — finish efficiently for a better keeper's
  rank on the win screen.

## The puzzle chain (spoilers)

1. **The master key** — the brass key hangs by the cottage door. It opens the
   tool shed *and* the lamp-room door.
2. **Oil** — take the empty oil can from the cottage shelf, unlock the shed,
   fill the can at the oil drum, pour it into the lamp's reservoir.
3. **A bargain with a gull** — the herring gull on the fence is sitting on the
   keeper's lens cloth. He accepts exactly one currency: the mackerel from the
   cottage fish bucket. Trade, then polish the great lens.
4. **A fresh wick** — pick up the coil of rope in the yard and cut a length
   with the gutting knife (combine the two in your satchel). Fit the wick in
   the lamp's burner.
5. **The shutters** — the winch crank lies on the third landing of the spiral
   stairs (the pinned notice tells you so). Slot it into the lamp-room winch
   and crank the storm shutters open.
6. **The flame** — matches from the cottage drawer. Strike one only when oil,
   wick, lens and shutters are all ready — the lamp will tell you what's
   missing if you try too early.

Hints live in the world: the keeper's journal in the cottage and the notice on
the stairs both describe the correct order — *oil, wick, lens, shutters… then
the flame.*

## Tech

- Plain **HTML + CSS + vanilla JavaScript**. Zero dependencies, zero network
  requests, zero external assets — everything (including all artwork) is
  inline SVG painted by the code itself.
- `game/index.html` — page shell: stage, narration box, inventory bar, title and
  win screens.
- `game/style.css` — parchment-and-navy UI, hotspot glow, the animated light beam.
- `game/game.js` — item catalogue, state-aware SVG scene painters, the scene and
  hotspot definitions that make up the adventure, and a small engine
  (rendering, narration queue, inventory, item combining, navigation).
- Scenes change as you play: drawers open, sheds unlock, the lens goes from
  filmed to gleaming, shutters fold back, and the lit lamp throws a sweeping
  beam over the sea.

## Files

| File | Purpose |
| --- | --- |
| `game/index.html` | Game shell and screens |
| `game/style.css` | All styling |
| `game/game.js` | Artwork, story, puzzles, engine |
| `README.md` | This file |

## Run it

Open `game/index.html` in a desktop browser — no build step, no server, no
network needed. Or serve the repo root with any static server and visit the
game folder, e.g.:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/game/
```

<sub>Entered on [make.fun](https://make.fun/?ref=76v11fx5&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
