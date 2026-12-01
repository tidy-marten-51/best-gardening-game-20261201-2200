// Every pixel of Hillside Harvest, drawn on one canvas: the season calendar
// across the top bar, the seed pouch on the left, the harvest basket and
// market on the right, and three terraces of beds between them, with the
// gardener standing in the garden, watering can in hand. The renderer also
// hands back the click zones for this frame, so input can answer clicks.
import {
  BEDS_PER_TERRACE, CAN_CAPACITY, COMPOST_PRICE, CROP_ORDER, CROPS,
  DAYS_PER_SEASON, DAY_SECONDS, LAYOUT, MARKET_EVERY_DAYS, PLOT_COUNT, SEASONS,
  SEASON_STYLE, TERRACES, VIEW,
} from './config.js';
import { cropDef, isRipe, sellPrice, stageName } from './crops.js';
import { isMarketDay } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Where the beds sit: terrace rows, six plots each, on the hillside. */
export function plotRect(terrace, bed) {
  const garden = LAYOUT.garden;
  const w = 132;
  const h = 118;
  const gapX = 18;
  const gapY = 34;
  const x = garden.x + 22 + bed * (w + gapX);
  const y = garden.y + 64 + terrace * (h + gapY);
  return { x, y, w, h };
}

/** The gardener stands beside the hovered bed, or at the foot of the hill. */
function gardenerSpot(state, hover) {
  if (hover !== null && hover >= 0) {
    const r = plotRect(Math.floor(hover / BEDS_PER_TERRACE), hover % BEDS_PER_TERRACE);
    const lastColumn = hover % BEDS_PER_TERRACE === BEDS_PER_TERRACE - 1;
    return { x: lastColumn ? r.x - 14 : r.x + r.w + 6, y: r.y + r.h - 6, flip: lastColumn };
  }
  return { x: LAYOUT.garden.x + 800, y: LAYOUT.garden.y + 560, flip: false };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align = 'left', bold = false) {
    ctx.fillStyle = color;
    ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  /** A tiny crop icon: the plant at its stage, in miniature. */
  function drawCropIcon(x, y, cropKey, progress, scale) {
    const def = cropDef(cropKey);
    if (def === null) return;
    const stage = stageName(progress);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawCropPlant(def, stage, progress, 0);
    ctx.restore();
  }

  /** One plant, drawn at its stage: seed, sprout, leaves, buds, then fruit. */
  function drawCropPlant(def, stage, progress, sway) {
    const cx = sway;
    if (stage === 'seed') {
      ctx.fillStyle = '#6b4a2f';
      for (const [dx, dy] of [[-6, 0], [5, -2], [0, 3]]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx, -2 + dy, 3.5, 2.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const height = stage === 'sprout' ? 12 : stage === 'growing' ? 26 : stage === 'budding' ? 38 : 46;
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.quadraticCurveTo(cx + sway * 2, -height * 0.6, cx + sway * 3, -height);
    ctx.stroke();
    // Leaves along the stem, more of them as the plant grows.
    const leaves = stage === 'sprout' ? 2 : stage === 'growing' ? 4 : 6;
    ctx.fillStyle = def.leaf;
    for (let i = 0; i < leaves; i += 1) {
      const t = (i + 1) / (leaves + 1);
      const lx = cx + (i % 2 === 0 ? -1 : 1) * (7 + t * 6) + sway * t * 3;
      const ly = -height * t;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 8, 4, (i % 2 === 0 ? -0.6 : 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 'budding') {
      ctx.fillStyle = def.fruit;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(cx - 6, -height - 2, 4, 0, Math.PI * 2);
      ctx.arc(cx + 7, -height - 5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (stage === 'ripe') {
      ctx.fillStyle = def.fruit;
      const fruits = def.key === 'pumpkin' ? [[0, -14, 13]] : [[-9, -10, 6], [8, -14, 6], [0, -26, 6]];
      for (const [fx, fy, fr] of fruits) {
        ctx.beginPath();
        ctx.arc(cx + fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(cx + fx - 2, fy - 2, fr * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.fruit;
      }
      if (def.key === 'sunflower') {
        ctx.fillStyle = '#5a3d16';
        ctx.beginPath();
        ctx.arc(cx, -height - 8, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2b705';
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * 13, -height - 8 + Math.sin(a) * 13, 5, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  /** The gardener: boots, apron and hat, watering can in hand, tilted to pour. */
  function drawGardener(x, y, tool, pouring, time, flip = false) {
    const bob = Math.sin(time * 2) * 1.5;
    ctx.save();
    ctx.translate(x, y + bob);
    if (flip) ctx.scale(-1, 1);
    // Legs and boots.
    ctx.fillStyle = '#4a3226';
    ctx.fillRect(-9, -26, 7, 22);
    ctx.fillRect(2, -26, 7, 22);
    ctx.fillStyle = '#3a2a1e';
    ctx.fillRect(-11, -6, 10, 5);
    ctx.fillRect(1, -6, 10, 5);
    // Apron and shirt.
    ctx.fillStyle = '#2e7d5b';
    roundRect(-13, -58, 26, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    roundRect(-11, -52, 22, 26, 4);
    ctx.fill();
    // Head, hat and smile.
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(0, -68, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(0, -76, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -88, 18, 10);
    ctx.fillStyle = '#3a2a1e';
    ctx.beginPath();
    ctx.arc(-4, -69, 1.4, 0, Math.PI * 2);
    ctx.arc(4, -69, 1.4, 0, Math.PI * 2);
    ctx.fill();
    // Arm and the watering can, in hand.
    const tilt = pouring ? -0.9 : tool === 'water' ? -0.25 : 0.15;
    ctx.save();
    ctx.translate(10, -48);
    ctx.rotate(tilt);
    ctx.strokeStyle = '#8a6d4b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 2);
    ctx.stroke();
    ctx.fillStyle = '#4f8fbf';
    roundRect(10, -4, 20, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#3a6d94';
    ctx.fillRect(28, -2, 10, 5);
    ctx.beginPath();
    ctx.arc(40, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (pouring) {
      ctx.fillStyle = '#7ec8f2';
      for (let i = 0; i < 5; i += 1) {
        const dy = ((time * 160 + i * 14) % 42);
        ctx.globalAlpha = 1 - dy / 48;
        ctx.beginPath();
        ctx.arc(52 + (i % 2) * 4, -44 + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** The top bar: title, the season's calendar, coins, the can and the sun. */
  function drawTopBar(state) {
    const bar = LAYOUT.topBar;
    const style = SEASON_STYLE[state.season];
    const grad = ctx.createLinearGradient(0, 0, 0, bar.h);
    grad.addColorStop(0, style.skyTop);
    grad.addColorStop(1, style.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, bar.h - 3, bar.w, 3);

    text('🌻 Hillside Harvest', 18, 24, 22, '#23401c', 'left', true);
    text(`Day ${state.day} · Year 1`, 18, 46, 13, '#3d5a2e');

    // The season's calendar: four seasons, ten day ticks each, today in gold.
    const calX = 400;
    const calW = 480;
    const seasonW = calW / 4;
    text('Season calendar', calX + calW / 2, 12, 11, '#23401c', 'center', true);
    for (let s = 0; s < 4; s += 1) {
      const sx = calX + s * seasonW;
      const current = s === state.season;
      const done = s < state.season;
      ctx.fillStyle = current ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.35)';
      roundRect(sx + 2, 20, seasonW - 4, 32, 6);
      ctx.fill();
      text(SEASONS[s], sx + seasonW / 2, 30, 11, current ? '#23401c' : '#5a6b52', 'center', true);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const tx = sx + 12 + d * ((seasonW - 24) / DAYS_PER_SEASON);
        const isToday = current && d === state.dayInSeason - 1;
        const past = done || (current && d < state.dayInSeason - 1);
        ctx.fillStyle = isToday ? '#e8a812' : past ? '#7da05e' : '#ffffff';
        ctx.beginPath();
        ctx.arc(tx, 44, isToday ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (isToday) {
          ctx.strokeStyle = '#7a5200';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // The sun crosses the bar as the day runs down.
    const sunX = 920 + (state.dayClock / DAY_SECONDS) * 70;
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(sunX, 30, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7d774';
    ctx.beginPath();
    ctx.arc(sunX, 30, 8, 0, Math.PI * 2);
    ctx.fill();

    // Coins and the watering can, top right.
    text(`🪙 ${state.coins}`, 1040, 24, 20, '#5a3d00', 'left', true);
    text('coins', 1040, 46, 11, '#5a4a2a');
    const canFill = state.can / CAN_CAPACITY;
    ctx.fillStyle = '#ffffff';
    roundRect(1150, 16, 110, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#4f8fbf';
    roundRect(1150, 16, 110 * canFill, 16, 8);
    ctx.fill();
    text(`💧 ${state.can}/${CAN_CAPACITY}`, 1150, 46, 12, '#234a5e', 'left', true);
  }

  /** The seed pouch: six packets to pick from, each with a buy button. */
  function drawSeedPanel(state, ui) {
    const p = LAYOUT.seedPanel;
    ctx.fillStyle = '#f7efdc';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(p.x + p.w - 2, p.y, 2, p.h);
    text('Seed Pouch', p.x + 14, p.y + 20, 16, '#4a3226', 'left', true);
    text('click a packet to plant it', p.x + 14, p.y + 40, 11, '#7a6a52');
    let y = p.y + 62;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const def = CROPS[key];
      const count = state.seeds[key] ?? 0;
      const selected = ui.seedKey === key && ui.tool === 'plant';
      ctx.fillStyle = selected ? '#ffe9a8' : '#fffaf0';
      roundRect(p.x + 10, y, p.w - 20, 56, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#d9a441';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(p.x + 30, y + 44);
      drawCropPlant(def, 'ripe', 1, 0);
      ctx.restore();
      text(def.season === state.season ? `${def.name} ★` : def.name, p.x + 52, y + 16, 14, '#3a2a1e', 'left', true);
      text(`${def.days}d · ${SEASONS[def.season]}`, p.x + 52, y + 34, 11, def.season === state.season ? '#2e7d32' : '#7a6a52');
      text(`×${count}`, p.x + p.w - 14, y + 16, 14, count > 0 ? '#3a2a1e' : '#b06050', 'right', true);
      // The buy button: +2 coins a seed.
      ctx.fillStyle = state.coins >= def.price ? '#2e7d5b' : '#b0a890';
      roundRect(p.x + p.w - 58, y + 32, 48, 18, 5);
      ctx.fill();
      text(`+${def.price}🪙`, p.x + p.w - 34, y + 42, 11, '#ffffff', 'center', true);
      y += 64;
    }
    // Tools and compost.
    text('Tools', p.x + 14, y + 12, 14, '#4a3226', 'left', true);
    const tools = [
      { key: 'plant', label: '🌱 Plant [1-6]' },
      { key: 'water', label: '💧 Water [W]' },
      { key: 'harvest', label: '🧺 Pick [H]' },
    ];
    let ty = y + 30;
    for (const tool of tools) {
      const active = ui.tool === tool.key;
      ctx.fillStyle = active ? '#2e7d5b' : '#e8dcc0';
      roundRect(p.x + 10, ty, p.w - 20, 26, 6);
      ctx.fill();
      text(tool.label, p.x + 16, ty + 14, 12, active ? '#ffffff' : '#4a3226', 'left', active);
      ty += 32;
    }
    text(`Compost ×${state.compost}`, p.x + 14, ty + 10, 12, '#4a3226', 'left', true);
    text('click a planted bed to feed it', p.x + 14, ty + 26, 10, '#7a6a52');
    ctx.fillStyle = state.coins >= COMPOST_PRICE ? '#7a5a2e' : '#b0a890';
    roundRect(p.x + 10, ty + 38, p.w - 20, 26, 6);
    ctx.fill();
    text(`Buy compost · ${COMPOST_PRICE}🪙`, p.x + p.w / 2, ty + 52, 12, '#ffffff', 'center', true);
  }

  /** The harvest basket, the market, and the day's buttons. */
  function drawMarketPanel(state, ui) {
    const p = LAYOUT.marketPanel;
    ctx.fillStyle = '#f7efdc';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(p.x, p.y, 2, p.h);
    text('Harvest Basket', p.x + 14, p.y + 20, 16, '#4a3226', 'left', true);
    let y = p.y + 48;
    let basketValue = 0;
    const market = isMarketDay(state);
    for (const key of CROP_ORDER) {
      const count = state.harvest[key] ?? 0;
      if (count === 0) continue;
      const def = CROPS[key];
      const price = sellPrice(key, state.season, market, state.demand);
      basketValue += count * price;
      ctx.save();
      ctx.translate(p.x + 24, y + 26);
      ctx.scale(0.5, 0.5);
      drawCropPlant(def, 'ripe', 1, 0);
      ctx.restore();
      text(`${def.name} ×${count}`, p.x + 44, y + 10, 13, '#3a2a1e', 'left', true);
      text(`${price}🪙 each`, p.x + 44, y + 26, 11, '#7a6a52');
      y += 34;
    }
    if (y === p.y + 48) {
      text('Nothing picked yet —', p.x + 14, y + 10, 12, '#7a6a52');
      text('ripe crops glow gold.', p.x + 14, y + 28, 12, '#7a6a52');
      y += 44;
    }
    // The market board.
    const my = y + 14;
    ctx.fillStyle = market ? '#fff3c4' : '#fffaf0';
    roundRect(p.x + 10, my, p.w - 20, 118, 8);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(market ? '🎪 MARKET DAY!' : 'Market', p.x + 18, my + 16, 14, '#7a5200', 'left', true);
    const demand = cropDef(state.demand);
    text(`Wants: ${demand.name} ×2 price`, p.x + 18, my + 38, 12, '#3a2a1e');
    text(`Next market: day ${state.day + (MARKET_EVERY_DAYS - (state.day % MARKET_EVERY_DAYS))}`, p.x + 18, my + 58, 11, '#7a6a52');
    text(`Season star: ${CROPS[CROP_ORDER.find((k) => CROPS[k].season === state.season)].name}`, p.x + 18, my + 78, 11, '#2e7d32');
    if (state.rainToday) text('Rain today — beds stay wet', p.x + 18, my + 98, 11, '#3a6d94');
    else text('Dry day — keep the can full', p.x + 18, my + 98, 11, '#7a6a52');

    // Sell and End Day. The caller needs these rects for its click zones.
    const by = my + 134;
    ctx.fillStyle = basketValue > 0 ? '#2e7d5b' : '#b0a890';
    roundRect(p.x + 10, by, p.w - 20, 34, 8);
    ctx.fill();
    text(`Sell basket (${basketValue}🪙)`, p.x + p.w / 2, by + 18, 14, '#ffffff', 'center', true);
    const ey = by + 46;
    ctx.fillStyle = '#d9a441';
    roundRect(p.x + 10, ey, p.w - 20, 40, 8);
    ctx.fill();
    text('🌙 End Day [Enter]', p.x + p.w / 2, ey + 21, 15, '#3a2a1e', 'center', true);
    text('crops grow overnight', p.x + p.w / 2, ey + 58, 11, '#7a6a52', 'center');
    return {
      sell: { x: p.x + 10, y: by, w: p.w - 20, h: 34 },
      endDay: { x: p.x + 10, y: ey, w: p.w - 20, h: 40 },
    };
  }

  /** One bed: tilled soil, its moisture, its crop at its stage, its fertility. */
  function drawPlot(state, index, hover, time) {
    const terrace = Math.floor(index / BEDS_PER_TERRACE);
    const bed = index % BEDS_PER_TERRACE;
    const r = plotRect(terrace, bed);
    const plot = state.plots[index];
    const wet = plot.moisture >= 50;
    ctx.fillStyle = wet ? '#5a3d26' : '#7a5232';
    roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = wet ? '#6b4a2f' : '#8a623c';
    roundRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 7);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f += 1) {
      const fy = r.y + (f * r.h) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    if (plot.crop !== null) {
      const def = cropDef(plot.crop);
      const sway = Math.sin(time * 1.4 + index) * 1.5;
      ctx.save();
      ctx.translate(r.x + r.w / 2, r.y + r.h - 18);
      drawCropPlant(def, stageName(plot.progress), plot.progress, sway);
      ctx.restore();
      if (isRipe(plot.progress)) {
        ctx.strokeStyle = '#f2b705';
        ctx.lineWidth = 3;
        roundRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
        ctx.stroke();
        text('RIPE!', r.x + r.w / 2, r.y + 16, 12, '#f2b705', 'center', true);
      }
    } else {
      text('empty bed', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.5)', 'center');
    }
    // Moisture bar and fertility stars.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(r.x + 8, r.y + r.h - 12, r.w - 16, 6, 3);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= 50 ? '#4f8fbf' : plot.moisture >= 20 ? '#8fb8d8' : '#c8a06a';
    roundRect(r.x + 8, r.y + r.h - 12, (r.w - 16) * (plot.moisture / 100), 6, 3);
    ctx.fill();
    if (plot.fertility > 0) {
      text('★'.repeat(plot.fertility), r.x + r.w - 8, r.y + 14, 11, '#f2b705', 'right', true);
    }
    if (hover === index) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
      ctx.stroke();
    }
  }

  /** The pond the gardener dips the can in, and the hill behind the beds. */
  function drawGarden(state, ui, time) {
    const g = LAYOUT.garden;
    const style = SEASON_STYLE[state.season];
    ctx.fillStyle = style.grass;
    ctx.fillRect(g.x, g.y, g.w, g.h);
    // Rolling hill stripes, clipped to the garden so they never paint the panels.
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x, g.y, g.w, g.h);
    ctx.clip();
    ctx.fillStyle = style.hill;
    ctx.beginPath();
    ctx.ellipse(g.x + g.w / 2, g.y + 22, g.w * 0.5, 30, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 8; i += 1) {
      const fx = g.x + 40 + ((i * 173) % (g.w - 80));
      const fy = g.y + 8 + ((i * 97) % 36);
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Terrace labels.
    for (let t = 0; t < TERRACES; t += 1) {
      const r = plotRect(t, 0);
      text(`Terrace ${t + 1}`, g.x + 24, r.y - 10, 11, 'rgba(255,255,255,0.75)', 'left', true);
    }
    for (let i = 0; i < PLOT_COUNT; i += 1) drawPlot(state, i, ui.hover, time);
    // The pond.
    const pond = LAYOUT.pond;
    ctx.fillStyle = '#4f8fbf';
    ctx.beginPath();
    ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2, pond.w / 2, pond.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ec8f2';
    ctx.beginPath();
    ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2 - 6, pond.w / 2 - 12, pond.h / 2 - 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(pond.x + pond.w / 2, pond.y + pond.h / 2, pond.w / 2 - 22, pond.h / 2 - 18, 0, 0.3, Math.PI * 0.9);
    ctx.stroke();
    text('Pond — click to refill', pond.x + pond.w / 2, pond.y + pond.h / 2 + 2, 12, '#ffffff', 'center', true);
    // The gardener, can in hand, beside the hovered bed.
    const spot = gardenerSpot(state, ui.hover);
    drawGardener(spot.x, spot.y, ui.tool, ui.pouring, time, spot.flip);
    // The gardener's hint line.
    if (ui.hint) {
      ctx.fillStyle = 'rgba(35,64,28,0.9)';
      roundRect(g.x + 180, g.y + g.h - 34, 560, 26, 8);
      ctx.fill();
      text(ui.hint, g.x + 460, g.y + g.h - 20, 13, '#ffffff', 'center');
    }
  }

  /** A dark veil with a centred card, for title, pause and the final score. */
  function veil(title, lines, foot) {
    ctx.fillStyle = 'rgba(20,30,20,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#f7efdc';
    roundRect(340, 150, 600, 400, 16);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(title, 640, 200, 34, '#23401c', 'center', true);
    let y = 252;
    for (const line of lines) {
      text(line, 640, y, 16, '#4a3226', 'center');
      y += 30;
    }
    if (foot) text(foot, 640, 500, 15, '#2e7d5b', 'center', true);
  }

  function drawMessage(state) {
    if (!state.message || state.dayClock > state.messageUntil) return;
    // Low in the garden, clear of the beds, so it never covers a ripe crop.
    // Set the font before measuring, so the pill fits the text it holds.
    ctx.font = '400 14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(35,64,28,0.92)';
    const w = ctx.measureText(state.message).width + 36;
    roundRect(640 - w / 2, 648, w, 32, 10);
    ctx.fill();
    text(state.message, 640, 665, 14, '#ffffff', 'center', true);
  }

  /**
   * Paint one frame and return this frame's click zones. `ui` carries the
   * screen, the hovered plot, the held tool, the picked seed, the hint line
   * and whether the can is pouring.
   */
  function draw(state, ui, time) {
    const zones = [];
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawTopBar(state);
    drawSeedPanel(state, ui);
    const marketRects = drawMarketPanel(state, ui);
    drawGarden(state, ui, time);
    drawMessage(state);

    // Click zones: plots, the pond, packets and their buy buttons, tools,
    // compost, sell and end day.
    for (let i = 0; i < PLOT_COUNT; i += 1) {
      const terrace = Math.floor(i / BEDS_PER_TERRACE);
      const bed = i % BEDS_PER_TERRACE;
      const r = plotRect(terrace, bed);
      zones.push({ ...r, kind: 'plot', index: i });
    }
    const pond = LAYOUT.pond;
    zones.push({ ...pond, kind: 'pond' });
    const p = LAYOUT.seedPanel;
    let y = p.y + 62;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      zones.push({ x: p.x + 10, y, w: p.w - 20, h: 56, kind: 'seed', seedKey: key });
      zones.push({ x: p.x + p.w - 52, y: y + 32, w: 40, h: 18, kind: 'buySeed', seedKey: key });
      y += 64;
    }
    const tools = ['plant', 'water', 'harvest'];
    let ty = y + 30;
    for (const tool of tools) {
      zones.push({ x: p.x + 10, y: ty, w: p.w - 20, h: 26, kind: 'tool', tool });
      ty += 32;
    }
    zones.push({ x: p.x + 10, y: ty + 38, w: p.w - 20, h: 26, kind: 'buyCompost' });
    const mp = LAYOUT.marketPanel;
    zones.push({ ...marketRects.sell, kind: 'sell' });
    zones.push({ ...marketRects.endDay, kind: 'endDay' });

    if (ui.screen === SCREEN_TITLE) {
      veil('🌻 Hillside Harvest', [
        'A small garden on a hillside, through four seasons.',
        'Plant seeds, keep the beds watered, feed the soil,',
        'and pick each crop when it ripens — pumpkins pay best',
        'in autumn, turnips are the only crop that loves winter.',
        '',
        'Click a bed to plant · W waters · H picks · Enter ends the day',
        'Market day comes every 5th day and pays double for one crop.',
      ], 'Click or press Enter to begin');
      zones.push({ x: 340, y: 150, w: 600, h: 400, kind: 'start' });
    } else if (ui.screen === SCREEN_PAUSED) {
      veil('Paused', ['The garden waits for you.', 'The beds stay wet while you rest.'], 'Press P or click to carry on');
      zones.push({ x: 340, y: 150, w: 600, h: 400, kind: 'resume' });
    } else if (ui.screen === SCREEN_OVER) {
      const earned = state.totalEarned;
      veil('The year is done! 🎉', [
        `You harvested ${state.totalHarvested} crops and earned ${earned} coins`,
        `across four seasons on the hillside.`,
        '',
        state.totalEarned >= 200 ? 'A master gardener — the hill is proud of you!'
          : state.totalEarned >= 100 ? 'A fine year — the baskets were full.'
          : 'A quiet year — plant earlier next spring, and water more!',
      ], 'Press R to garden another year');
      zones.push({ x: 340, y: 150, w: 600, h: 400, kind: 'restart' });
    }
    return zones;
  }

  return { draw, plotRect };
}
