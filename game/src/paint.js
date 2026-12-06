// Every pixel of The Last Lantern is painted here, in plain canvas 2D:
// one lighthouse room, a storm outside the window, Mira the keeper, Pip
// the gull, and the great lantern itself.

import { sway } from './rand.js';
import { HOTSPOTS, INVENTORY_SLOTS, lineText, winSummary } from './world.js';

const W = 1280;
const H = 720;
const FLOOR_Y = 580;
const DIALOGUE_Y = 632;

// ---- small helpers ----

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

// ---- the room ----

function paintWalls(ctx, world, t) {
  const lit = world.lit;
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, lit ? '#3a2f28' : '#232833');
  wall.addColorStop(1, lit ? '#54402c' : '#2e3442');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, FLOOR_Y);

  // Stone courses, faint.
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let y = 90; y < FLOOR_Y; y += 62) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let y = 90; y < FLOOR_Y; y += 62) {
    const off = ((y / 62) | 0) % 2 === 0 ? 90 : 190;
    for (let x = off; x < W; x += 200) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 62);
      ctx.stroke();
    }
  }

  // Wooden floor with warm boards.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floor.addColorStop(0, lit ? '#6b4a2c' : '#4a3626');
  floor.addColorStop(1, lit ? '#3d2a18' : '#2c2015');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  for (let x = 40; x < W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x - 18, H);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, FLOOR_Y, W, 4);

  // A braided rug under the lantern.
  ctx.fillStyle = lit ? '#7a3b2e' : '#5d2f26';
  ctx.beginPath();
  ctx.ellipse(640, 622, 190, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a35f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 622, 160, 20, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function paintWindow(ctx, world, t) {
  const [x, y, w, h] = HOTSPOTS[2].rect;
  // Frame.
  ctx.fillStyle = '#1d150e';
  rr(ctx, x - 10, y - 10, w + 20, h + 20, 10);
  ctx.fill();
  ctx.fillStyle = '#4a3018';
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 8);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  // Storm sky.
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, world.lit ? '#3d4a63' : '#1a2233');
  sky.addColorStop(1, world.lit ? '#5a6b8c' : '#2b3550');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // Lightning flash, on a slow cycle.
  const cycle = world.elapsed % 9;
  if (cycle < 0.22) {
    ctx.fillStyle = `rgba(220,230,255,${0.35 * (1 - cycle / 0.22)})`;
    ctx.fillRect(x, y, w, h);
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(12,16,28,0.85)';
  for (const c of world.clouds) {
    const cx = x + ((c.x + world.elapsed * c.v) % (w + 120)) - 60;
    ctx.beginPath();
    ctx.ellipse(cx, y + c.y, c.w / 2, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + c.w / 4, y + c.y + 8, c.w / 3, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Black sea at the bottom of the pane.
  ctx.fillStyle = '#0a1220';
  ctx.beginPath();
  ctx.moveTo(x, y + h - 42);
  for (let i = 0; i <= 8; i++) {
    ctx.lineTo(x + (i * w) / 8, y + h - 42 + Math.sin(world.elapsed * 1.6 + i * 1.7) * 5);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  // Rain streaks.
  ctx.strokeStyle = 'rgba(180,200,235,0.55)';
  ctx.lineWidth = 1.5;
  for (const d of world.rain) {
    const dy = (d.y + world.elapsed * d.speed) % h;
    ctx.beginPath();
    ctx.moveTo(x + d.x, y + dy);
    ctx.lineTo(x + d.x - 3, y + dy + d.len);
    ctx.stroke();
  }
  ctx.restore();

  // Mullions.
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2);
  ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();

  // Pip the gull, perched on the sill outside.
  const px = x + w - 52;
  const py = y + h - 34;
  const bob = Math.sin(world.elapsed * 2.2) * 2;
  ctx.fillStyle = '#e8e6df';
  ctx.beginPath();
  ctx.ellipse(px, py + bob, 17, 13, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 13, py - 11 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(px + 20, py - 12 + bob);
  ctx.lineTo(px + 29, py - 9 + bob);
  ctx.lineTo(px + 20, py - 7 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.arc(px + 15, py - 13 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Wing, folded.
  ctx.fillStyle = '#c9c6bb';
  ctx.beginPath();
  ctx.ellipse(px - 3, py + 2 + bob, 11, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function paintBench(ctx, world) {
  const [x, y, w, h] = HOTSPOTS[1].rect;
  // Legs and top.
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(x + 14, y + 96, 16, h - 96);
  ctx.fillRect(x + w - 30, y + 96, 16, h - 96);
  ctx.fillStyle = '#6d4423';
  rr(ctx, x, y + 78, w, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.12)';
  ctx.fillRect(x + 6, y + 80, w - 12, 5);

  if (!world.hasOil) {
    // The oil can: red body, spout, handle.
    const ox = x + 52;
    const oy = y + 34;
    ctx.fillStyle = '#a33327';
    rr(ctx, ox, oy, 54, 44, 7);
    ctx.fill();
    ctx.fillStyle = '#7e261d';
    ctx.fillRect(ox + 6, oy + 34, 42, 10);
    ctx.strokeStyle = '#c9a35f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ox + 50, oy + 12);
    ctx.lineTo(ox + 72, oy - 2);
    ctx.stroke();
    ctx.strokeStyle = '#5d1a12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(ox + 26, oy - 4, 13, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8c96a';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OIL', ox + 27, oy + 27);
  }
  if (!world.hasMatches) {
    // The matchbox: ochre box with a struck match leaning on it.
    const mx = x + 176;
    const my = y + 44;
    ctx.fillStyle = '#c98f2e';
    rr(ctx, mx, my, 62, 34, 4);
    ctx.fill();
    ctx.fillStyle = '#4a2c14';
    ctx.fillRect(mx, my + 6, 62, 5);
    ctx.fillStyle = '#efe3c2';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCHES', mx + 31, my + 26);
    ctx.strokeStyle = '#e8d9b0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx + 66, my + 26);
    ctx.lineTo(mx + 84, my - 4);
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(mx + 85, my - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'left';
}

function paintLantern(ctx, world, t) {
  const [x, y, w, h] = HOTSPOTS[0].rect;
  const cx = x + w / 2;
  const glow = sway(t, 2.2, 0);
  // Light spill on the floor when lit.
  if (world.lit) {
    const spill = ctx.createRadialGradient(cx, y + h - 10, 10, cx, y + h - 10, 330);
    spill.addColorStop(0, `rgba(255,196,90,${0.34 + 0.06 * glow})`);
    spill.addColorStop(1, 'rgba(255,196,90,0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.ellipse(cx, y + h - 6, 330, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    // Beams sweeping out of the glass.
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.05 * glow;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.moveTo(cx - 46, y + 150);
    ctx.lineTo(80, y - 30);
    ctx.lineTo(80, y + 300);
    ctx.lineTo(cx - 46, y + 230);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 46, y + 150);
    ctx.lineTo(1200, y - 30);
    ctx.lineTo(1200, y + 300);
    ctx.lineTo(cx + 46, y + 230);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Post and base.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(cx - 9, y + 330, 18, 100);
  ctx.fillStyle = '#3d2b1a';
  rr(ctx, cx - 66, y + 420, 132, 20, 6);
  ctx.fill();

  // Brass cap.
  ctx.fillStyle = '#8a6a2f';
  ctx.beginPath();
  ctx.moveTo(cx - 58, y + 96);
  ctx.lineTo(cx + 58, y + 96);
  ctx.lineTo(cx + 40, y + 62);
  ctx.lineTo(cx - 40, y + 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a35f';
  ctx.beginPath();
  ctx.arc(cx, y + 52, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 3, y + 30, 6, 24);

  // Glass chamber.
  const glassTop = y + 100;
  const glassH = 218;
  ctx.fillStyle = '#1b2029';
  rr(ctx, cx - 56, glassTop, 112, glassH, 12);
  ctx.fill();
  // Oil layer, once poured.
  if (world.oiled || world.lit) {
    ctx.fillStyle = world.lit ? 'rgba(255,176,60,0.85)' : 'rgba(214,164,64,0.75)';
    const oilH = 34;
    ctx.beginPath();
    ctx.moveTo(cx - 52, glassTop + glassH - oilH);
    ctx.lineTo(cx + 52, glassTop + glassH - oilH);
    ctx.lineTo(cx + 52, glassTop + glassH - 6);
    ctx.lineTo(cx - 52, glassTop + glassH - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Flame.
  if (world.lit) {
    const fl = 1 + 0.12 * Math.sin(t * 9);
    const flame = ctx.createRadialGradient(cx, glassTop + 150, 4, cx, glassTop + 150, 74 * fl);
    flame.addColorStop(0, 'rgba(255,240,180,0.98)');
    flame.addColorStop(0.45, 'rgba(255,180,70,0.85)');
    flame.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(cx, glassTop + 150, 66 * fl, 74 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(cx, glassTop + 158, 16 * fl, 34 * fl, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warm halo over the whole glass.
    const halo = ctx.createRadialGradient(cx, glassTop + 150, 10, cx, glassTop + 150, 190);
    halo.addColorStop(0, `rgba(255,200,100,${0.3 + 0.08 * glow})`);
    halo.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 190, glassTop - 60, 380, 380);
  } else if (world.oiled) {
    // A dry wick, waiting.
    ctx.strokeStyle = '#e8d9b0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, glassTop + glassH - 30);
    ctx.lineTo(cx, glassTop + glassH - 78);
    ctx.stroke();
  }
  // Glass shine.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 38, glassTop + 18);
  ctx.lineTo(cx - 22, glassTop + glassH - 24);
  ctx.stroke();
  // Brass frame bars.
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 6;
  ctx.strokeRect(cx - 56, glassTop, 112, glassH);
  ctx.beginPath();
  ctx.moveTo(cx, glassTop);
  ctx.lineTo(cx, glassTop + glassH);
  ctx.stroke();
}

function paintDoor(ctx, world) {
  const [x, y, w, h] = HOTSPOTS[3].rect;
  const jolt = world.shake > 0 ? Math.sin(world.elapsed * 60) * 3 * world.shake : 0;
  ctx.save();
  ctx.translate(jolt, 0);
  ctx.fillStyle = '#241a12';
  rr(ctx, x - 8, y - 8, w + 16, h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#5a3a20';
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h * i) / 4);
    ctx.lineTo(x + w, y + (h * i) / 4);
    ctx.stroke();
  }
  // Iron bands and handle.
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x, y + 70, w, 14);
  ctx.fillRect(x, y + h - 110, w, 14);
  ctx.fillStyle = '#c9a35f';
  ctx.beginPath();
  ctx.arc(x + w - 28, y + h / 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(x + w - 28, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // A small barred peephole, dark.
  ctx.fillStyle = '#120d08';
  rr(ctx, x + w / 2 - 26, y + 96, 52, 30, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 26, y + 111);
  ctx.lineTo(x + w / 2 + 26, y + 111);
  ctx.stroke();
  ctx.restore();
}

function paintMira(ctx, world, t) {
  // Mira stands right of the lantern, watching it — a readable keeper
  // silhouette: deep teal cloak, warm scarf, hair in a bun, oil lamp in hand.
  const fx = 862;
  const fy = 576;
  const breathe = Math.sin(t * 1.4) * 1.5;
  // Cloak.
  ctx.fillStyle = '#1f4d4a';
  ctx.beginPath();
  ctx.moveTo(fx - 34, fy);
  ctx.quadraticCurveTo(fx - 40, fy - 150, fx - 16, fy - 196 + breathe);
  ctx.lineTo(fx + 16, fy - 196 + breathe);
  ctx.quadraticCurveTo(fx + 40, fy - 150, fx + 34, fy);
  ctx.closePath();
  ctx.fill();
  // Cloak folds.
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  for (const off of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.moveTo(fx + off, fy - 180 + breathe);
    ctx.quadraticCurveTo(fx + off * 1.4, fy - 90, fx + off * 1.6, fy - 6);
    ctx.stroke();
  }
  // Scarf.
  ctx.fillStyle = '#c96a2e';
  ctx.fillRect(fx - 20, fy - 196 + breathe, 40, 12);
  ctx.fillRect(fx + 8, fy - 188 + breathe, 10, 34);
  // Head and bun.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(fx, fy - 214 + breathe, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2418';
  ctx.beginPath();
  ctx.arc(fx, fy - 220 + breathe, 17, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(fx, fy - 234 + breathe, 8, 0, Math.PI * 2);
  ctx.fill();
  // She faces the lantern (left): one eye, a hint of a nose.
  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.arc(fx - 8, fy - 216 + breathe, 2, 0, Math.PI * 2);
  ctx.fill();
  // Arm reaching toward the lantern, holding a small hand lamp.
  ctx.strokeStyle = '#1f4d4a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx - 12, fy - 176 + breathe);
  ctx.lineTo(fx - 58, fy - 148 + breathe);
  ctx.stroke();
  ctx.fillStyle = '#8a6a2f';
  ctx.beginPath();
  ctx.arc(fx - 62, fy - 144 + breathe, 7, 0, Math.PI * 2);
  ctx.fill();
  if (world.lit) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(fx - 62, fy - 144 + breathe, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Boots.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(fx - 26, fy - 8, 20, 8);
  ctx.fillRect(fx + 6, fy - 8, 20, 8);
}

// ---- glints, hover, UI ----

function paintGlint(ctx, x, y, t, phase) {
  const s = 9 + 3 * Math.sin(t * 3 + phase);
  const a = 0.55 + 0.35 * Math.sin(t * 3 + phase);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = `rgba(255,214,110,${a})`;
  ctx.shadowColor = '#ffd66e';
  ctx.shadowBlur = 14;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

function paintHover(ctx, world) {
  if (!world.hover) return;
  const spot = HOTSPOTS.find((h) => h.id === world.hover);
  if (!spot) return;
  const [x, y, w, h] = spot.rect;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,214,110,0.9)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ffd66e';
  ctx.shadowBlur = 18;
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 12);
  ctx.stroke();
  ctx.restore();
  // Label above the hotspot.
  ctx.font = 'bold 17px Georgia, serif';
  const tw = ctx.measureText(spot.label).width;
  const lx = Math.max(8, Math.min(W - tw - 28, x + w / 2 - tw / 2 - 10));
  const ly = Math.max(72, y - 34);
  ctx.fillStyle = 'rgba(12,10,8,0.88)';
  rr(ctx, lx, ly, tw + 20, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText(spot.label, lx + 10, ly + 20);
}

function paintTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(10,10,14,0.55)';
  ctx.fillRect(0, 0, W, 66);
  ctx.fillStyle = '#e8d9b0';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THE LAST LANTERN', 18, 40);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#9aa3b5';
  ctx.fillText(world.muted ? 'M — sound off' : 'M — sound on', 18, 60);

  // Inventory strip: two slots, top right.
  for (const slot of INVENTORY_SLOTS) {
    const [sx, sy, sw, sh] = slot.rect;
    const owned = slot.id === 'oil' ? world.hasOil : world.hasMatches;
    const used = slot.id === 'oil' ? world.usedOil : world.usedMatches;
    ctx.fillStyle = 'rgba(12,12,16,0.8)';
    rr(ctx, sx, sy, sw, sh, 8);
    ctx.fill();
    ctx.strokeStyle = world.selected === slot.id ? '#ffd66e' : 'rgba(200,190,160,0.5)';
    ctx.lineWidth = world.selected === slot.id ? 3 : 1.5;
    ctx.stroke();
    if (owned) {
      if (slot.id === 'oil') drawOilCanIcon(ctx, sx + 18, sy + 8, 0.85);
      else drawMatchIcon(ctx, sx + 18, sy + 8, 0.85);
      if (used) {
        ctx.fillStyle = 'rgba(10,10,12,0.62)';
        rr(ctx, sx, sy, sw, sh, 8);
        ctx.fill();
        ctx.fillStyle = '#ffd66e';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('USED', sx + sw / 2, sy + sh / 2 + 4);
      }
    } else {
      ctx.fillStyle = 'rgba(160,155,140,0.6)';
      ctx.font = '12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('—', sx + sw / 2, sy + sh / 2 + 4);
    }
  }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#cbbd93';
  ctx.textAlign = 'right';
  ctx.fillText('POCKET', 1052, 46);
  ctx.textAlign = 'left';
}

function drawOilCanIcon(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = '#a33327';
  rr(ctx, 0, 8, 44, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#c9a35f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(40, 14);
  ctx.lineTo(56, 4);
  ctx.stroke();
  ctx.restore();
}

function drawMatchIcon(ctx, x, y, k) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = '#c98f2e';
  rr(ctx, 0, 10, 48, 26, 3);
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(0, 15, 48, 4);
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(50, 22);
  ctx.lineTo(62, 2);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.arc(63, 1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintDialogue(ctx, world) {
  ctx.fillStyle = 'rgba(8,8,12,0.88)';
  rr(ctx, 16, DIALOGUE_Y, W - 32, 72, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,163,95,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f2e7c8';
  ctx.font = '19px Georgia, serif';
  ctx.textAlign = 'left';
  const text = lineText(world);
  const lines = wrap(ctx, text, W - 72);
  lines.forEach((ln, i) => ctx.fillText(ln, 36, DIALOGUE_Y + 30 + i * 24));
  if (!world.lineDone && world.phase !== 'title') {
    ctx.fillStyle = '#ffd66e';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('▸', W - 36, DIALOGUE_Y + 56);
    ctx.textAlign = 'left';
  }
}

function paintTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(6,8,14,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e7c8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = '#ffd66e';
  ctx.shadowBlur = 26;
  ctx.fillText('THE LAST LANTERN', W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#cbbd93';
  ctx.fillText('A lighthouse. A storm. One light left to kindle.', W / 2, 296);
  const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Click or press Enter to begin', W / 2, 380);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#9aa3b5';
  ctx.fillText('Tab cycles the hotspots · M mutes · R starts over', W / 2, 414);
  ctx.textAlign = 'left';
}

function paintWin(ctx, world, t) {
  ctx.fillStyle = 'rgba(8,8,14,0.62)';
  ctx.fillRect(0, 0, W, 214);
  ctx.fillRect(0, 470, W, H - 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.shadowColor = '#ffb03a';
  ctx.shadowBlur = 30;
  ctx.fillText('THE LIGHT IS LIT', W / 2, 130);
  ctx.shadowBlur = 0;
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#f2e7c8';
  ctx.fillText(winSummary(world), W / 2, 190);
  // "Press R" on a dark pill so it stays readable over the beam.
  ctx.font = 'bold 19px Georgia, serif';
  const label = 'Press R to play again';
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(8,8,12,0.85)';
  rr(ctx, W / 2 - tw / 2 - 18, 540, tw + 36, 38, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, W / 2, 565);
  ctx.textAlign = 'left';
}

// ---- the frame ----

export function drawFrame(ctx, world, t) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(Math.sin(world.elapsed * 55) * 3 * world.shake, 0);
  }
  paintWalls(ctx, world, t);
  paintWindow(ctx, world, t);
  paintBench(ctx, world);
  paintDoor(ctx, world);
  paintLantern(ctx, world, t);
  paintMira(ctx, world, t);
  ctx.restore();

  if (world.phase === 'play' || world.phase === 'intro') {
    // Gold glints mark the three usable hotspots.
    if (!world.hasOil || !world.hasMatches) paintGlint(ctx, 208, 400, t, 0);
    if (!world.lit) paintGlint(ctx, 640, 96, t, 1.4);
    paintGlint(ctx, 188, 82, t, 2.8);
  }
  paintHover(ctx, world);
  paintTopBar(ctx, world);
  paintDialogue(ctx, world);
  if (world.phase === 'title') paintTitle(ctx, world, t);
  if (world.phase === 'won') paintWin(ctx, world, t);
}
