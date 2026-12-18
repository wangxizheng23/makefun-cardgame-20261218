// Small canvas helpers shared by every renderer: rounded paths, outlined text, panels, wrapping.

import { FONT } from './config.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draws bold text centred vertically on y. opts: align, weight, stroke (width), strokeColor, shadow.
export function drawText(ctx, text, x, y, size, color, opts = {}) {
  ctx.font = `${opts.weight || '900'} ${size}px ${FONT}`;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (opts.shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(text, x + 2, y + 3);
  }
  if (opts.stroke) {
    ctx.lineWidth = opts.stroke;
    ctx.strokeStyle = opts.strokeColor || '#06101c';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawPanel(ctx, x, y, w, h, opts = {}) {
  roundRectPath(ctx, x, y, w, h, opts.radius ?? 14);
  ctx.fillStyle = opts.fill || 'rgba(5, 18, 34, 0.82)';
  ctx.fill();
  if (opts.edge !== null) {
    ctx.lineWidth = opts.edgeWidth || 3;
    ctx.strokeStyle = opts.edge || '#ffe08a';
    ctx.stroke();
  }
}

export function wrapLines(ctx, text, maxWidth, size, weight = '800') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawGlow(ctx, x, y, radius, color, alpha = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function formatNumber(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
