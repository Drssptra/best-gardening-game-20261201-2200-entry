// Verdant Acres — canvas renderer. One 1280x720 frame: HUD, seed shop,
// tool rack, garden beds, market, upgrades, year calendar, bottom bar,
// title / season / end overlays, and the hand tool drawn at the cursor.

import {
  CANVAS_W, CANVAS_H, GRID_COLS, GRID_X, GRID_Y, PLOT_W, PLOT_H, PLOT_GAP,
  CROPS, CROP_ORDER, DAYS_PER_SEASON, TOTAL_DAYS, MASTER_GOAL_COINS,
  SEASONS, TOOLS, UPGRADES, seasonForDay, dayInSeason, isInSeason, sellPrice,
} from './data.js';
import { basketCount, basketValue, growthStage, isRipe, objectiveLabel } from './state.js';

export const LEFT_X = 8, LEFT_W = 192;
export const RIGHT_X = 1076, RIGHT_W = 196;
export const BAR_Y = 648, BAR_H = 64;

// ---- tiny drawing helpers ----
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function text(c, s, x, y, size, color, weight = 'bold', align = 'left') {
  c.fillStyle = color;
  c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillText(s, x, y);
}

function panel(c, x, y, w, h, fill, stroke = '#00000022') {
  rr(c, x, y, w, h, 10);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = 1;
  c.stroke();
}

// ---- hit testing (shared with input) ----
export function plotIndexAt(x, y, rows) {
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const px = GRID_X + col * (PLOT_W + PLOT_GAP);
      const py = GRID_Y + r * (PLOT_H + PLOT_GAP);
      if (x >= px && x < px + PLOT_W && y >= py && y < py + PLOT_H) return r * GRID_COLS + col;
    }
  }
  return -1;
}

export function seedRowAt(x, y) {
  const top = 100;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const ry = top + i * 52;
    if (x >= LEFT_X + 8 && x < LEFT_X + LEFT_W - 8 && y >= ry && y < ry + 48) return CROP_ORDER[i];
  }
  return null;
}

export function toolRowAt(x, y) {
  const top = 452;
  const tools = [{ id: 'plant', name: 'Plant Seeds', key: '1-6' }, ...TOOLS];
  for (let i = 0; i < tools.length; i++) {
    const ry = top + i * 34;
    if (x >= LEFT_X + 8 && x < LEFT_X + LEFT_W - 8 && y >= ry && y < ry + 30) return tools[i].id;
  }
  return null;
}

export function upgradeRowAt(x, y) {
  const top = 268;
  for (let i = 0; i < UPGRADES.length; i++) {
    const ry = top + i * 62;
    if (x >= RIGHT_X + 8 && x < RIGHT_X + RIGHT_W - 8 && y >= ry && y < ry + 58) return UPGRADES[i].id;
  }
  return null;
}

export function endDayButtonRect() {
  return { x: 796, y: BAR_Y + 8, w: 168, h: 48 };
}

export function sellButtonRect() {
  return { x: RIGHT_X + 8, y: 196, w: RIGHT_W - 16, h: 40 };
}

export function muteButtonRect() {
  return { x: 1000, y: BAR_Y + 8, w: 52, h: 48 };
}

// ---- the frame ----
export function render(c, s, ui) {
  const season = seasonForDay(s.day);
  c.fillStyle = season.sky;
  c.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // soft sun + grass wash behind the garden
  c.fillStyle = '#fff8d066';
  c.beginPath(); c.arc(1200, 40, 26, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#00000010';
  c.fillRect(GRID_X - 12, GRID_Y - 12, GRID_COLS * (PLOT_W + PLOT_GAP) + 4, 4 * (PLOT_H + PLOT_GAP) + 4 + (s.upgrades.bed ? PLOT_H + PLOT_GAP : 0));

  drawHUD(c, s, season);
  drawShop(c, s);
  drawTools(c, s);
  drawGarden(c, s, ui);
  drawMarket(c, s);
  drawUpgrades(c, s);
  drawCalendar(c, s);
  drawBottomBar(c, s);
  if (s.picked && Date.now() - s.picked.t < 1200) {
    text(c, s.picked.text, ui.mouse.x + 14, ui.mouse.y - 10, 18, '#1c4d12', 'bold');
  }
  if (s.screen === 'play') drawHandTool(c, s, ui);
  if (s.screen === 'title') drawTitle(c, s);
  if (s.screen === 'season') drawSeason(c, s);
  if (s.screen === 'end') drawEnd(c, s);
}

function drawHUD(c, s, season) {
  c.fillStyle = '#234d1e';
  c.fillRect(0, 0, CANVAS_W, 64);
  c.fillStyle = '#2f6b28';
  c.fillRect(0, 60, CANVAS_W, 4);
  text(c, '🌱 VERDANT ACRES', 14, 40, 26, '#eaf7dc');
  text(c, `🪙 ${s.coins}`, 300, 40, 24, '#ffe9a8');
  text(c, `Day ${s.day}/${TOTAL_DAYS} · ${season.name} ${dayInSeason(s.day)}/${DAYS_PER_SEASON}`, 470, 40, 20, '#ffffff');
  text(c, s.weather === 'rain' ? '🌧 Rainy' : '☀️ Sunny', 800, 40, 20, '#cfe3ff');
  const goalPct = Math.min(1, s.coins / MASTER_GOAL_COINS);
  rr(c, 960, 22, 180, 18, 9);
  c.fillStyle = '#12300e'; c.fill();
  rr(c, 960, 22, Math.max(10, 180 * goalPct), 18, 9);
  c.fillStyle = '#ffc93c'; c.fill();
  text(c, `Goal ${s.coins}/${MASTER_GOAL_COINS}`, 960, 56, 12, '#ffe9a8');
}

function drawShop(c, s) {
  panel(c, LEFT_X, 72, LEFT_W, 368, '#f7efdc');
  text(c, '🌾 SEED SHOP', LEFT_X + 12, 96, 15, '#5a3d1e');
  text(c, 'click to buy · 1-6 select', LEFT_X + 12, 112, 10, '#8a6d4b');
  const top = 100;
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const ry = top + i * 52;
    const y = ry + 16;
    const sel = s.selectedSeed === id;
    rr(c, LEFT_X + 8, ry, LEFT_W - 16, 48, 8);
    c.fillStyle = sel ? '#ffe9a8' : '#fffaf0';
    c.fill();
    c.strokeStyle = sel ? '#e07840' : '#d8c49a';
    c.lineWidth = sel ? 2.5 : 1;
    c.stroke();
    // seed dot + sprout glyph
    c.fillStyle = crop.seed;
    c.beginPath(); c.arc(LEFT_X + 26, y + 8, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = crop.leaf;
    c.beginPath(); c.arc(LEFT_X + 22, y + 2, 4, 0, Math.PI * 2); c.arc(LEFT_X + 31, y + 2, 4, 0, Math.PI * 2); c.fill();
    text(c, crop.name + (isInSeason(crop, s.day) ? ' ★' : ''), LEFT_X + 44, y + 4, 14, isInSeason(crop, s.day) ? '#c46a00' : '#3d2b12');
    text(c, `${crop.seedPrice}c · ${crop.blurb}`, LEFT_X + 44, y + 20, 10, '#8a6d4b', 'normal');
    text(c, `x${s.seeds[id] || 0}`, LEFT_X + LEFT_W - 12, y + 8, 14, '#234d1e', 'bold', 'right');
  });
  text(c, 'Sell price ×1.5 in season!', LEFT_X + 12, top + 6 * 52 + 14, 11, '#c46a00', 'bold');
}

function drawTools(c, s) {
  panel(c, LEFT_X, 448, LEFT_W, 264, '#eef3df');
  text(c, '🧰 TOOLS', LEFT_X + 12, 472, 15, '#234d1e');
  const tools = [{ id: 'plant', name: 'Plant Seeds', key: '1-6', blurb: 'Plant the selected seed' }, ...TOOLS];
  tools.forEach((t, i) => {
    const ry = 452 + i * 34;
    const sel = s.tool === t.id;
    rr(c, LEFT_X + 8, ry, LEFT_W - 16, 30, 7);
    c.fillStyle = sel ? '#bfe3a8' : '#ffffff';
    c.fill();
    c.strokeStyle = sel ? '#3f7d2c' : '#c9d8b0';
    c.lineWidth = sel ? 2 : 1;
    c.stroke();
    text(c, `${t.key}`, LEFT_X + 16, ry + 20, 12, '#234d1e', 'bold');
    text(c, t.name, LEFT_X + 44, ry + 20, 13, '#234d1e');
  });
  text(c, 'Space = end day · M = mute', LEFT_X + 12, 452 + 5 * 34 + 22, 11, '#5a7a45', 'normal');
  text(c, 'Click a bed with the', LEFT_X + 12, 452 + 5 * 34 + 40, 11, '#5a7a45', 'normal');
  text(c, 'chosen tool to use it.', LEFT_X + 12, 452 + 5 * 34 + 56, 11, '#5a7a45', 'normal');
}

function drawGarden(c, s, ui) {
  const o = s.objective;
  text(c, o ? (o.done ? `✔ Objective: ${objectiveLabel(o)} — done!` : `🎯 Objective: ${objectiveLabel(o)}  (${o.have}/${o.count})`) : '', GRID_X, GRID_Y - 8, 14, '#1c4d12', 'bold');
  const rows = s.upgrades.bed ? 5 : 4;
  for (let i = 0; i < rows * GRID_COLS; i++) {
    const r = Math.floor(i / GRID_COLS);
    const col = i % GRID_COLS;
    const x = GRID_X + col * (PLOT_W + PLOT_GAP);
    const y = GRID_Y + r * (PLOT_H + PLOT_GAP);
    const plot = s.plots[i];
    drawPlot(c, s, plot, x, y, ui.hoverPlot === i);
  }
  const pests = s.plots.filter((p) => p.pest).length;
  if (pests > 0) {
    text(c, `⚠ ${pests} bed${pests > 1 ? 's have' : ' has'} pests — spray them (S)!`, GRID_X, GRID_Y + rows * (PLOT_H + PLOT_GAP) + 2, 14, '#b3261e', 'bold');
  }
}

function drawPlot(c, s, plot, x, y, hover) {
  const season = seasonForDay(s.day);
  rr(c, x, y, PLOT_W, PLOT_H, 10);
  c.fillStyle = plot.watered ? '#5d3d24' : season.soil;
  c.fill();
  c.strokeStyle = hover ? '#ffc93c' : '#00000033';
  c.lineWidth = hover ? 3 : 1;
  c.stroke();
  // furrows
  c.strokeStyle = '#00000022';
  c.lineWidth = 2;
  for (let fy = y + 26; fy < y + PLOT_H - 8; fy += 22) {
    c.beginPath(); c.moveTo(x + 10, fy); c.lineTo(x + PLOT_W - 10, fy); c.stroke();
  }
  if (!plot.crop) {
    text(c, '+', x + PLOT_W / 2, y + PLOT_H / 2 + 14, 34, '#ffffff55', 'bold', 'center');
    return;
  }
  const crop = CROPS[plot.crop];
  const stage = growthStage(plot);
  const cx = x + PLOT_W / 2;
  const base = y + PLOT_H - 14;
  if (stage === 0) {
    c.fillStyle = crop.seed;
    for (const dx of [-24, 0, 24]) { c.beginPath(); c.arc(cx + dx, base - 6, 5, 0, Math.PI * 2); c.fill(); }
    text(c, 'seeds', cx, y + 22, 11, '#ffffffcc', 'bold', 'center');
  } else if (stage === 1) {
    drawSprout(c, cx, base, 18, crop.leaf);
  } else if (stage === 2) {
    drawSprout(c, cx - 22, base, 24, crop.leaf);
    drawSprout(c, cx + 22, base, 24, crop.leaf);
    drawSprout(c, cx, base, 30, crop.leaf);
  } else {
    // mature plant + fruits
    drawSprout(c, cx - 26, base, 30, crop.leaf);
    drawSprout(c, cx + 26, base, 30, crop.leaf);
    drawSprout(c, cx, base, 38, crop.leaf);
    c.fillStyle = crop.fruit;
    const fruits = crop.id === 'pumpkin' ? [[cx, base - 22, 16]] : [[cx - 26, base - 26, 9], [cx + 26, base - 26, 9], [cx, base - 34, 10], [cx - 8, base - 14, 8], [cx + 10, base - 14, 8]];
    for (const [fx, fy, fr] of fruits) { c.beginPath(); c.arc(fx, fy, fr, 0, Math.PI * 2); c.fill(); }
    if (isRipe(plot)) {
      rr(c, x + 2, y + 2, PLOT_W - 4, PLOT_H - 4, 9);
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 3;
      c.stroke();
      text(c, '★ RIPE ★', cx, y + 20, 12, '#ffe9a8', 'bold', 'center');
    }
  }
  if (plot.watered) text(c, '💧', x + PLOT_W - 18, y + 20, 14, '#ffffff', 'bold');
  else if (plot.crop && !isRipe(plot)) text(c, `${plot.growth}/${crop.growDays}d`, x + 8, y + 20, 11, '#ffffffcc', 'bold');
  if (plot.pest) {
    // the pest: a little beetle with legs
    const px = x + PLOT_W - 26, py = y + PLOT_H - 24;
    c.fillStyle = '#2b1d12';
    c.beginPath(); c.ellipse(px, py, 11, 8, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2b1d12'; c.lineWidth = 2;
    for (let l = -1; l <= 1; l++) {
      c.beginPath(); c.moveTo(px - 6, py + l * 4); c.lineTo(px - 14, py + l * 6 + 4); c.stroke();
      c.beginPath(); c.moveTo(px + 6, py + l * 4); c.lineTo(px + 14, py + l * 6 + 4); c.stroke();
    }
    c.fillStyle = '#ff5252';
    c.beginPath(); c.arc(x + PLOT_W - 16, y + PLOT_H - 40, 10, 0, Math.PI * 2); c.fill();
    text(c, '!', x + PLOT_W - 16, y + PLOT_H - 36, 13, '#ffffff', 'bold', 'center');
  }
}

function drawSprout(c, cx, base, h, leaf) {
  c.strokeStyle = '#2f7d32';
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(cx, base); c.lineTo(cx, base - h); c.stroke();
  c.fillStyle = leaf;
  c.beginPath(); c.ellipse(cx - 9, base - h + 6, 10, 5, -0.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(cx + 9, base - h + 6, 10, 5, 0.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(cx, base - h - 2, 6, 9, 0, 0, Math.PI * 2); c.fill();
}

function drawMarket(c, s) {
  panel(c, RIGHT_X, 72, RIGHT_W, 188, '#fdf3d8');
  text(c, '🧺 MARKET', RIGHT_X + 12, 96, 15, '#5a3d1e');
  const entries = Object.entries(s.basket);
  if (entries.length === 0) {
    text(c, 'Basket is empty.', RIGHT_X + 12, 122, 12, '#8a6d4b', 'normal');
    text(c, 'Harvest ripe crops', RIGHT_X + 12, 140, 12, '#8a6d4b', 'normal');
    text(c, 'to fill it up.', RIGHT_X + 12, 156, 12, '#8a6d4b', 'normal');
  } else {
    let y = 118;
    for (const [id, n] of entries) {
      const crop = CROPS[id];
      text(c, `${crop.name} x${n}`, RIGHT_X + 12, y, 13, '#3d2b12');
      text(c, `${sellPrice(crop, s.day) * n}c`, RIGHT_X + RIGHT_W - 12, y, 13, '#234d1e', 'bold', 'right');
      y += 20;
    }
  }
  const b = sellButtonRect();
  rr(c, b.x, b.y, b.w, b.h, 9);
  c.fillStyle = basketCount(s) > 0 ? '#3f9e3f' : '#9aa78f';
  c.fill();
  text(c, basketCount(s) > 0 ? `SELL ALL — ${basketValue(s)}c` : 'SELL ALL', b.x + b.w / 2, b.y + 27, 15, '#ffffff', 'bold', 'center');
  text(c, `Harvested: ${s.stats.harvested} · Sold: ${s.stats.sold}`, RIGHT_X + 12, 252, 11, '#8a6d4b', 'normal');
}

function drawUpgrades(c, s) {
  panel(c, RIGHT_X, 268, RIGHT_W, 264, '#e8f0fa');
  text(c, '⬆️ UPGRADES', RIGHT_X + 12, 292, 15, '#1d3a5f');
  UPGRADES.forEach((u, i) => {
    const ry = 268 + i * 62;
    const owned = !!s.upgrades[u.id];
    rr(c, RIGHT_X + 8, ry + 26, RIGHT_W - 16, 58, 8);
    c.fillStyle = owned ? '#d8f0d0' : '#ffffff';
    c.fill();
    c.strokeStyle = owned ? '#3f9e3f' : '#b8c8e0';
    c.lineWidth = owned ? 2 : 1;
    c.stroke();
    text(c, owned ? `✔ ${u.name}` : `${u.name} — ${u.price}c`, RIGHT_X + 16, ry + 46, 13, '#1d3a5f');
    text(c, u.blurb, RIGHT_X + 16, ry + 64, 10, '#5a6a7a', 'normal');
    if (u.id === 'bed' && s.upgrades.bed) text(c, '5th row unlocked!', RIGHT_X + 16, ry + 78, 10, '#2f7d32', 'bold');
  });
}

function drawCalendar(c, s) {
  panel(c, RIGHT_X, 540, RIGHT_W, 172, '#f7efdc');
  text(c, '📅 YEAR CALENDAR', RIGHT_X + 12, 564, 13, '#5a3d1e');
  const cell = 22, gap = 3;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const r = Math.floor((d - 1) / 7);
    const col = (d - 1) % 7;
    const x = RIGHT_X + 12 + col * (cell + gap);
    const y = 574 + r * (cell + gap);
    const season = SEASONS[Math.floor((d - 1) / DAYS_PER_SEASON)];
    rr(c, x, y, cell, cell, 4);
    c.fillStyle = d < s.day ? '#00000022' : season.accent;
    c.fill();
    if (d === s.day) { c.strokeStyle = '#b3261e'; c.lineWidth = 2.5; c.stroke(); }
    text(c, String(d), x + cell / 2, y + 15, 10, d < s.day ? '#ffffff99' : '#3d2b12', 'bold', 'center');
  }
  const season = seasonForDay(s.day);
  text(c, `${season.name} · day ${dayInSeason(s.day)} of ${DAYS_PER_SEASON}`, RIGHT_X + 12, 574 + 4 * (cell + gap) + 16, 11, '#5a3d1e', 'bold');
  text(c, `Year ends day ${TOTAL_DAYS} — goal ${MASTER_GOAL_COINS}c!`, RIGHT_X + 12, 574 + 4 * (cell + gap) + 32, 10, '#8a6d4b', 'normal');
}

function drawBottomBar(c, s) {
  panel(c, GRID_X - 12, BAR_Y, GRID_COLS * (PLOT_W + PLOT_GAP) + 8, BAR_H, '#234d1e');
  const lines = s.log.slice(0, 2);
  lines.forEach((ln, i) => text(c, ln.length > 58 ? ln.slice(0, 58) + '…' : ln, GRID_X, BAR_Y + 24 + i * 22, 13, i === 0 ? '#ffffff' : '#cfe3b0', i === 0 ? 'bold' : 'normal'));
  const b = endDayButtonRect();
  rr(c, b.x, b.y, b.w, b.h, 10);
  c.fillStyle = '#e07840'; c.fill();
  c.strokeStyle = '#ffffff88'; c.lineWidth = 1.5; c.stroke();
  text(c, '🌙 END DAY →', b.x + b.w / 2, b.y + 31, 17, '#ffffff', 'bold', 'center');
  const m = muteButtonRect();
  rr(c, m.x, m.y, m.w, m.h, 10);
  c.fillStyle = '#3f6b34'; c.fill();
  text(c, s.muted ? '🔇' : '🔊', m.x + m.w / 2, m.y + 31, 18, '#ffffff', 'bold', 'center');
}

function drawHandTool(c, s, ui) {
  const { x, y } = ui.mouse;
  if (x < 0 || y < 0) return;
  if (s.tool === 'water') {
    // watering can + falling drops
    c.fillStyle = '#5b8dd9';
    rr(c, x - 4, y - 18, 26, 20, 5); c.fill();
    c.fillStyle = '#3f6db3';
    c.fillRect(x + 20, y - 12, 16, 5);
    c.beginPath(); c.arc(x + 40, y - 8, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7fb3ff';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + 34 + i * 6, y + 8 + i * 5, 2.5, 0, Math.PI * 2); c.fill(); }
    text(c, 'Watering Can', x + 8, y + 34, 11, '#1c4d12', 'bold');
  } else if (s.tool === 'harvest') {
    c.fillStyle = '#b5763a';
    rr(c, x - 2, y - 8, 30, 16, 4); c.fill();
    c.strokeStyle = '#7a4a1e'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(x + 13, y - 6, 10, Math.PI, 0); c.stroke();
    c.fillStyle = '#e23b2e';
    c.beginPath(); c.arc(x + 8, y - 10, 4, 0, Math.PI * 2); c.arc(x + 18, y - 12, 4, 0, Math.PI * 2); c.fill();
    text(c, 'Harvest Basket', x + 8, y + 34, 11, '#1c4d12', 'bold');
  } else if (s.tool === 'plant') {
    const crop = CROPS[s.selectedSeed];
    c.fillStyle = crop.seed;
    c.beginPath(); c.arc(x + 10, y - 6, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = crop.leaf;
    c.beginPath(); c.arc(x + 5, y - 12, 4, 0, Math.PI * 2); c.arc(x + 15, y - 12, 4, 0, Math.PI * 2); c.fill();
    text(c, `Plant ${crop.name}`, x + 8, y + 34, 11, '#1c4d12', 'bold');
  } else if (s.tool === 'spray') {
    c.fillStyle = '#e8e8e8';
    rr(c, x, y - 18, 12, 22, 3); c.fill();
    c.fillStyle = '#c0392b';
    c.fillRect(x + 3, y - 22, 6, 5);
    text(c, 'Bug Spray', x + 8, y + 34, 11, '#1c4d12', 'bold');
  } else if (s.tool === 'shovel') {
    c.strokeStyle = '#7a4a1e'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 4, y - 20); c.lineTo(x + 14, y + 2); c.stroke();
    c.fillStyle = '#9aa0a6';
    c.beginPath(); c.moveTo(x + 14, y + 2); c.lineTo(x + 26, y + 6); c.lineTo(x + 20, y + 16); c.lineTo(x + 10, y + 12); c.closePath(); c.fill();
    text(c, 'Shovel', x + 8, y + 34, 11, '#1c4d12', 'bold');
  }
}

function overlayCard(c, w, h) {
  c.fillStyle = '#1d3d17cc';
  c.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const x = (CANVAS_W - w) / 2, y = (CANVAS_H - h) / 2;
  panel(c, x, y, w, h, '#f7efdc');
  return { x, y, w, h };
}

function drawTitle(c, s) {
  const card = overlayCard(c, 720, 520);
  const cx = card.x + card.w / 2;
  text(c, '🌱', cx, card.y + 84, 56, '#3f7d2c', 'bold', 'center');
  text(c, 'VERDANT ACRES', cx, card.y + 132, 46, '#234d1e', 'bold', 'center');
  text(c, 'A gardening game — plant, water, harvest, sell,', cx, card.y + 168, 18, '#5a3d1e', 'normal', 'center');
  text(c, 'and become Master Gardener in 28 days.', cx, card.y + 192, 18, '#5a3d1e', 'normal', 'center');
  text(c, '🌻 6 crops · 🍂 4 seasons · 🐛 pests · 🛒 market · ⬆️ upgrades', cx, card.y + 228, 16, '#c46a00', 'bold', 'center');
  text(c, `Goal: reach ${MASTER_GOAL_COINS} coins by the end of Autumn (day ${TOTAL_DAYS}).`, cx, card.y + 258, 15, '#234d1e', 'bold', 'center');
  rr(c, cx - 150, card.y + 288, 300, 54, 12);
  c.fillStyle = '#3f9e3f'; c.fill();
  text(c, s.hasSave ? '▶ CONTINUE GARDEN' : '▶ START GARDENING', cx, card.y + 322, 20, '#ffffff', 'bold', 'center');
  text(c, '1-6 seeds · W water · H harvest · X shovel · S spray · Space end day', cx, card.y + 384, 13, '#5a7a45', 'normal', 'center');
  text(c, 'Watered crops grow overnight. Ripe crops glow gold. Pests eat', cx, card.y + 408, 13, '#5a7a45', 'normal', 'center');
  text(c, 'unsprayed crops — chase them off before night falls!', cx, card.y + 430, 13, '#5a7a45', 'normal', 'center');
  if (s.hasSave) text(c, 'N = new game (erases the saved garden)', cx, card.y + 462, 12, '#b3261e', 'bold', 'center');
}

function drawSeason(c, s) {
  const card = overlayCard(c, 620, 300);
  const cx = card.x + card.w / 2;
  const season = seasonForDay(s.day);
  text(c, season.name.toUpperCase(), cx, card.y + 96, 44, season.dark, 'bold', 'center');
  text(c, s.seasonNote, cx, card.y + 140, 17, '#3d2b12', 'normal', 'center');
  text(c, `Day ${s.day} of ${TOTAL_DAYS} · ${s.coins} coins banked`, cx, card.y + 172, 15, '#5a3d1e', 'bold', 'center');
  rr(c, cx - 120, card.y + 200, 240, 50, 12);
  c.fillStyle = '#3f9e3f'; c.fill();
  text(c, '▶ KEEP GARDENING', cx, card.y + 232, 18, '#ffffff', 'bold', 'center');
}

function drawEnd(c, s) {
  const card = overlayCard(c, 680, 360);
  const cx = card.x + card.w / 2;
  const won = s.coins >= MASTER_GOAL_COINS;
  text(c, won ? '🏆 MASTER GARDENER!' : '🍂 THE YEAR ENDS', cx, card.y + 84, 38, won ? '#c46a00' : '#5a3d1e', 'bold', 'center');
  const words = wrapText(c, s.endNote, 600, 17);
  words.forEach((ln, i) => text(c, ln, cx, card.y + 130 + i * 24, 17, '#3d2b12', 'normal', 'center'));
  const y0 = card.y + 130 + words.length * 24 + 16;
  text(c, `Planted ${s.stats.planted} · Harvested ${s.stats.harvested} · Earned ${s.stats.earned}c · Pests sprayed ${s.stats.pests}`, cx, y0, 14, '#234d1e', 'bold', 'center');
  rr(c, cx - 130, y0 + 24, 260, 50, 12);
  c.fillStyle = '#3f9e3f'; c.fill();
  text(c, '↻ PLAY AGAIN', cx, y0 + 57, 18, '#ffffff', 'bold', 'center');
}

function wrapText(c, str, maxW, size) {
  c.font = `normal ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
