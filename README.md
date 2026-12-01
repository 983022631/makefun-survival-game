# makefun-survival-game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/983022631/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/983022631/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Lantern Hollow is an original survival game: Wren the lantern-keeper gathers wood, stone, berries and fiber by day, builds a campfire, log walls, thorn spikes and lantern posts by dusk, and fights off amber-eyed gloomfangs through five nights — with health, hunger and stamina always on screen, a minimap that shows the fangs coming, and firelight that genuinely changes what is safe.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step and no network request: `game/index.html` plus its ES modules play offline in desktop Chrome. Sound is generated in code with WebAudio; there are no image, font or library files to load.

- **WASD / arrows** — move · **Shift** — sprint · **E (hold)** — gather
- **Mouse** — aim · **Click / Space** — swing · **Q** — eat berries (roasted by a fire)
- **B** — build & craft menu · **1–5 / mouse wheel** — pick a recipe · **click** — place it
- **H** — help · **P / Esc** — pause · **R** — restart · **M** — mute

Survive to the dawn after night 5 to win. Hunger drains constantly, starvation wounds, resting by a campfire heals, and gloomfangs slow inside firelight — so every day is a choice between gathering far and building safe.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
