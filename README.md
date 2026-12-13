# mkfn-fishing_game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/aditisstillalive/mkfn-fishing_game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/aditisstillalive/mkfn-fishing_game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**Lanternfall Lake** — an original fishing game for the desktop browser. Pick a spot and a lure, cast with a
timed power meter, wait for the bobber to dip, strike, then play the fish: keep the line tension inside the
green band while it runs and tires. Every catch is weighed, valued and written in the day's log; fill the
quota before dusk.

Plain static files under `game/`, no build step and no network request.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Hand-in (writes the dossier the judge reads):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **Mouse, pen or touch**: hold and release to cast (the power sets how far); click or tap on the take to strike; hold to reel; click a lure, a spot arrow or a shop button to use it.
- **Space**: hold to charge a cast, press on the take to strike, hold to reel the lure back or the fish in.
- **1–4**: switch lure · **A D / ← →**: change spot · **W S / ↑ ↓ / wheel**: lure depth · **L**: the day's log · **P / Esc**: pause · **M**: mute.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
