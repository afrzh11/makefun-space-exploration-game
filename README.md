[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/afrzh11/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/afrzh11/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Vela Survey

A space exploration game built for the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) — *Make the best space exploration game*.

Fly the survey skiff Kestrel across the Vela sector. Eight worlds wait out there — an ocean world, a volcanic world, a ringed giant, a desert, an ice world, a jungle, a barren rock and a storm giant — and every one of them is worth reaching. Scan a planet to chart it and log the discovery, mine ore from the asteroid belt, and mind the fuel tank: every burn is a decision, and the stations are the only place to refuel, repair and sell.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with `node serve.ts` and open http://localhost:8080). No network requests, no build step — every file the game loads lives under `game/`.

| Key | Action |
| --- | --- |
| WASD / arrows | Thrust (burns fuel, ship drifts with inertia) |
| Click | Set a course — autopilot steers there |
| Click a planet | Fly to it and aim the scanner |
| E | Scan the nearest planet / anomaly, or dock at a station |
| Space (hold) | Mine ore from a nearby asteroid |
| Enter | Launch |
| R | Fly the sector again |

Scan all 8 planets to complete the survey. Fuel pods drift near the belt when the tank runs low; asteroids bite back if you fly into them. Stations refuel and repair for credits and buy your ore. Your score is survey data plus credits and ore, with a bonus for finishing fast.

## Screenshots

![Cover — scanning Aurelia](screenshots/1-cover.jpg)
![Flight](screenshots/2-flight.jpg)
![Scanning](screenshots/3-scan.jpg)
![Almost charted](screenshots/4-survey.jpg)
