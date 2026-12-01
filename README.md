# VOID HARVEST — Neon Salvage Arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Arik2779/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Arik2779/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the [make.fun](https://make.fun) bounty
**"Make the best arcade game"**. Blast the swarm, harvest the shards, chain
the combo — a neon salvage run in a desktop browser, offline, from static
files.

## How to play

- **Move** — WASD / arrow keys / mouse
- **Fire** — hold SPACE or the mouse button
- **Pause** — P, **Mute** — M

Destroy drifters, stingers and weavers. Every kill drops salvage shards;
collect them to raise your combo multiplier up to **x8**. Weavers shoot back.
Grab power-ups: **S**hield, **R**apid fire, **M**agnet. You have 3 hull lives;
clear each wave for a bonus and face a faster swarm next.

## Run it

```sh
node tools/serve.mjs   # serves game/ on http://localhost:8080
```

Or open `game/index.html` from any static server. No build step, no network
requests, no external assets — all art is drawn on canvas and all sound is
synthesised with WebAudio.

## Layout

- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` — the page; `game/src/` — the game, one file per job
  (`main`, `world`, `render`, `entities`, `audio`, `input`, `random`, `shots`)
- `screenshots/` — real renders of the game's own code (title, play, game over)
- `tools/` — local play-test + screenshot driver (not part of the game)

## License

MIT — see [LICENSE](LICENSE).
