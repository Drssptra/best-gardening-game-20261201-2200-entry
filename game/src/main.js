// Verdant Acres — entry point: canvas loop, mouse + keyboard input, screens.
// ?shot=play|harvest|shop|autumn renders one staged frame (for screenshots)
// instead of starting the game. Exposes window.VERDANT for play-testing.

import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, UPGRADES, GRID_COLS, GRID_ROWS } from './data.js';
import {
  newGame, loadGame, saveGame, clearSave, buySeed, plantAt, waterAt,
  harvestAt, shovelAt, sprayAt, sellBasket, buyUpgrade, endDay,
} from './state.js';
import {
  render, plotIndexAt, seedRowAt, toolRowAt, upgradeRowAt,
  endDayButtonRect, sellButtonRect, muteButtonRect,
} from './render.js';
import { sfx, setMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGame();
let hasSave = false;
const saved = loadGame();
if (saved) { hasSave = true; state.hasSave = true; }

const ui = { mouse: { x: -1, y: -1 }, hoverPlot: -1 };
window.VERDANT = { get state() { return state; }, canvas };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: one staged frame, no loop, no save.
  const staged = stageShot(shot);
  state = staged.state;
  ui.mouse = staged.mouse;
  render(ctx, state, ui);
} else {
  requestAnimationFrame(frame);
}

function frame() {
  render(ctx, state, ui);
  if (state.picked && Date.now() - state.picked.t > 1200) state.picked = null;
  requestAnimationFrame(frame);
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (CANVAS_W / r.width),
    y: (e.clientY - r.top) * (CANVAS_H / r.height),
  };
}

function say(msg, sound) {
  if (!msg) return;
  state.log.unshift(msg);
  state.log = state.log.slice(0, 6);
  if (sound) sfx[sound]();
  saveGame(state);
}

canvas.addEventListener('mousemove', (e) => {
  ui.mouse = toGame(e);
  ui.hoverPlot = state.screen === 'play' ? plotIndexAt(ui.mouse.x, ui.mouse.y, state.upgrades.bed ? 5 : 4) : -1;
});

canvas.addEventListener('mouseleave', () => {
  ui.mouse = { x: -1, y: -1 };
  ui.hoverPlot = -1;
});

canvas.addEventListener('click', (e) => {
  const p = toGame(e);
  ui.mouse = p;
  if (state.screen === 'title') {
    const cx = CANVAS_W / 2;
    if (p.x > cx - 150 && p.x < cx + 150 && p.y > 288 + 100 && p.y < 288 + 100 + 54) {
      // title card is centred: button at card.y+288, card.y = (720-520)/2 = 100
      if (hasSave) {
        const s = loadGame();
        if (s) { state = s; state.hasSave = true; }
        else state.screen = 'play';
      } else {
        state.screen = 'play';
      }
      sfx.day();
    }
    return;
  }
  if (state.screen === 'season') {
    const cx = CANVAS_W / 2, cy = (CANVAS_H - 300) / 2;
    if (p.x > cx - 120 && p.x < cx + 120 && p.y > cy + 200 && p.y < cy + 250) {
      state.screen = 'play';
      sfx.click();
    }
    return;
  }
  if (state.screen === 'end') {
    const cx = CANVAS_W / 2;
    // Play Again button sits below the wrapped result text (1-3 lines);
    // accept clicks across its possible vertical span.
    if (p.x > cx - 130 && p.x < cx + 130 && p.y > 370 && p.y < 475) {
      clearSave();
      state = newGame();
      state.screen = 'play';
      hasSave = false;
      sfx.win();
    }
    return;
  }
  if (state.screen !== 'play') return;

  // Seed shop
  const seedId = seedRowAt(p.x, p.y);
  if (seedId) {
    if (state.selectedSeed === seedId && state.tool === 'plant') {
      say(buySeed(state, seedId), 'coin');
    } else {
      state.selectedSeed = seedId;
      state.tool = 'plant';
      sfx.click();
    }
    return;
  }
  // Tool rack
  const toolId = toolRowAt(p.x, p.y);
  if (toolId) {
    state.tool = toolId;
    sfx.click();
    return;
  }
  // Market sell
  const sb = sellButtonRect();
  if (p.x >= sb.x && p.x < sb.x + sb.w && p.y >= sb.y && p.y < sb.y + sb.h) {
    say(sellBasket(state), 'coin');
    return;
  }
  // Upgrades
  const upId = upgradeRowAt(p.x, p.y);
  if (upId) {
    const u = UPGRADES.find((x) => x.id === upId);
    say(buyUpgrade(state, upId, u.price), 'coin');
    return;
  }
  // End day
  const eb = endDayButtonRect();
  if (p.x >= eb.x && p.x < eb.x + eb.w && p.y >= eb.y && p.y < eb.y + eb.h) {
    endDay(state);
    sfx.day();
    return;
  }
  // Mute
  const mb = muteButtonRect();
  if (p.x >= mb.x && p.x < mb.x + mb.w && p.y >= mb.y && p.y < mb.y + mb.h) {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveGame(state);
    return;
  }
  // Garden beds
  const idx = plotIndexAt(p.x, p.y, state.upgrades.bed ? 5 : 4);
  if (idx >= 0 && idx < state.plots.length) {
    let msg = null, sound = 'click';
    if (state.tool === 'plant') { msg = plantAt(state, idx); sound = 'plant'; }
    else if (state.tool === 'water') { msg = waterAt(state, idx); sound = 'water'; }
    else if (state.tool === 'harvest') { msg = harvestAt(state, idx); sound = 'harvest'; }
    else if (state.tool === 'shovel') { msg = shovelAt(state, idx); sound = 'shovel'; }
    else if (state.tool === 'spray') { msg = sprayAt(state, idx); sound = 'spray'; }
    if (msg && (msg.startsWith('Not enough') || msg.startsWith('No ') || msg.endsWith('yet.') || msg.startsWith('That bed') || msg.startsWith('Nothing') || msg.startsWith('Already'))) sound = 'error';
    say(msg, sound);
  }
});

document.addEventListener('keydown', (e) => {
  if (shot) return;
  const k = e.key.toLowerCase();
  if (state.screen === 'title') {
    if (k === 'n' && hasSave) {
      clearSave();
      state = newGame();
      state.screen = 'play';
      hasSave = false;
    } else if (k === 'enter' || k === ' ') {
      if (hasSave) { const s = loadGame(); if (s) state = s; else state.screen = 'play'; }
      else state.screen = 'play';
      sfx.day();
    }
    return;
  }
  if (state.screen === 'season') {
    if (k === 'enter' || k === ' ') { state.screen = 'play'; sfx.click(); }
    return;
  }
  if (state.screen === 'end') {
    if (k === 'enter' || k === ' ') {
      clearSave();
      state = newGame();
      state.screen = 'play';
      hasSave = false;
      sfx.win();
    }
    return;
  }
  if (state.screen !== 'play') return;
  if (k >= '1' && k <= '6') {
    state.selectedSeed = CROP_ORDER[Number(k) - 1];
    state.tool = 'plant';
    sfx.click();
  } else if (k === 'w') { state.tool = 'water'; sfx.click(); }
  else if (k === 'h') { state.tool = 'harvest'; sfx.click(); }
  else if (k === 'x') { state.tool = 'shovel'; sfx.click(); }
  else if (k === 's') { state.tool = 'spray'; sfx.click(); }
  else if (k === ' ') { e.preventDefault(); endDay(state); sfx.day(); }
  else if (k === 'm') { state.muted = !state.muted; setMuted(state.muted); saveGame(state); }
});
