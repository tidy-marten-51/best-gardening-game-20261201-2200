# Hillside Harvest — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tidy-marten-51/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tidy-marten-51/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game for the make.fun **best-gardening-game-20261201-2200**
bounty. One gardener, one hillside, four seasons: plant seeds in eighteen
terraced beds, keep them watered, feed the soil with compost, and pick each
crop when it ripens — then sell the basket at the market, which pays double
for the season's star crop every fifth day.

## How to play

`node serve.ts`, then open http://localhost:8080.

- **Plant** — click a seed packet (or keys 1–6), then click an empty bed
- **Water** — press W, then click a bed (the can holds 10 pours; click the
  pond to refill it, free). Space waters the bed under the pointer.
- **Pick** — press H, then click a glowing ripe crop. Tomatoes fruit twice
  more from the same plant; the rest are pulled up.
- **Feed the soil** — click a planted bed while holding compost to raise its
  fertility (buy more for 6 coins); rich soil grows crops faster, and water
  and soil carry between days.
- **Sell** — click "Sell basket" in the harvest panel; market day (every 5th
  day) doubles the price of the season's star crop.
- **End Day [Enter]** — crops grow overnight by their water, season and soil.
  A season lasts 10 days; the year ends after winter's tenth day.
- **Pause [P] · Mute [M] · Restart [R]** at the final screen

## The loop

Six crops ripen on different schedules — radish in 2 days, lettuce and
sunflower in 3, turnip in 4, tomato in 5 (and it fruits again), pumpkin in 6
— and each loves one season: lettuce in spring, sunflower and tomato in
summer, pumpkin in autumn, turnip alone in winter. Planting the season's
star earns a bonus and doubles at the market; planting out of season crawls.
Rain falls about one day in five and wets every bed for free. The choice
that matters is what to plant now against what the season rewards.

## Layout

- `main.ts` — the entry program: hands `game/` and `screenshots/` to
  `/output` with a `dossier.json`
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  `config.js` (tuning, crops, seasons, palette), `random.js` (seeded RNG),
  `crops.js` (growth stages, season affinity, prices), `world.js` (rules and
  state: beds, days, seasons, market), `input.js` (keyboard, mouse and click
  zones), `render.js` (canvas drawing: terraces, crops, gardener, calendar,
  panels), `audio.js` (synthesised effects), `shots.js` (staged screenshot
  scenes played through the real rules), `main.js` (boot and loop)
- `shots.json` — the four screenshots and the `?shot=` scene behind each
- `serve.ts` — a tiny static server for local play
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
