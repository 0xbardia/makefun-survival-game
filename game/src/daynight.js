// Emberwood — the clock, the light, and the weather. One job: turn the
// game's elapsed time into a phase of day, a darkness level, and rain.
import { DAY_LENGTH, DAY_PHASES } from './config.js';
import { range } from './random.js';

/** Time of day in seconds, 0..DAY_LENGTH. */
export function timeOfDay(game) {
  return game.time % DAY_LENGTH;
}

/** The current phase: name, and light from 0 (pitch dark) to 1 (full day). */
export function currentPhase(game) {
  const t = timeOfDay(game);
  for (const phase of DAY_PHASES) {
    if (t >= phase.from && t < phase.to) return phase;
  }
  return DAY_PHASES[1];
}

export function isNight(game) {
  return currentPhase(game).name === 'Night';
}

/** Smooth darkness 0..1, eased between phases so dusk and dawn fade. */
export function darknessAt(game) {
  const t = timeOfDay(game);
  // Piecewise light curve, eased at the joins: day 0, dusk ramps, night 0.88.
  const points = [
    [0, 0.45], [25, 0], [140, 0], [170, 0.88], [225, 0.88], [240, 0.45],
  ];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [t0, d0] = points[i];
    const [t1, d1] = points[i + 1];
    if (t >= t0 && t <= t1) {
      const f = (t - t0) / (t1 - t0);
      const eased = f * f * (3 - 2 * f);
      return d0 + (d1 - d0) * eased;
    }
  }
  return 0;
}

/** Roll the weather for a new day: sometimes it rains for a stretch. */
export function rollWeather(game) {
  const rng = game.rng;
  if (rng() < 0.35) {
    game.weather.rainStart = range(rng, 20, 90);
    game.weather.rainEnd = game.weather.rainStart + range(rng, 40, 110);
  } else {
    game.weather.rainStart = -1;
    game.weather.rainEnd = -1;
  }
}

/** Is it raining right now? */
export function isRaining(game) {
  const t = timeOfDay(game);
  return game.weather.rainStart >= 0 && t >= game.weather.rainStart && t < game.weather.rainEnd;
}

/** Rain intensity 0..1, fading in and out at the edges of the shower. */
export function rainLevel(game) {
  if (!isRaining(game)) return 0;
  const t = timeOfDay(game);
  const { rainStart, rainEnd } = game.weather;
  const fadeIn = Math.min(1, (t - rainStart) / 8);
  const fadeOut = Math.min(1, (rainEnd - t) / 8);
  return Math.min(fadeIn, fadeOut);
}

/** Human clock label for the HUD, e.g. "Day 2 — Night". */
export function clockLabel(game) {
  return `Day ${game.day} — ${currentPhase(game).name}`;
}
