// Draws one card face or card back. Cards are laid out on a 150x205 design grid and scaled to the target rect.

import { SUITS } from './config.js';
import { primaryValue } from './cards.js';
import { drawCardIcon, drawSuitEmblem } from './card-icons.js';
import { drawText, drawGlow, roundRectPath, wrapLines } from './draw-utils.js';
import { CARD_H, CARD_W } from './layout.js';

// opts: dim (unplayable), hover (lifted glow), glow (colour halo), alpha, tilt (radians)
export function drawCard(ctx, card, rect, opts = {}) {
  const suit = SUITS[card.suit];
  const scale = rect.w / CARD_W;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  if (opts.tilt) ctx.rotate(opts.tilt);
  ctx.scale(scale, scale);
  ctx.translate(-CARD_W / 2, -CARD_H / 2);

  if (opts.hover || opts.glow) drawGlow(ctx, CARD_W / 2, CARD_H / 2, 140, opts.glow || suit.light, 0.55);

  // drop shadow
  roundRectPath(ctx, 5, 9, CARD_W, CARD_H, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();

  // thick bright frame
  roundRectPath(ctx, 0, 0, CARD_W, CARD_H, 16);
  const frame = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  frame.addColorStop(0, suit.light);
  frame.addColorStop(0.5, suit.color);
  frame.addColorStop(1, suit.light);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#06101c';
  ctx.stroke();

  // parchment body
  roundRectPath(ctx, 7, 7, CARD_W - 14, CARD_H - 14, 11);
  ctx.fillStyle = '#fff6df';
  ctx.fill();

  // art window
  roundRectPath(ctx, 11, 52, CARD_W - 22, 78, 10);
  const art = ctx.createRadialGradient(CARD_W / 2, 90, 6, CARD_W / 2, 90, 80);
  art.addColorStop(0, suit.dark);
  art.addColorStop(1, '#050b18');
  ctx.fillStyle = art;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  drawGlow(ctx, CARD_W / 2, 92, 52, suit.color, 0.5);
  drawCardIcon(ctx, card.icon, CARD_W / 2 + 6, 91, 31, card.suit);

  // suit chip on the art window corner
  ctx.beginPath();
  ctx.arc(30, 112, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6df';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = suit.dark;
  ctx.stroke();
  drawSuitEmblem(ctx, card.suit, 30, 112, 10);

  // huge value number
  const value = primaryValue(card);
  const valueSize = value.value.length > 2 ? 40 : 52;
  drawText(ctx, value.value, 100, 28, valueSize, suit.color, { align: 'center', stroke: 7, strokeColor: '#06101c' });
  drawText(ctx, value.label, 100, 49, 12, suit.dark, { align: 'center', weight: '900' });

  // name banner
  roundRectPath(ctx, 8, 133, CARD_W - 16, 24, 8);
  ctx.fillStyle = suit.dark;
  ctx.fill();
  const nameSize = card.name.length > 13 ? 14 : 16;
  drawText(ctx, card.name, CARD_W / 2, 146, nameSize, '#ffffff', { align: 'center' });

  // effect line (up to two lines, sized so short effects stay on one line)
  const lines = wrapLines(ctx, card.text, CARD_W - 16, 14, '800').slice(0, 2);
  lines.forEach((line, i) => {
    const y = lines.length === 1 ? 171 : 162 + i * 18;
    drawText(ctx, line, CARD_W / 2, y, 14, '#1b2233', { align: 'center', weight: '800' });
  });

  // cost orb (top left, overlapping the frame)
  const unaffordable = opts.dim === true;
  ctx.beginPath();
  ctx.arc(26, 27, 24, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(20, 19, 3, 26, 27, 26);
  orb.addColorStop(0, unaffordable ? '#ff9a9a' : '#9fe4ff');
  orb.addColorStop(1, unaffordable ? '#b01818' : '#1560d6');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#06101c';
  ctx.beginPath();
  ctx.arc(26, 27, 26.5, 0, Math.PI * 2);
  ctx.stroke();
  drawText(ctx, String(card.cost), 26, 28, 32, '#ffffff', { align: 'center', stroke: 5 });

  if (unaffordable) {
    roundRectPath(ctx, 0, 0, CARD_W, CARD_H, 16);
    ctx.fillStyle = 'rgba(8, 10, 24, 0.58)';
    ctx.fill();
  }
  if (opts.hover) {
    roundRectPath(ctx, -2, -2, CARD_W + 4, CARD_H + 4, 18);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
  ctx.restore();
}

// A face-down card (the opponent's hand). Same size grid as a face.
export function drawCardBack(ctx, rect, accent = '#ffd23a') {
  const scale = rect.w / CARD_W;
  ctx.save();
  ctx.translate(rect.x, rect.y);
  ctx.scale(scale, scale);
  roundRectPath(ctx, 4, 6, CARD_W, CARD_H, 16);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  roundRectPath(ctx, 0, 0, CARD_W, CARD_H, 16);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#06101c';
  ctx.stroke();
  roundRectPath(ctx, 9, 9, CARD_W - 18, CARD_H - 18, 10);
  const body = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  body.addColorStop(0, '#1a3a8c');
  body.addColorStop(1, '#4a1a7a');
  ctx.fillStyle = body;
  ctx.fill();
  drawGlow(ctx, CARD_W / 2, CARD_H / 2, 60, '#ffd23a', 0.8);
  drawCardIcon(ctx, 'lantern', CARD_W / 2, CARD_H / 2, 42, 'star');
  ctx.restore();
}
