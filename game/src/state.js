// Verdant Acres — game state: creation, save/load, actions, day advance.
// A plot: { crop, growth, watered, pest } — growth counts watered days.
// growth >= crop.growDays means ripe. A pest left overnight eats the crop.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, TOTAL_DAYS, MASTER_GOAL_COINS,
  OBJECTIVE_TEMPLATES, PEST_NAMES, RAIN_CHANCE, PEST_CHANCE_PER_CROP,
  SAVE_KEY, START_COINS, START_SEEDS, seasonForDay, sellPrice,
} from './data.js';

export function emptyPlot() {
  return { crop: null, growth: 0, watered: false, pest: null };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < 24; i++) plots.push(emptyPlot());
  const state = {
    screen: 'title', // title | play | season | end
    coins: START_COINS,
    day: 1,
    seeds: { ...START_SEEDS },
    basket: {},
    plots,
    upgrades: {},
    tool: 'water',
    selectedSeed: 'tomato',
    objective: null,
    earnedToday: 0,
    harvestedToday: 0,
    plantedToday: 0,
    wateredToday: 0,
    weather: 'sunny', // sunny | rain
    log: ['Welcome to Verdant Acres! Buy seeds, plant, water, harvest, sell.'],
    stats: { planted: 0, harvested: 0, earned: 0, sold: 0, pests: 0 },
    seasonNote: '',
    endNote: '',
    muted: false,
    picked: null, // last harvest popup {text, t}
  };
  state.objective = rollObjective(state, 0);
  return state;
}

export function rollObjective(state, seedN) {
  const t = OBJECTIVE_TEMPLATES[(state.day + seedN) % OBJECTIVE_TEMPLATES.length];
  return { kind: t.kind, count: t.count, reward: t.reward, have: 0, done: false };
}

export function objectiveLabel(o) {
  if (!o) return '';
  const what = o.kind === 'harvest' ? 'Harvest' : o.kind === 'plant' ? 'Plant' : o.kind === 'water' ? 'Water' : 'Earn';
  const unit = o.kind === 'earn' ? ' coins' : o.kind === 'water' ? ' beds' : ' crops';
  return `${what} ${o.count}${unit} today — reward ${o.reward}c`;
}

export function trackObjective(state, kind, n) {
  const o = state.objective;
  if (!o || o.done || o.kind !== kind) return;
  o.have += n;
  if (o.have >= o.count) {
    o.done = true;
    state.coins += o.reward;
    state.stats.earned += o.reward;
    state.log.unshift(`Objective complete! +${o.reward} coins.`);
  }
}

export function saveGame(state) {
  try {
    const { screen, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...rest, screen: 'play' }));
  } catch { /* storage unavailable — the game still plays */ }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.plots) || typeof s.coins !== 'number') return null;
    s.screen = 'play';
    s.picked = null;
    return s;
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(state) {
  let v = 0;
  for (const [id, n] of Object.entries(state.basket)) v += sellPrice(CROPS[id], state.day) * n;
  return v;
}

export function isRipe(plot) {
  return plot.crop && plot.growth >= CROPS[plot.crop].growDays;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const c = CROPS[plot.crop];
  const f = plot.growth / c.growDays;
  if (f <= 0) return 0;
  if (f < 0.5) return 1;
  if (f < 1) return 2;
  return 3;
}

// ---- player actions (each returns a message for the log, or null) ----

export function buySeed(state, cropId) {
  const c = CROPS[cropId];
  if (state.coins < c.seedPrice) return `Not enough coins for ${c.name} seeds (${c.seedPrice}c).`;
  state.coins -= c.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  state.selectedSeed = cropId;
  return `Bought 1 ${c.name} seed for ${c.seedPrice}c.`;
}

export function plantAt(state, idx) {
  const plot = state.plots[idx];
  if (!plot) return null;
  if (plot.crop) return 'That bed is already planted.';
  const seed = state.selectedSeed;
  if ((state.seeds[seed] || 0) <= 0) return `No ${CROPS[seed].name} seeds — buy some in the Seed Shop.`;
  state.seeds[seed] -= 1;
  plot.crop = seed;
  plot.growth = 0;
  plot.watered = false;
  plot.pest = null;
  state.plantedToday += 1;
  state.stats.planted += 1;
  trackObjective(state, 'plant', 1);
  return `Planted ${CROPS[seed].name}. Water it!`;
}

export function waterAt(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return 'Nothing to water there.';
  if (plot.watered) return 'Already watered today.';
  plot.watered = true;
  state.wateredToday += 1;
  trackObjective(state, 'water', 1);
  return `Watered the ${CROPS[plot.crop].name}.`;
}

export function harvestAt(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return 'Nothing to harvest there.';
  if (!isRipe(plot)) return `${CROPS[plot.crop].name} is not ripe yet (${plot.growth}/${CROPS[plot.crop].growDays} days).`;
  const c = CROPS[plot.crop];
  const n = c.yield + (state.upgrades.trowel ? 1 : 0);
  state.basket[plot.crop] = (state.basket[plot.crop] || 0) + n;
  state.harvestedToday += 1;
  state.stats.harvested += n;
  state.picked = { text: `+${n} ${c.name}`, t: Date.now() };
  const name = c.name;
  state.plots[idx] = emptyPlot();
  trackObjective(state, 'harvest', 1);
  return `Harvested ${n} ${name} — sell them at the Market!`;
}

export function shovelAt(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return 'That bed is already empty.';
  const name = CROPS[plot.crop].name;
  state.plots[idx] = emptyPlot();
  return `Cleared the ${name}.`;
}

export function sprayAt(state, idx) {
  const plot = state.plots[idx];
  if (!plot || !plot.crop) return 'Nothing to spray there.';
  if (!plot.pest) return 'No pests on that bed.';
  const pest = plot.pest;
  plot.pest = null;
  state.stats.pests += 1;
  return `Sprayed away the ${pest}!`;
}

export function sellBasket(state) {
  const n = basketCount(state);
  if (n === 0) return 'Your basket is empty — harvest something first.';
  const v = basketValue(state);
  state.coins += v;
  state.stats.earned += v;
  state.stats.sold += n;
  state.earnedToday += v;
  state.basket = {};
  trackObjective(state, 'earn', v);
  return `Sold ${n} fruits for ${v} coins!`;
}

export function buyUpgrade(state, id, price) {
  if (state.upgrades[id]) return 'Already owned.';
  if (state.coins < price) return `Not enough coins (${price}c needed).`;
  state.coins -= price;
  state.upgrades[id] = true;
  if (id === 'bed') {
    for (let i = 0; i < 6; i++) state.plots.push(emptyPlot());
  }
  return 'Upgrade bought!';
}

// ---- the day cycle ----

export function endDay(state) {
  const season = seasonForDay(state.day);
  const rain = Math.random() < RAIN_CHANCE;
  state.weather = rain ? 'rain' : 'sunny';
  const lines = [];

  if (rain) {
    for (const p of state.plots) if (p.crop) p.watered = true;
    lines.push('Rain fell overnight — every bed is watered!');
  }
  if (state.upgrades.sprinkler) {
    for (const p of state.plots) if (p.crop) p.watered = true;
    lines.push('Sprinklers watered every bed.');
  }

  // Growth: watered crops grow; compost adds a bonus day of growth.
  for (const p of state.plots) {
    if (!p.crop) continue;
    if (p.watered) {
      p.growth += 1;
      if (state.upgrades.compost) p.growth += 1;
    }
    p.watered = false;
  }

  // Pests: new ones arrive, old ones eat their crop.
  for (let i = 0; i < state.plots.length; i++) {
    const p = state.plots[i];
    if (!p.crop) continue;
    if (p.pest) {
      const name = CROPS[p.crop].name;
      state.plots[i] = emptyPlot();
      lines.push(`Pests ate your ${name}! Spray them next time.`);
    } else if (Math.random() < PEST_CHANCE_PER_CROP) {
      p.pest = PEST_NAMES[Math.floor(Math.random() * PEST_NAMES.length)];
      lines.push(`Pests spotted: ${p.pest} on the ${CROPS[p.crop].name}!`);
    }
  }

  // Objective settles, then a fresh one for the new day.
  if (state.objective && !state.objective.done) {
    lines.push(`Objective missed: ${objectiveLabel(state.objective)}.`);
  }
  state.day += 1;
  state.earnedToday = 0;
  state.harvestedToday = 0;
  state.plantedToday = 0;
  state.wateredToday = 0;

  if (state.day > TOTAL_DAYS) {
    const won = state.coins >= MASTER_GOAL_COINS;
    state.endNote = won
      ? `MASTER GARDENER! You finished with ${state.coins} coins — the ${MASTER_GOAL_COINS}-coin goal is beaten. The valley sings your name.`
      : `The year ends with ${state.coins} coins — short of the ${MASTER_GOAL_COINS}-coin Master Gardener goal. The soil remembers; try again next spring!`;
    state.screen = 'end';
    state.log.unshift(...lines.reverse());
    saveGame(state);
    return;
  }

  state.objective = rollObjective(state, state.day);
  const newSeason = seasonForDay(state.day);
  if (newSeason.id !== season.id) {
    state.seasonNote = `${newSeason.name} arrives! ${seasonalTip(newSeason.id)}`;
    state.screen = 'season';
  }
  state.log.unshift(...lines.reverse());
  state.log.unshift(`Day ${state.day} — ${newSeason.name}, day ${((state.day - 1) % DAYS_PER_SEASON) + 1} of ${DAYS_PER_SEASON}.`);
  saveGame(state);
}

function seasonalTip(id) {
  if (id === 'spring') return 'Strawberries love the spring rain.';
  if (id === 'summer') return 'Corn and sunflowers pay best now.';
  if (id === 'autumn') return 'Pumpkins are the autumn jackpot.';
  return 'Only hardy carrots grow in the snow.';
}

export function cropNames() {
  return CROP_ORDER;
}
