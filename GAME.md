# Emberwood — survive the long night

You are Wren, a forager whose cart broke down in an old pine wood. There is
no way out but through: gather by day, build by dusk, and hold the night
against the grey wolves until dawn. How many dawns can you greet?

## How to play

- **Move** with WASD or the arrow keys. **Aim** with the mouse.
- **Click** (or hold) to swing your hands — or your stone axe — at trees,
  rocks, berry bushes and tall grass. Everything you gather goes in your pack.
- **1 — Campfire** (5 wood + 3 stone): light and warmth. Its glow holds the
  wolves back. Feed it with **E** when it runs low, and cook at it with **4**.
- **2 — Stone Axe** (2 wood + 2 stone): chop twice as fast, hit twice as hard.
- **3 — Lean-to Shelter** (8 wood + 4 fiber): press **E** inside it at night
  to sleep until dawn.
- **4 — Cook a meal** at a lit campfire (3 berries): restores far more hunger
  than raw berries, and a little health.
- **F** eat berries, **G** eat a cooked meal, **H** eat raw meat (a gamble).
- **E** near a campfire feeds it wood; near a shelter at night, you sleep.

## The rules of the wood

- **Hunger** always drains. At zero, you starve. Berries help; a cooked meal
  helps much more.
- **Warmth** drains at night, faster in the rain. Stand by a fire or in a
  shelter to warm up. At zero warmth, the cold hurts you.
- **Wolves** come at nightfall — more of them every night you survive. They
  circle a campfire's light, waiting for you to stray. An axe drives them off,
  and a slain wolf leaves meat behind.
- **Days** last four minutes: dawn, day, dusk, night. The wood changes with
  the light — what is safe at noon is not safe at midnight.
- Trees, bushes and rocks regrow over time, so the wood never runs dry — but
  every choice spends one resource to save another: wood for the fire or for
  the shelter, berries to eat now or to cook for later.

## The details

- An original 2D top-down survival game, drawn entirely in code on canvas.
  No image, sound or font files: every tree, wolf and flame is drawn
  procedurally, and every sound is synthesized with WebAudio.
- Keyboard and mouse controls; runs offline from static files, no network
  requests.
- Deterministic screenshot scenes: `?shot=start`, `?shot=day`,
  `?shot=night` and `?shot=gather` (with `&seed=1`) replay the same seeded
  game through the real rules, so the pictures are true frames of play.
