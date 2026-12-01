// Verdant Acres — game data: crops, seasons, tools, upgrades, objectives.
// Balance notes: a crop pays back roughly 2-3x its seed price; in-season
// harvests pay 1.5x. A season is 7 days, the year is 28 days, and the
// Master Gardener goal (1000 coins by end of Autumn) is judged on day 28.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Garden grid: 6 beds across, 4 down (a 5th row unlocks with the Extra Bed Row).
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const GRID_X = 208;
export const GRID_Y = 96;
export const PLOT_W = 138;
export const PLOT_H = 100;
export const PLOT_GAP = 6;

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const MASTER_GOAL_COINS = 1000;
export const START_COINS = 60;
export const START_SEEDS = { tomato: 2, carrot: 2, sunflower: 1 };
export const SEASON_BONUS = 1.5;
export const RAIN_CHANCE = 0.22;
export const PEST_CHANCE_PER_CROP = 0.12;
export const SAVE_KEY = 'verdant-acres-save-v1';

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe8a8', soil: '#7a5230', accent: '#ff8fb3', light: '#eaf7dc', dark: '#3f7d2c' },
  { id: 'summer', name: 'Summer', sky: '#ffe9a8', soil: '#8a5a33', accent: '#ffb703', light: '#fdf3c4', dark: '#8a6d00' },
  { id: 'autumn', name: 'Autumn', sky: '#f6c89f', soil: '#6e4a2c', accent: '#e07840', light: '#fde8d8', dark: '#7c3a12' },
  { id: 'winter', name: 'Winter', sky: '#cfe6f5', soil: '#5d4632', accent: '#7fb3d5', light: '#dceefb', dark: '#2f5d7d' },
];

export function seasonForDay(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// growDays: watered days to maturity. yield: fruits per harvest.
export const CROPS = {
  tomato:     { id: 'tomato',     name: 'Tomato',     seedPrice: 8,  sell: 22, growDays: 3, yield: 2, seasons: ['spring', 'summer'],          blurb: 'Fast & juicy',     leaf: '#3f9e3f', fruit: '#e23b2e', seed: '#c0392b' },
  carrot:     { id: 'carrot',     name: 'Carrot',     seedPrice: 5,  sell: 14, growDays: 2, yield: 2, seasons: ['spring', 'summer', 'autumn', 'winter'], blurb: 'Grows anywhere', leaf: '#4caf50', fruit: '#ff7f2a', seed: '#e67e22' },
  strawberry: { id: 'strawberry', name: 'Strawberry', seedPrice: 12, sell: 32, growDays: 4, yield: 2, seasons: ['spring'],                    blurb: 'Spring sweetheart', leaf: '#2f8f3a', fruit: '#ff2e63', seed: '#d6336c' },
  corn:       { id: 'corn',       name: 'Corn',       seedPrice: 10, sell: 26, growDays: 4, yield: 2, seasons: ['summer'],                    blurb: 'Tall summer gold',  leaf: '#5da244', fruit: '#ffd23f', seed: '#f2c200' },
  pumpkin:    { id: 'pumpkin',    name: 'Pumpkin',    seedPrice: 15, sell: 45, growDays: 5, yield: 1, seasons: ['autumn'],                    blurb: 'Autumn jackpot',    leaf: '#3e8e41', fruit: '#ff8c1a', seed: '#e67e22' },
  sunflower:  { id: 'sunflower',  name: 'Sunflower',  seedPrice: 7,  sell: 20, growDays: 3, yield: 2, seasons: ['summer', 'autumn'],          blurb: 'Sunny & steady',    leaf: '#4c9a3f', fruit: '#ffc93c', seed: '#8d6e63' },
};

export const CROP_ORDER = ['tomato', 'carrot', 'strawberry', 'corn', 'pumpkin', 'sunflower'];

export function isInSeason(crop, day) {
  return crop.seasons.includes(seasonForDay(day).id);
}

export function sellPrice(crop, day) {
  return isInSeason(crop, day) ? Math.round(crop.sell * SEASON_BONUS) : crop.sell;
}

// Hand tools. The watering can is drawn at the cursor when selected.
export const TOOLS = [
  { id: 'water',   name: 'Watering Can', key: 'W', blurb: 'Click a bed to water it' },
  { id: 'harvest', name: 'Harvest Basket', key: 'H', blurb: 'Click ripe crops to pick them' },
  { id: 'shovel',  name: 'Shovel',       key: 'X', blurb: 'Clear a bed' },
  { id: 'spray',   name: 'Bug Spray',    key: 'S', blurb: 'Chase pests off a bed' },
];

// One-time upgrades sold in the market panel.
export const UPGRADES = [
  { id: 'sprinkler', name: 'Sprinkler',     price: 150, blurb: 'Waters every bed each morning, free' },
  { id: 'compost',   name: 'Compost Bin',   price: 120, blurb: 'Crops grow 1 day faster, forever' },
  { id: 'trowel',    name: 'Golden Trowel', price: 200, blurb: 'Every harvest yields +1 fruit' },
  { id: 'bed',       name: 'Extra Bed Row', price: 250, blurb: 'Unlocks a 5th row of beds (6 more plots)' },
];

export const OBJECTIVE_TEMPLATES = [
  { kind: 'harvest', count: 4,  reward: 30 },
  { kind: 'harvest', count: 6,  reward: 45 },
  { kind: 'plant',   count: 6,  reward: 25 },
  { kind: 'plant',   count: 8,  reward: 35 },
  { kind: 'earn',    count: 80, reward: 25 },
  { kind: 'earn',    count: 120, reward: 40 },
  { kind: 'water',   count: 10, reward: 20 },
];

export const PEST_NAMES = ['Aphid Swarm', 'Slugs', 'Cabbage Moth', 'Leaf Beetles'];
