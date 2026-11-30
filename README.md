[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/milsyful-hue/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/milsyful-hue/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Emberfist — Duel at the Lantern Court

A complete original two-player fighting game that runs offline in a desktop browser from static files. Two fighters on one screen, health bars, moves with distinct reach and recovery, block, hit-stop, best-of-3 rounds, a 60-second timer, and a KO winner screen — **built like LEGO**: blocky minifigure fighters with yellow faces and studs, a courtyard built from bricks, and a minifigure crowd watching from the terrace.

## The look

Every fighter is a LEGO minifigure: a brick torso with studs on the shoulders, a yellow face with a printed smile (angry brows while attacking), Bara's flame topknot and beard, Kirana's long black hair and moon hairpin, and a ribbon of brick segments trailing behind her. The court is brick-built too — a five-course brick wall, a baseplate floor with studs, brick lanterns, a brick-framed gong, and a terrace of minifigures.

The title screen is a LEGO scene of Bara and Kirana duelling in the lantern court, and every signature move has its own LEGO cinematic: when Forge Slam, Ember Uppercut, Moon Spiral or Crescent Kick lands, the fight freezes for a beat while the move's art plays in a framed panel (each with its own caption baked into the art).

## The story

The last lantern of the Ember Festival burns out at midnight. **Bara the Ember Smith** — who forged every lantern in the court — and **Kirana the Moon Dancer** — who dances between them — fight for the right to light it.

## The fighters

| Fighter | Style | Signature |
|---|---|---|
| **Bara, the Ember Smith** | Heavy brawler — slower walk, harder hits | Forge Jab · Anvil Hook · Ember Uppercut (launcher) · **Forge Slam** (special) |
| **Kirana, the Moon Dancer** | Fast striker — quicker walk, longest kicks | Moon Flick · Crescent Kick · Spiral Sweep (launcher) · **Moon Spiral** (special) |

Every move has its own startup, active and recovery frames, reach, damage and knockback — the match-up is something you learn by playing it.

## Named systems

- **Ember Meter** — builds when you land hits, take hits, or block. A full meter unlocks your fighter's special move (Forge Slam / Moon Spiral), which spends the whole meter.
- **Lantern Taunt** — hold nothing, press T (P1) or O (P2): your fighter shows off and gains a big chunk of Ember — but stands wide open for 42 frames.
- **Lantern Break** — the hanging lanterns at the stage edges are breakable. Knock your rival into one and it shatters, dropping an Ember Orb worth +30 Ember to whoever catches it.
- **Last Ember** — below 25 health, your Ember builds twice as fast. A comeback is always on the table.
- **Perfect Guard** — raise your block in the 6 frames before a hit lands and you turn it aside completely: no chip damage, +12 Ember, and a gold "PERFECT GUARD!" ring on the spot.
- **Ember Overdrive** — throw your special with a full meter while below 25 health and it hits 1.5× as hard, with a longer splash cinematic and an "EMBER OVERDRIVE!" tag.
- **Lantern's Blessing** — stand close to an unbroken lantern and it feeds you Ember, +1 every 30 frames, with a gold glint to show it working.
- **Round Medals** — best of 3 rounds; a gold medal lights up under your health bar for every round you take.
- **The Gong of Dawn** — the great gong behind the fighters shimmers whenever a launcher or special lands.

## Controls

| | Move | Jump | Block | Jab | Heavy | Launcher | Special | Taunt |
|---|---|---|---|---|---|---|---|---|
| **P1 — Bara** | A / D | W | S | F | G | V | B | T |
| **P2 — Kirana** | ← / → | ↑ | ↓ | K | L | ; | P | O |

Click or press any key on the title screen to fight. `P` pauses, `R` rematches from the winner screen.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

No network requests, no build step, no cookies — just static files.

## Files

- `game/index.html` — the page and canvas
- `game/js/config.js` — arena, timing and balance constants
- `game/js/fighters.js` — Bara and Kirana: definitions, move lists, Ember Meter
- `game/js/moves.js` — attack resolution: hitboxes, block, hit-stun, launch
- `game/js/stage.js` — the Lantern Court: gong, crowd, breakable lanterns, Ember Orbs
- `game/js/input.js` — keyboard and mouse input for both players
- `game/js/render.js` — minifigure fighters, HUD, sparks, title and winner screens, move splashes
- `game/js/game.js` — the match: rounds, timer, hit-stop, physics
- `game/js/main.js` — entry point: 60 fps loop and the `?scene=` debug hook
- `game/title.webp` — the LEGO title art (Bara vs Kirana in the lantern court)
- `game/splash-bara-forge-slam.webp`, `game/splash-bara-ember-uppercut.webp`, `game/splash-kirana-moon-spiral.webp`, `game/splash-kirana-crescent-kick.webp` — the four LEGO signature-move cinematics
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code in a headless browser

Entry for the make.fun bounty [“Make the best two-player fighting game”](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200). MIT licensed.
