// Draws the live duel table: reef backdrop, captain panels, played cards, pile counts,
// action log, hand cards, end-turn button and control hints. Purely canvas drawing.

import { SUITS, FONT } from './config.js';
import { canPlay, captainOf, intentAmount, liveScore } from './duel.js';
import { drawText, drawPanel, drawGlow, roundRectPath, formatNumber } from './draw-utils.js';
import { drawCard, drawCardBack } from './render-cards.js';
import { drawCardIcon, drawSuitEmblem } from './card-icons.js';
import {
  handRect, playedRect, END_BUTTON, LOG_PANEL, TURN_CHIP, PLAYER_PORTRAIT, ENEMY_PORTRAIT,
} from './layout.js';

const INTENT_STYLE = {
  attack: { color: '#ff6a5a', icon: 'flame', suit: 'ember', label: 'ATTACK' },
  shield: { color: '#3fc8ff', icon: 'shell', suit: 'wave', label: 'SHIELD' },
  heal: { color: '#59f08a', icon: 'sprout', suit: 'leaf', label: 'HEAL' },
  curse: { color: '#c98bff', icon: 'thorn', suit: 'leaf', label: 'CURSE' },
  pass: { color: '#9aa7b8', icon: 'moon', suit: 'star', label: 'REGROUP' },
};

function pill(ctx, x, y, text, color, opts = {}) {
  const size = opts.size || 13;
  ctx.font = `900 ${size}px ${FONT}`;
  const w = Math.max(opts.minW || 0, ctx.measureText(text).width + size * 1.5);
  const h = opts.h || size + 13;
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = opts.bg || 'rgba(5, 16, 30, 0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  drawText(ctx, text, x + w / 2, y + h / 2 + 1, size, opts.textColor || color, { align: 'center' });
  return w;
}

function drawBigLife(ctx, cx, y, life, maxLife, color, size) {
  const main = String(Math.max(0, Math.ceil(life)));
  const tail = ` / ${maxLife}`;
  const mainFont = `900 ${size}px ${FONT}`;
  const tailSize = Math.max(14, Math.round(size * 0.38));
  ctx.font = mainFont;
  const wMain = ctx.measureText(main).width;
  ctx.font = `800 ${tailSize}px ${FONT}`;
  const wTail = ctx.measureText(tail).width;
  const total = wMain + 4 + wTail;
  const x = cx - total / 2;
  drawText(ctx, main, x, y, size, color, { weight: '900', stroke: Math.max(4, size * 0.14), strokeColor: '#04101c' });
  drawText(ctx, tail, x + wMain + 4, y + size * 0.14, tailSize, '#cfe9f5', { weight: '800', stroke: 4, strokeColor: '#04101c' });
}

function drawPileChip(ctx, x, y, label, count, accent) {
  const w = 104;
  const h = 54;
  drawPanel(ctx, x, y, w, h, { radius: 12, fill: 'rgba(4, 16, 30, 0.8)', edge: accent, edgeWidth: 2 });
  drawText(ctx, label, x + 9, y + 15, 9.5, '#9ccbe0', { weight: '900' });
  drawText(ctx, String(count), x + 9, y + 38, 25, '#ffffff', { weight: '900', stroke: 4 });
  // tiny card stack icon on the right, clear of the label
  ctx.save();
  ctx.translate(x + w - 23, y + h / 2);
  ctx.rotate(-0.1);
  roundRectPath(ctx, -12, -17, 24, 34, 4);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#04101c';
  ctx.stroke();
  roundRectPath(ctx, -8, -13, 16, 26, 3);
  ctx.fillStyle = 'rgba(8, 18, 44, 0.7)';
  ctx.fill();
  ctx.restore();
}

function drawShieldBadge(ctx, x, y, amount, opts = {}) {
  const color = amount > 0 ? '#3fc8ff' : '#5d7486';
  const text = `SHIELD ${amount}`;
  const size = opts.size || 13;
  ctx.font = `900 ${size}px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const h = opts.h || 28;
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = amount > 0 ? 'rgba(6, 38, 72, 0.92)' : 'rgba(6, 16, 30, 0.7)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  // shield glyph
  const sx = x + 17;
  const sy = y + h / 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 8);
  ctx.lineTo(sx + 8, sy - 5);
  ctx.lineTo(sx + 7, sy + 3);
  ctx.quadraticCurveTo(sx + 4, sy + 8, sx, sy + 10);
  ctx.quadraticCurveTo(sx - 4, sy + 8, sx - 7, sy + 3);
  ctx.lineTo(sx - 8, sy - 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  drawText(ctx, text, x + 31, sy + 1, size, amount > 0 ? '#d9f6ff' : '#8196a6', { weight: '900' });
  return w;
}

// ---------------------------------------------------------------- portraits

export function drawPortrait(ctx, id, cx, cy, r, ringColor, time = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const bg = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r * 1.15);
  bg.addColorStop(0, id === 'player' ? '#1a4f6c' : '#243a58');
  bg.addColorStop(1, '#050d1a');
  ctx.fillStyle = bg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.translate(cx, cy);
  const u = r / 50;
  ctx.scale(u, u);

  if (id === 'player') {
    ctx.beginPath();
    ctx.ellipse(0, 56, 48, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#12566b';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 42, 34, 12, 0, Math.PI, 0);
    ctx.fillStyle = '#ffd23a';
    ctx.fill();
    // hood
    ctx.beginPath();
    ctx.ellipse(0, -10, 39, 40, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0e4255';
    ctx.fill();
    // face
    ctx.beginPath();
    ctx.ellipse(0, -3, 28, 31, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c089';
    ctx.fill();
    // hair fringe
    ctx.beginPath();
    ctx.arc(0, -14, 29, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(8, -18, 0, -22);
    ctx.quadraticCurveTo(-12, -22, -24, -8);
    ctx.closePath();
    ctx.fillStyle = '#5b3420';
    ctx.fill();
    // eyes and smile
    for (const ex of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(ex, -3, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#14202e';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 1.2, -4.4, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 8, 9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#7a3b2a';
    ctx.stroke();
    // little lantern badge on the collar
    ctx.beginPath();
    ctx.arc(-26, 34, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#06101c';
    ctx.stroke();
  } else if (id === 'mira') {
    // long tidal hair
    ctx.beginPath();
    ctx.moveTo(-40, -6);
    ctx.quadraticCurveTo(-52, 34, -34, 60);
    ctx.lineTo(34, 60);
    ctx.quadraticCurveTo(52, 34, 40, -6);
    ctx.quadraticCurveTo(0, -50, -40, -6);
    ctx.fillStyle = '#0c5260';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 4, 25, 29, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c9f0e6';
    ctx.fill();
    // hair crest
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.quadraticCurveTo(-20, -42, 0, -38);
    ctx.quadraticCurveTo(24, -42, 30, -8);
    ctx.quadraticCurveTo(12, -22, 0, -16);
    ctx.quadraticCurveTo(-14, -22, -28, -8);
    ctx.fillStyle = '#12707e';
    ctx.fill();
    // glowing eyes
    for (const ex of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(ex, 0, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0e6f8a';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, 0, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#8ff2ff';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 13, 7, Math.PI * 0.2, Math.PI * 0.8);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2a6b78';
    ctx.stroke();
    // shell hairpin
    ctx.beginPath();
    ctx.arc(24, -22, 9, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffd9a8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#7a4c26';
    ctx.stroke();
  } else if (id === 'brine') {
    // shoulders
    ctx.beginPath();
    ctx.ellipse(0, 56, 48, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#4c1d24';
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e0a070';
    ctx.fill();
    // huge copper beard
    ctx.beginPath();
    ctx.moveTo(-28, 6);
    ctx.quadraticCurveTo(-36, 38, -12, 48);
    ctx.lineTo(-2, 40);
    ctx.lineTo(8, 50);
    ctx.lineTo(16, 40);
    ctx.quadraticCurveTo(36, 34, 28, 6);
    ctx.quadraticCurveTo(14, 20, 0, 16);
    ctx.quadraticCurveTo(-14, 20, -28, 6);
    ctx.fillStyle = '#c9542a';
    ctx.fill();
    // brows
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#5a2414';
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(-6, -8);
    ctx.moveTo(18, -12);
    ctx.lineTo(6, -8);
    ctx.stroke();
    // eye + patch
    ctx.beginPath();
    ctx.arc(-11, -3, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#18202c';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(11, -3, 8, 7, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#141923';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#141923';
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(28, -18);
    ctx.stroke();
    // tricorn hat
    ctx.beginPath();
    ctx.moveTo(-40, -18);
    ctx.quadraticCurveTo(0, -44, 40, -18);
    ctx.quadraticCurveTo(20, -26, 0, -22);
    ctx.quadraticCurveTo(-20, -26, -40, -18);
    ctx.fillStyle = '#1b2438';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20, -22);
    ctx.quadraticCurveTo(0, -52, 20, -22);
    ctx.closePath();
    ctx.fillStyle = '#222d46';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd23a';
    ctx.beginPath();
    ctx.moveTo(-38, -19);
    ctx.quadraticCurveTo(0, -40, 38, -19);
    ctx.stroke();
  } else {
    // warden cloak
    ctx.beginPath();
    ctx.ellipse(0, 58, 48, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#182a2c';
    ctx.fill();
    // stone mask face
    ctx.beginPath();
    ctx.ellipse(0, 2, 26, 31, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#9bb5a5';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#51685e';
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-12, 20);
    ctx.moveTo(14, -16);
    ctx.lineTo(8, 6);
    ctx.stroke();
    // glowing eyes
    for (const ex of [-9, 9]) {
      ctx.beginPath();
      ctx.arc(ex, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2a08';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, 0, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd23a';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-9, 16);
    ctx.lineTo(9, 16);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3d5249';
    ctx.stroke();
    // moss beard
    ctx.fillStyle = '#2f6a4c';
    for (const [x0, len] of [[-16, 20], [-6, 26], [5, 24], [15, 18]]) {
      ctx.beginPath();
      ctx.moveTo(x0, 26);
      ctx.quadraticCurveTo(x0 - 3, 26 + len * 0.5, x0 + 2, 26 + len);
      ctx.quadraticCurveTo(x0 + 6, 26 + len * 0.5, x0 + 5, 26);
      ctx.closePath();
      ctx.fill();
    }
    // lantern crown
    ctx.beginPath();
    ctx.moveTo(-26, -22);
    ctx.lineTo(26, -22);
    ctx.lineTo(20, -34);
    ctx.lineTo(-20, -34);
    ctx.closePath();
    ctx.fillStyle = '#8a6a1a';
    ctx.fill();
    const flick = 0.75 + 0.25 * Math.sin(time * 5);
    drawGlow(ctx, 0, -42, 24 * flick, '#ffd23a', 0.8);
    drawCardIcon(ctx, 'lantern', 0, -42, 9, 'star');
  }
  ctx.restore();

  const glowPulse = 0.35 + 0.15 * Math.sin(time * 2 + cx);
  drawGlow(ctx, cx, cy, r * 1.35, ringColor, 0.16 + glowPulse * 0.1);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#04101c';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = ringColor;
  ctx.stroke();
}

// ---------------------------------------------------------------- backdrop and slab

export function drawBackdrop(ctx, time = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#04101f');
  g.addColorStop(0.45, '#0a2540');
  g.addColorStop(1, '#04121f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);

  drawGlow(ctx, 640, 320, 620, '#1d7096', 0.55);
  drawGlow(ctx, 110, 660, 240, '#ff9a3a', 0.12);
  drawGlow(ctx, 1170, 660, 240, '#ff9a3a', 0.12);

  // wobbling light shafts from above
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const x = 160 + i * 250 + Math.sin(time * 0.4 + i) * 24;
    const w = 90 + (i % 2) * 40;
    const grad = ctx.createLinearGradient(x, 0, x + 70, 560);
    grad.addColorStop(0, 'rgba(120, 225, 255, 0.12)');
    grad.addColorStop(1, 'rgba(120, 225, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w + 150, 560);
    ctx.lineTo(x + 80, 560);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // rising bubbles
  for (let i = 0; i < 28; i++) {
    const bx = (i * 173.3 + 40 * Math.sin(i * 2.1)) % 1280;
    const speed = 14 + (i % 4) * 8;
    const by = 740 - ((i * 97 + time * speed) % 760);
    const br = 1.6 + (i % 4);
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(170, 235, 255, ${0.16 + (i % 3) * 0.08})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // dark coral silhouettes in the corners
  ctx.save();
  ctx.fillStyle = 'rgba(6, 22, 34, 0.85)';
  drawCoralSilhouette(ctx, 46, 720, 1.5, time);
  drawCoralSilhouette(ctx, 1234, 720, 1.5, time + 1.4);
  ctx.restore();
}

function drawCoralSilhouette(ctx, x, baseY, scale, time) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  const sway = Math.sin(time * 0.9) * 3;
  ctx.strokeStyle = '#061622';
  ctx.lineCap = 'round';
  const branches = [
    [0, 0, 0, -150, 30],
    [0, -40, -48, -100, 20],
    [0, -70, 46, -126, 18],
    [-22, -74, -46, -146, 14],
    [22, -96, 42, -168, 13],
  ];
  for (const [x1, y1, x2, y2, lw] of branches) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + sway, (y1 + y2) / 2, x2 + sway * 1.6, y2);
    ctx.stroke();
  }
  // kelp strands
  ctx.strokeStyle = 'rgba(12, 46, 44, 0.9)';
  for (const dx of [-58, 62]) {
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(dx, 0);
    ctx.bezierCurveTo(dx + 18 + sway, -60, dx - 18 - sway, -110, dx + sway * 2, -170);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawArena(ctx, state, ui, time = 0) {
  const x = 170;
  const y = 150;
  const w = 940;
  const h = 334;
  // outer rim
  roundRectPath(ctx, x - 8, y - 8, w + 16, h + 16, 34);
  ctx.fillStyle = '#06101c';
  ctx.fill();
  roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 30);
  const rim = ctx.createLinearGradient(x, y, x + w, y + h);
  rim.addColorStop(0, '#d8a94a');
  rim.addColorStop(0.5, '#ffd23a');
  rim.addColorStop(1, '#a06a2a');
  ctx.fillStyle = rim;
  ctx.fill();

  // table surface
  roundRectPath(ctx, x, y, w, h, 26);
  const top = ctx.createLinearGradient(0, y, 0, y + h);
  top.addColorStop(0, '#0a3c4c');
  top.addColorStop(0.55, '#062a3c');
  top.addColorStop(1, '#041a2b');
  ctx.fillStyle = top;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#04101c';
  ctx.stroke();

  // caustic ripple lines across the slab
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 26);
  ctx.clip();
  for (let row = 0; row < 5; row++) {
    const yy = y + 40 + row * 72;
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 20) {
      const py = yy + Math.sin(px * 0.02 + time * 0.8 + row) * 8;
      if (px === x) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = `rgba(110, 220, 240, ${0.07 + (row % 2) * 0.03})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // corner lanterns on the slab
  for (const lx of [x + 26, x + w - 26]) {
    const flick = 0.8 + 0.2 * Math.sin(time * 4 + lx);
    drawGlow(ctx, lx, y + 26, 46 * flick, '#ffb347', 0.55);
    drawCardIcon(ctx, 'lantern', lx, y + 26, 12, 'star');
  }
  ctx.restore();

  // piles
  const p = state.player;
  const e = state.enemy;
  if (p) {
    drawPileChip(ctx, 190, 196, 'DECK', p.deck.length, '#3fc8ff');
    drawPileChip(ctx, 190, 258, 'DISCARD', p.discard.length, '#ffd23a');
  }
  if (e) {
    drawPileChip(ctx, 986, 196, 'FOE DECK', e.deck.length, '#ff6a5a');
    drawPileChip(ctx, 986, 258, 'FOE DISC', e.discard.length, '#c98bff');
  }
}

// ---------------------------------------------------------------- opponent panel

export function drawOpponent(ctx, state, ui, time = 0) {
  const enemy = state.enemy;
  const captain = captainOf(state);
  if (!enemy) return;

  // top panel
  const g = ctx.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, 'rgba(9, 28, 50, 0.96)');
  g.addColorStop(1, 'rgba(5, 16, 32, 0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 146);
  ctx.fillStyle = 'rgba(255, 210, 58, 0.75)';
  ctx.fillRect(0, 144, 1280, 2);

  drawPortrait(ctx, captain.portrait, ENEMY_PORTRAIT.x, ENEMY_PORTRAIT.y, ENEMY_PORTRAIT.r, '#ff9a5a', time);

  // name and blurb
  drawText(ctx, captain.name, 148, 32, 25, '#ffffff', { weight: '900', stroke: 5, strokeColor: '#04101c' });
  drawText(ctx, `CAPTAIN ${state.captainIndex + 1} OF 3`, 148, 56, 11, '#ffd23a', { weight: '900' });
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#9cc6dc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(captain.blurb, 148, 76);

  // life bar
  const barX = 148;
  const barY = 94;
  const barW = 216;
  const barH = 13;
  roundRectPath(ctx, barX, barY, barW, barH, 6);
  ctx.fillStyle = '#1b0f16';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5a2a2a';
  ctx.stroke();
  const frac = Math.max(0, enemy.life / enemy.maxLife);
  if (frac > 0) {
    roundRectPath(ctx, barX + 2, barY + 2, Math.max(4, (barW - 4) * frac), barH - 4, 4);
    const lg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    lg.addColorStop(0, '#ff4b4b');
    lg.addColorStop(1, '#ffb347');
    ctx.fillStyle = lg;
    ctx.fill();
  }

  // giant life
  const lifeColor = enemy.life <= enemy.maxLife * 0.3 ? '#ff5a5a' : '#ffffff';
  drawBigLife(ctx, 512, 56, enemy.life, enemy.maxLife, lifeColor, 54);
  drawText(ctx, 'LIFE', 512, 104, 11, '#ffd23a', { align: 'center', weight: '900' });

  // shield and status chips, wrapped so pills stay clear of the intent panel at x=760
  drawShieldBadge(ctx, 596, 34, enemy.shield);
  const statusList = [];
  if (enemy.burn > 0) statusList.push([`BURN ${enemy.burn}`, '#ff9a3a']);
  if (enemy.poison > 0) statusList.push([`POISON ${enemy.poison}`, '#9bff4f']);
  if (enemy.weak) statusList.push(['WEAKENED', '#9aa7b8']);
  if (enemy.doubleNext) statusList.push(['NEXT x2', '#ffd23a']);
  const statusStart = 596;
  const statusMax = 752;
  const statusSize = 12;
  const statusGap = 5;
  let statusRow = 0;
  let statusX = statusStart;
  for (const [text, color] of statusList) {
    ctx.font = `900 ${statusSize}px ${FONT}`;
    const w = ctx.measureText(text).width + statusSize * 1.5;
    if (statusX > statusStart && statusX + w > statusMax) {
      statusRow = Math.min(1, statusRow + 1);
      statusX = statusStart;
    }
    if (statusRow >= 1 && statusX + w > statusMax) break;
    pill(ctx, statusX, 74 + statusRow * 26, text, color, { size: statusSize, h: 24 });
    statusX += w + statusGap;
  }
  drawText(ctx, 'STATUS EFFECTS', 596, 134, 9, '#6b8fa6', { weight: '800' });

  // intent panel (shows the duel outcome once the fight is decided)
  const intent = state.intent;
  const duelWon = state.phase === 'victory' || state.phase === 'reward';
  const duelOver = duelWon || state.phase === 'defeat';
  let style = INTENT_STYLE[intent ? intent.kind : 'pass'] || INTENT_STYLE.pass;
  let label = intent ? style.label : 'REGROUP';
  let amount = intentAmount(state);
  let planText = intent && intent.plan.length ? intent.plan.map((c) => c.name).join(' + ') : 'gathering strength';
  if (duelOver) {
    style = { color: duelWon ? '#ffd23a' : '#ff6a5a', icon: duelWon ? 'nova' : 'flame', suit: duelWon ? 'star' : 'ember' };
    label = duelWon ? 'DEFEATED' : 'VICTORIOUS';
    amount = 0;
    planText = duelWon ? 'The lantern is yours' : 'The reef holds the lantern';
  }
  const ix = 760;
  const iy = 16;
  const iw = 226;
  const ih = 114;
  drawPanel(ctx, ix, iy, iw, ih, { radius: 14, fill: 'rgba(4, 14, 28, 0.9)', edge: style.color, edgeWidth: 3 });
  drawText(ctx, duelOver ? 'DUEL OVER' : 'ENEMY INTENT', ix + iw / 2, iy + 20, 10, style.color, { align: 'center', weight: '900' });
  drawCardIcon(ctx, style.icon, ix + 34, iy + 56, 16, style.suit);
  if (intent && intent.kind !== 'pass' && !duelOver) {
    drawText(ctx, `${label} ${amount}`, ix + 60, iy + 54, 27, style.color, { weight: '900', stroke: 5, strokeColor: '#04101c' });
  } else {
    drawText(ctx, label, ix + 60, iy + 54, duelOver ? 23 : 25, style.color, { weight: '900', stroke: 5, strokeColor: '#04101c' });
  }
  let planSize = 10.5;
  ctx.font = `800 ${planSize}px ${FONT}`;
  while (ctx.measureText(planText).width > iw - 24 && planSize > 7) {
    planSize -= 0.5;
    ctx.font = `800 ${planSize}px ${FONT}`;
  }
  drawText(ctx, planText, ix + iw / 2, iy + 92, planSize, '#b7d4e4', { align: 'center', weight: '800' });
  // pulsing border highlight for lethal attacks
  if (!duelOver && intent && intent.kind === 'attack' && amount >= state.player.life + state.player.shield) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 8);
    roundRectPath(ctx, ix - 3, iy - 3, iw + 6, ih + 6, 16);
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(255, 90, 90, ${0.35 + pulse * 0.65})`;
    ctx.stroke();
  }

  // opponent hand backs, fanned
  const count = enemy.hand.length;
  const cx = 1128;
  const cy = 70;
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2);
    const angle = off * 0.075;
    ctx.save();
    ctx.translate(cx + off * 27, cy + Math.abs(off) * 4);
    ctx.rotate(angle);
    drawCardBack(ctx, { x: -27, y: -37, w: 54, h: 74 }, '#ff9a5a');
    ctx.restore();
  }
  drawText(ctx, `HAND ${count}`, cx, 130, 11, '#9cc6dc', { align: 'center', weight: '800' });
}

// ---------------------------------------------------------------- centre zone

export function drawCenter(ctx, state, ui, time = 0) {
  const table = state.table || [];
  if (table.length === 0) {
    // empty play slot hint
    const hint = state.phase === 'enemy' ? 'OPPONENT IS PLAYING' : state.phase === 'player' ? 'PLAY A CARD HERE' : 'THE TABLE';
    roundRectPath(ctx, 506, 190, 268, 136, 16);
    ctx.fillStyle = 'rgba(4, 16, 30, 0.35)';
    ctx.fill();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(140, 215, 240, 0.4)';
    ctx.stroke();
    ctx.setLineDash([]);
    drawText(ctx, hint, 640, 258, 17, 'rgba(170, 225, 245, 0.7)', { align: 'center', weight: '900' });
  } else {
    const n = table.length;
    table.forEach((entry, i) => {
      const rect = playedRect(i, n);
      const last = i === n - 1;
      drawCard(ctx, entry.card, rect, {
        glow: last ? SUITS[entry.card.suit].light : null,
        hover: false,
        alpha: last ? 1 : 0.88,
      });
      // side ribbon: who played it
      const tag = entry.who === 'player' ? 'YOU' : captainOf(state).short;
      const tagColor = entry.who === 'player' ? '#59f08a' : '#ff7a5a';
      if (last) {
        pill(ctx, rect.x, rect.y - 15, tag, tagColor, { size: 10, h: 18 });
      }
    });
  }

  // action log banner
  drawPanel(ctx, LOG_PANEL.x, LOG_PANEL.y, LOG_PANEL.w, LOG_PANEL.h, {
    radius: 12, fill: 'rgba(3, 12, 24, 0.9)', edge: 'rgba(255, 210, 58, 0.85)', edgeWidth: 2,
  });
  drawText(ctx, 'LOG', LOG_PANEL.x + 14, LOG_PANEL.y + 15, 9, '#ffd23a', { weight: '900' });
  const message = state.lastAction && state.lastAction.text
    ? state.lastAction.text
    : (state.log && state.log.length ? state.log[state.log.length - 1] : 'The Lantern Reef awaits a challenger.');
  let size = 16;
  ctx.font = `900 ${size}px ${FONT}`;
  while (ctx.measureText(message).width > LOG_PANEL.w - 32 && size > 10) {
    size -= 1;
    ctx.font = `900 ${size}px ${FONT}`;
  }
  drawText(ctx, message, LOG_PANEL.x + LOG_PANEL.w / 2, LOG_PANEL.y + 32, size, '#ffffff', {
    align: 'center', weight: '900', shadow: true,
  });

  // turn chip
  drawPanel(ctx, TURN_CHIP.x, TURN_CHIP.y, TURN_CHIP.w, TURN_CHIP.h, {
    radius: 16, fill: 'rgba(4, 16, 32, 0.92)', edge: state.phase === 'player' ? '#ffd23a' : '#ff6a5a', edgeWidth: 2.5,
  });
  drawText(ctx, `TURN ${state.turn}`, TURN_CHIP.x + 22, TURN_CHIP.y + 30, 18, '#ffd23a', { weight: '900' });
  const turnText = state.phase === 'enemy' ? 'ENEMY TURN' : state.phase === 'player' ? 'YOUR TURN' : 'STANDING BY';
  const turnColor = state.phase === 'enemy' ? '#ff7a6a' : '#ffffff';
  const pulse = state.phase === 'player' ? 1 : 0.7 + 0.3 * Math.sin(time * 6);
  drawText(ctx, turnText, TURN_CHIP.x + TURN_CHIP.w - 22, TURN_CHIP.y + 30, 22, turnColor, {
    align: 'right', weight: '900', stroke: 4, strokeColor: '#04101c',
  });
  if (state.phase === 'player' && state.player) {
    drawText(ctx, `ENERGY ${state.player.energy} / ${state.player.maxEnergy}`, TURN_CHIP.x + TURN_CHIP.w / 2, TURN_CHIP.y + 30, 11, `rgba(190, 225, 245, ${pulse})`, { align: 'center', weight: '800' });
  }

  // combo badge, left of the turn chip
  const combo = state.lastAction && state.lastAction.result ? state.lastAction.result.combo : null;
  if (combo) {
    const suit = SUITS[combo.suit];
    const bx = 248;
    const by = 430;
    roundRectPath(ctx, bx, by, 176, 48, 24);
    ctx.fillStyle = suit.dark;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = suit.light;
    ctx.stroke();
    drawSuitEmblem(ctx, combo.suit, bx + 26, by + 24, 12);
    drawText(ctx, `COMBO x${combo.count}`, bx + 46, by + 19, 18, suit.light, { weight: '900', stroke: 4, strokeColor: '#04101c' });
    drawText(ctx, suit.comboText, bx + 46, by + 37, 10, '#ffffff', { weight: '900' });
  } else if (state.player && state.player.doubleNext) {
    pill(ctx, 252, 432, 'NEXT CARD x2', '#ffd23a', { size: 15, h: 38, minW: 160 });
  }

  // right-side support badge
  if (state.player && state.player.weak) {
    pill(ctx, 870, 436, 'WEAKENED', '#9aa7b8', { size: 14, h: 36, minW: 150 });
  }
}

// ---------------------------------------------------------------- player panel and hand

export function drawPlayer(ctx, state, ui, time = 0) {
  const player = state.player;
  if (!player) return;

  drawPanel(ctx, 6, 350, 228, 144, { radius: 16, fill: 'rgba(5, 18, 34, 0.9)', edge: 'rgba(255, 210, 58, 0.85)', edgeWidth: 2.5 });
  drawPortrait(ctx, 'player', PLAYER_PORTRAIT.x, PLAYER_PORTRAIT.y, PLAYER_PORTRAIT.r, '#ffd23a', time);

  const x0 = 108;
  const lifeColor = player.life <= player.maxLife * 0.3 ? '#ff5a5a' : '#ffffff';
  const main = String(player.life);
  drawText(ctx, main, x0, 384, 42, lifeColor, { weight: '900', stroke: 6, strokeColor: '#04101c' });
  ctx.font = `900 42px ${FONT}`;
  const wMain = ctx.measureText(main).width;
  drawText(ctx, `/ ${player.maxLife}`, x0 + wMain + 4, 394, 16, '#cfe9f5', { weight: '800', stroke: 4, strokeColor: '#04101c' });

  // life bar
  const barW = 110;
  const frac = Math.max(0, player.life / player.maxLife);
  roundRectPath(ctx, x0, 405, barW, 8, 4);
  ctx.fillStyle = '#101c2c';
  ctx.fill();
  if (frac > 0) {
    roundRectPath(ctx, x0, 405, Math.max(4, barW * frac), 8, 4);
    ctx.fillStyle = frac <= 0.3 ? '#ff4b4b' : '#59f08a';
    ctx.fill();
  }

  // shield chip
  drawShieldBadge(ctx, x0, 417, player.shield, { size: 11, h: 20 });

  // energy label, orbs and count
  drawText(ctx, 'ENERGY', x0, 445, 9, '#ffd23a', { weight: '900' });
  const maxE = Math.max(1, player.maxEnergy);
  for (let i = 0; i < maxE; i++) {
    const ox = x0 + 7 + i * 17;
    const oy = 465;
    const filled = i < player.energy;
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    if (filled) {
      drawGlow(ctx, ox, oy, 14, '#ffd23a', 0.5);
      const og = ctx.createRadialGradient(ox - 2, oy - 2, 1, ox, oy, 7.5);
      og.addColorStop(0, '#fff7c4');
      og.addColorStop(1, '#e8a51b');
      ctx.fillStyle = og;
    } else {
      ctx.fillStyle = '#17283a';
    }
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = filled ? '#fff6d0' : '#3a5268';
    ctx.stroke();
  }
  drawText(ctx, `${player.energy}/${player.maxEnergy}`, x0 + 7 + (maxE - 1) * 17 + 15, 465, 12, '#ffe9a8', { weight: '900' });

  // score and turn
  drawText(ctx, `SCORE ${formatNumber(liveScore(state))}`, x0, 484, 11, '#ffffff', { weight: '900' });
  drawText(ctx, `TURN ${state.turn}`, 224, 484, 11, '#9cc6dc', { align: 'right', weight: '900' });
}

export function drawHand(ctx, state, ui) {
  const hand = state.player ? state.player.hand : [];
  const count = hand.length;
  const interactive = state.phase === 'player' && ui.scene === 'playing' && !ui.paused;
  for (let i = 0; i < count; i++) {
    const card = hand[i];
    const hovered = interactive && ui.hoverCard === i;
    const rect = handRect(i, count, hovered ? i : -1);
    const playable = state.phase === 'player' && canPlay(state, i);
    const dim = state.phase === 'player' && !playable;
    drawCard(ctx, card, rect, {
      dim,
      hover: hovered && playable,
      glow: hovered && playable ? SUITS[card.suit].light : null,
    });
    // key badge
    if (interactive) {
      const kx = rect.x + rect.w - 15;
      const ky = rect.y + rect.h - 15;
      ctx.beginPath();
      ctx.arc(kx, ky, 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(4, 12, 24, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = playable ? '#ffd23a' : '#7a4a4a';
      ctx.stroke();
      drawText(ctx, String(i + 1), kx, ky + 1, 12, playable ? '#ffffff' : '#d69a9a', { align: 'center', weight: '900' });
    }
  }
}

export function drawEndTurn(ctx, state, ui, time = 0) {
  const r = END_BUTTON;
  const enabled = state.phase === 'player' && ui.scene === 'playing' && !ui.paused;
  const hover = enabled && ui.hoverButton === 'end';
  const glow = 0.35 + 0.25 * Math.sin(time * 4);
  if (enabled) drawGlow(ctx, r.x + r.w / 2, r.y + r.h / 2, 150, '#ffb347', glow * 0.5);
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  if (enabled) {
    g.addColorStop(0, hover ? '#fff3a6' : '#ffe36a');
    g.addColorStop(0.5, hover ? '#ffc447' : '#ffb02e');
    g.addColorStop(1, hover ? '#ff9d2e' : '#e88a1a');
  } else {
    g.addColorStop(0, '#3c4a5c');
    g.addColorStop(1, '#25313f');
  }
  roundRectPath(ctx, r.x + 3, r.y + 5, r.w, r.h, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 18);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = enabled ? '#fff6d0' : '#536578';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#04101c';
  roundRectPath(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 19);
  ctx.stroke();
  drawText(ctx, enabled ? 'END TURN' : 'WAIT...', r.x + r.w / 2, r.y + 31, 26, enabled ? '#1a1305' : '#93a5b8', { align: 'center', weight: '900' });
  drawText(ctx, 'SPACE / ENTER', r.x + r.w / 2, r.y + 57, 10, enabled ? '#5a3a05' : '#6f8296', { align: 'center', weight: '900' });
}

export function drawControlHints(ctx, ui) {
  const x = 16;
  const y0 = 522;
  const lines = [
    ['1-7 / CLICK', 'Play a card'],
    ['SPACE / ENTER', 'End turn'],
    ['P / ESC', 'Pause'],
    ['R', 'Restart ladder'],
    ['M', ui.muted ? 'Sound: OFF' : 'Sound: ON'],
  ];
  lines.forEach(([key, text], i) => {
    const y = y0 + i * 24;
    ctx.font = `900 11px ${FONT}`;
    const kw = ctx.measureText(key).width + 14;
    roundRectPath(ctx, x, y - 9, kw, 18, 6);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.9)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = i === 4 && ui.muted ? '#ff7a7a' : '#4f7c98';
    ctx.stroke();
    drawText(ctx, key, x + kw / 2, y + 1, 10, i === 4 && ui.muted ? '#ffb0b0' : '#cfe9f5', { align: 'center', weight: '900' });
    drawText(ctx, text, x + 104, y + 1, 11, '#8fb6cc', { weight: '800' });
  });
}

export function drawFloaters(ctx, floaters) {
  if (!floaters) return;
  for (const f of floaters) {
    const k = 1 - f.life / f.maxLife;
    const alpha = Math.max(0, 1 - k * k);
    const y = f.y - k * 46;
    ctx.save();
    ctx.globalAlpha = alpha;
    drawText(ctx, f.text, f.x, y, f.size || 24, f.color || '#ffffff', {
      align: 'center', weight: '900', stroke: 6, strokeColor: '#04101c', shadow: true,
    });
    ctx.restore();
  }
}

export { drawBigLife, pill, drawPileChip, drawShieldBadge };
