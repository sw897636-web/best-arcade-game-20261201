# Ember Beacon

[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sw897636-web/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sw897636-web/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A lighthouse arcade game for the [Best Arcade Game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. You are the keeper of the last lighthouse on a night sea. Gloom wisps drift in from the dark toward your light — aim the beam, zap them before they reach the tower, and keep the light alive.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit http://localhost:8080). No network, no install, no build step.

- **Mouse** aims the beam. **Hold click** (or **Space**) to fire.
- **Arrow keys** rotate the beam if you prefer keyboard only.
- **M** mutes. **R** restarts instantly after game over.

## The rules, in ten seconds

1. Wisps drift toward the lighthouse. A wisp that crosses the red dashed ring breaches the light and costs one of your 3 lives.
2. The beam kills what it touches — but firing builds heat. Fire too long and it overheats and locks out, so pulse it.
3. Kills **close to the tower pay double** (CLOSE CALL bonus), and kills chained close together multiply the payout. Risk pays.

## Escalation

Each wave brings more wisps, faster, and new kinds: **Darts** (fast), **Splitters** (break into two motes), **Bulwarks** (armoured, three hits), and **Motes** (small, quick). Clear a wave for a +100 bonus and the next one starts.

## Structure

- `game/src/config.js` — every tuning number in one place
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/enemies.js` — wisp types, spawning, movement, beam hits
- `game/src/beam.js` — aim, fire, heat and overheat
- `game/src/particles.js` — bursts, shockwaves, floating score text
- `game/src/render.js` — all canvas drawing, including the HUD
- `game/src/main.js` — state machine, scoring, waves, game loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT. See [LICENSE](LICENSE).
