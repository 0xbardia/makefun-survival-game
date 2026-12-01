// Emberwood — tuning constants, recipes and world rules. One job: every number
// the rest of the game agrees on lives here, so balancing is a single edit.
export const WORLD = { width: 2600, height: 1900 };
export const DAY_LENGTH = 240; // seconds per full day/night cycle
export const PLAYER_SPEED = 178;
export const PLAYER_RADIUS = 16;
export const SWING_RANGE = 74;
export const SWING_ARC = 1.15; // radians either side of the aim direction
export const SWING_COOLDOWN = 0.42;
export const GATHER_RANGE = 86;

export const DAY_PHASES = [
  { name: 'Dawn', from: 0, to: 25, light: 0.55 },
  { name: 'Day', from: 25, to: 140, light: 1.0 },
  { name: 'Dusk', from: 140, to: 170, light: 0.5 },
  { name: 'Night', from: 170, to: 225, light: 0.12 },
  { name: 'Dawn', from: 225, to: 240, light: 0.55 },
];

export const HUNGER_DRAIN_PER_SECOND = 100 / 360;
export const WARMTH_NIGHT_DRAIN = 1.35;
export const WARMTH_RAIN_EXTRA = 0.6;
export const WARMTH_FIRE_GAIN = 7;
export const WARMTH_SHELTER_GAIN = 4;
export const STARVE_DAMAGE = 1.6;
export const FREEZE_DAMAGE = 2.1;
export const FED_REGEN = 1.1;

export const CAMPFIRE_LIGHT_RADIUS = 260;
export const CAMPFIRE_WOLF_KEEPOUT = 190;
export const CAMPFIRE_FUEL_SECONDS = 180;
export const WOOD_FUEL_SECONDS = 60;

export const WOLF = {
  hp: 30,
  speed: 128,
  biteDamage: 8,
  biteCooldown: 1.1,
  axeDamage: 12,
  handDamage: 5,
  sightRange: 520,
};

export const RECIPES = {
  campfire: {
    label: 'Campfire',
    key: '1',
    cost: { wood: 5, stone: 3 },
    hint: 'light, warmth, keeps wolves back',
  },
  axe: {
    label: 'Stone Axe',
    key: '2',
    cost: { wood: 2, stone: 2 },
    hint: 'chop faster, fight wolves',
  },
  shelter: {
    label: 'Lean-to Shelter',
    key: '3',
    cost: { wood: 8, fiber: 4 },
    hint: 'sleep through the night',
  },
};

export const COOK_COST = { berry: 3 }; // 3 raw berries -> 1 hearty cooked meal
export const BERRY_HUNGER = 18;
export const MEAL_HUNGER = 45;
export const MEAL_HEAL = 8;
export const MEAT_HUNGER = 12; // raw wolf meat, barely worth it uncooked

export const ITEM_LABELS = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berries',
  fiber: 'Fiber',
  meat: 'Wolf Meat',
  meal: 'Cooked Meal',
};

export const ITEM_COLORS = {
  wood: '#b07a3e',
  stone: '#9aa3ad',
  berry: '#c94f6d',
  fiber: '#7fae5a',
  meat: '#a8564a',
  meal: '#e0a458',
};
