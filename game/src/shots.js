// Verdant Acres — staged scenes for the entry screenshots. Each shot builds
// a fixed, hand-arranged garden state (no randomness) so the screenshots are
// deterministic renders of the game's own code. ?shot=play|harvest|shop|autumn

import { CROPS, CROP_ORDER } from './data.js';
import { newGame, emptyPlot, rollObjective } from './state.js';

function setPlot(state, idx, crop, growth, watered, pest) {
  state.plots[idx] = { crop, growth, watered: !!watered, pest: pest || null };
}

// The cover: mid-play, summer day 12, beds at every growth stage, watering
// can in hand over the garden, two pests, a full basket, calendar mid-year.
export function stagePlay() {
  const s = newGame();
  s.screen = 'play';
  s.day = 12;
  s.coins = 342;
  s.weather = 'sunny';
  s.seeds = { tomato: 4, carrot: 6, strawberry: 2, corn: 5, pumpkin: 1, sunflower: 3 };
  s.basket = { tomato: 4, carrot: 6, sunflower: 2 };
  s.upgrades = { sprinkler: true };
  s.tool = 'water';
  s.selectedSeed = 'corn';
  s.objective = { kind: 'harvest', count: 6, reward: 45, have: 4, done: false };
  const plan = [
    ['tomato', 3, true, null], ['tomato', 3, true, null], ['tomato', 2, true, null],
    ['carrot', 2, true, null], ['carrot', 1, false, null], ['carrot', 0, false, null],
    ['corn', 4, true, null], ['corn', 4, true, 'Aphid Swarm'], ['corn', 2, true, null],
    ['strawberry', 4, true, null], ['strawberry', 3, false, null], ['strawberry', 1, true, null],
    ['sunflower', 3, true, null], ['sunflower', 3, true, null], ['sunflower', 2, false, 'Slugs'],
    ['pumpkin', 2, true, null], ['pumpkin', 1, false, null], [null, 0, false, null],
    ['tomato', 1, true, null], ['carrot', 2, true, null], ['corn', 3, true, null],
    ['sunflower', 0, false, null], [null, 0, false, null], ['carrot', 2, true, null],
  ];
  plan.forEach(([crop, growth, watered, pest], i) => {
    if (crop) setPlot(s, i, crop, growth, watered, pest);
  });
  s.log = ['Harvested 2 Corn — sell them at the Market!', 'Pests spotted: Aphid Swarm on the Corn!'];
  // cursor parked mid-garden, watering can in hand
  return { state: s, mouse: { x: 560, y: 300 } };
}

// Harvest rush: almost every bed ripe and glowing, basket overflowing.
export function stageHarvest() {
  const s = newGame();
  s.screen = 'play';
  s.day = 9;
  s.coins = 518;
  s.weather = 'sunny';
  s.seeds = { tomato: 8, carrot: 10, strawberry: 4, corn: 6, pumpkin: 0, sunflower: 5 };
  s.basket = { tomato: 8, carrot: 10, corn: 6, strawberry: 4 };
  s.upgrades = { trowel: true, compost: true };
  s.tool = 'harvest';
  s.selectedSeed = 'tomato';
  s.objective = { kind: 'harvest', count: 6, reward: 45, have: 5, done: false };
  const ripe = ['tomato', 'carrot', 'corn', 'strawberry', 'sunflower', 'tomato'];
  for (let i = 0; i < 24; i++) {
    const crop = ripe[i % ripe.length];
    setPlot(s, i, crop, CROPS[crop].growDays, i % 3 !== 0, null);
  }
  setPlot(s, 5, 'corn', 4, true, 'Cabbage Moth');
  s.log = ['So many ripe crops! Harvest them all before nightfall.', 'Golden Trowel: every harvest yields +1 fruit.'];
  return { state: s, mouse: { x: 420, y: 250 } };
}

// Market day: rain, basket full, upgrades panel the focus, coins high.
export function stageShop() {
  const s = newGame();
  s.screen = 'play';
  s.day = 16;
  s.coins = 486;
  s.weather = 'rain';
  s.seeds = { tomato: 3, carrot: 4, strawberry: 1, corn: 2, pumpkin: 3, sunflower: 2 };
  s.basket = { pumpkin: 3, corn: 8, tomato: 6, sunflower: 4 };
  s.upgrades = { sprinkler: true, compost: true };
  s.tool = 'plant';
  s.selectedSeed = 'pumpkin';
  s.objective = { kind: 'earn', count: 120, reward: 40, have: 86, done: false };
  const plan = [
    ['pumpkin', 5, true, null], ['pumpkin', 4, true, null], ['pumpkin', 3, true, null],
    ['corn', 2, true, null], ['corn', 4, true, null], ['tomato', 1, true, null],
    ['sunflower', 3, true, null], ['sunflower', 2, true, null], ['carrot', 2, true, null],
    ['tomato', 3, true, null], ['carrot', 1, false, null], [null, 0, false, null],
    ['pumpkin', 2, true, null], ['corn', 1, true, null], ['tomato', 0, false, null],
    [null, 0, false, null], ['carrot', 2, true, null], ['sunflower', 1, true, null],
    ['tomato', 2, true, null], ['corn', 3, true, null], ['pumpkin', 1, true, null],
    ['sunflower', 3, true, null], [null, 0, false, null], ['carrot', 0, false, null],
  ];
  plan.forEach(([crop, growth, watered, pest], i) => {
    if (crop) setPlot(s, i, crop, growth, watered, pest);
  });
  s.log = ['Rain fell overnight — every bed is watered!', 'Sold 12 fruits for 214 coins!'];
  // cursor parked on the empty stretch of the bottom bar, clear of panels
  return { state: s, mouse: { x: 640, y: 660 } };
}

// Autumn bounty: late year, pumpkins everywhere, calendar nearly full.
export function stageAutumn() {
  const s = newGame();
  s.screen = 'play';
  s.day = 20;
  s.coins = 812;
  s.weather = 'sunny';
  s.seeds = { tomato: 1, carrot: 8, strawberry: 0, corn: 1, pumpkin: 6, sunflower: 2 };
  s.basket = { pumpkin: 5, carrot: 8 };
  s.upgrades = { sprinkler: true, compost: true, trowel: true, bed: true };
  s.tool = 'harvest';
  s.selectedSeed = 'pumpkin';
  s.objective = { kind: 'earn', count: 120, reward: 40, have: 104, done: false };
  // 30 plots now (5th row unlocked)
  for (let i = 0; i < 6; i++) s.plots.push(emptyPlot());
  const plan = [
    ['pumpkin', 5, true, null], ['pumpkin', 5, true, null], ['pumpkin', 4, true, null],
    ['pumpkin', 3, false, null], ['carrot', 2, true, null], ['carrot', 2, true, null],
    ['pumpkin', 5, true, 'Leaf Beetles'], ['pumpkin', 2, true, null], ['sunflower', 3, true, null],
    ['carrot', 2, true, null], ['carrot', 1, false, null], ['pumpkin', 4, true, null],
    ['pumpkin', 1, true, null], ['carrot', 2, true, null], ['sunflower', 3, true, null],
    ['pumpkin', 5, true, null], ['carrot', 0, false, null], ['pumpkin', 3, true, null],
    ['carrot', 2, true, null], ['pumpkin', 4, true, null], ['pumpkin', 2, true, null],
    ['carrot', 2, true, null], ['sunflower', 2, true, null], ['pumpkin', 5, true, null],
    ['pumpkin', 3, true, null], ['carrot', 1, true, null], ['pumpkin', 2, true, null],
    ['carrot', 2, true, null], ['pumpkin', 4, true, null], ['sunflower', 3, true, null],
  ];
  plan.forEach(([crop, growth, watered, pest], i) => {
    if (crop) setPlot(s, i, crop, growth, watered, pest);
  });
  s.log = ['Autumn bounty! Pumpkins pay 45c each — 67c in season!', 'Only 8 days left to reach 1000 coins.'];
  return { state: s, mouse: { x: 700, y: 350 } };
}

export function stageShot(name) {
  if (name === 'harvest') return stageHarvest();
  if (name === 'shop') return stageShop();
  if (name === 'autumn') return stageAutumn();
  return stagePlay();
}
