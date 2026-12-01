# Emberwood

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/0xbardia/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/0xbardia/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D top-down survival game for the make.fun
"Make the best survival game" bounty (`best-survival-game-20261130-2200`).

You are Wren, a forager stranded in an old pine wood. Gather wood, stone,
berries and fiber by day; craft a campfire, a stone axe and a lean-to
shelter; cook meals at the fire; and survive the grey wolves that come with
the night. See [GAME.md](GAME.md) for the full rules.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open the page in desktop Chrome. No build step, no network requests:
`game/index.html` and its ES modules are the whole game. All art is drawn
procedurally on canvas and all sounds are synthesized with WebAudio.

## Shots

The screenshots in `screenshots/` are real renders of the game's own code,
taken in a browser from the deterministic scenes behind `?shot=`:

| scene | query | what it shows |
|---|---|---|
| title | `?shot=start&seed=1` | the title screen over a dawn wood |
| cover | `?shot=day&seed=1` | midday, campfire built, full pack, HUD |
| night | `?shot=night&seed=1` | deep night, wolves circling the firelight |
| gather | `?shot=gather&seed=1` | early morning, gathering by the pond |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `buildDossier` from
`vendor/makefun-game.ts`.

## Layout

```
main.ts            the hand-in program (Node 22, standard library only)
vendor/            make.fun's dossier library, copied from the kit unchanged
game/
  index.html       the page
  src/
    main.js        canvas, loop, screens, ?shot= staging
    engine.js      game state and the fixed-step simulation
    config.js      tuning, recipes, world rules
    random.js      seeded RNG (same seed, same wood)
    world.js       the wood: trees, rocks, bushes, pond, regrowth
    player.js      Wren: moving, swinging, eating, taking damage
    daynight.js    the clock, the light, the weather
    enemies.js     the grey wolves
    inventory.js   the pack
    craft.js       campfire, axe, shelter, cooking, feeding the fire
    hud.js         health / hunger / warmth, clock, pack, messages
    render.js      the look of the wood, firelight, rain, night
    shots.js       the deterministic screenshot scenes and autopilot
    audio.js       synthesized WebAudio sounds, fire crackle bed
    input.js       keyboard and mouse state
screenshots/      4 real renders, first by name is the cover
```

## License

MIT — see [LICENSE](LICENSE).
