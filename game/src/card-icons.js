// Bold code-drawn icon scenes for every card (flame, wave, leaf, star, shell, lantern, anchor, coral...).
// Every icon is drawn inside a box of about 2*s by 2*s centred on (cx, cy).

import { SUITS } from './config.js';

function fillStroke(ctx, fill, line = '#0a1420', width = 3) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = line;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function circle(ctx, x, y, r, fill, line) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fillStroke(ctx, fill, line);
}

function polygon(ctx, points, fill, line) {
  ctx.beginPath();
  points.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  fillStroke(ctx, fill, line);
}

function starPoints(cx, cy, outer, inner, spikes, rotation = -Math.PI / 2) {
  const points = [];
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i * Math.PI) / spikes;
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return points;
}

function flame(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.bezierCurveTo(cx + s * 0.2, cy - s * 0.5, cx + s * 0.95, cy - s * 0.1, cx + s * 0.7, cy + s * 0.5);
  ctx.bezierCurveTo(cx + s * 0.5, cy + s * 0.95, cx - s * 0.5, cy + s * 0.95, cx - s * 0.7, cy + s * 0.5);
  ctx.bezierCurveTo(cx - s * 0.9, cy, cx - s * 0.3, cy - s * 0.3, cx, cy - s);
  fillStroke(ctx, c.color);
  ctx.beginPath();
  ctx.moveTo(cx + s * 0.05, cy - s * 0.2);
  ctx.bezierCurveTo(cx + s * 0.5, cy + s * 0.2, cx + s * 0.4, cy + s * 0.75, cx, cy + s * 0.75);
  ctx.bezierCurveTo(cx - s * 0.4, cy + s * 0.75, cx - s * 0.35, cy + s * 0.2, cx + s * 0.05, cy - s * 0.2);
  fillStroke(ctx, c.light, 'rgba(0,0,0,0)', 0);
}

function wave(ctx, cx, cy, s, c) {
  for (let row = 0; row < 3; row++) {
    const y = cy - s * 0.55 + row * s * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - s, y + s * 0.4);
    for (let i = 0; i < 4; i++) {
      const x0 = cx - s + i * s * 0.5;
      ctx.quadraticCurveTo(x0 + s * 0.125, y - s * 0.2, x0 + s * 0.25, y + s * 0.1);
      ctx.quadraticCurveTo(x0 + s * 0.375, y + s * 0.4, x0 + s * 0.5, y + s * 0.1);
    }
    ctx.lineTo(cx + s, y + s * 0.6);
    ctx.lineTo(cx - s, y + s * 0.6);
    ctx.closePath();
    fillStroke(ctx, row === 1 ? c.light : c.color);
  }
}

function leaf(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.8, cy + s * 0.8);
  ctx.bezierCurveTo(cx - s * 1.0, cy - s * 0.4, cx, cy - s * 1.0, cx + s * 0.9, cy - s * 0.9);
  ctx.bezierCurveTo(cx + s * 1.0, cy, cx + s * 0.3, cy + s * 0.9, cx - s * 0.8, cy + s * 0.8);
  fillStroke(ctx, c.color);
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.9, cy + s * 0.9);
  ctx.quadraticCurveTo(cx, cy, cx + s * 0.7, cy - s * 0.7);
  ctx.lineWidth = 4;
  ctx.strokeStyle = c.light;
  ctx.stroke();
}

function star(ctx, cx, cy, s, c) {
  polygon(ctx, starPoints(cx, cy, s, s * 0.45, 5), c.color);
  circle(ctx, cx, cy, s * 0.22, c.light, c.dark);
}

function shell(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.2, cy + s * 0.9);
  ctx.lineTo(cx - s, cy - s * 0.1);
  ctx.quadraticCurveTo(cx, cy - s * 1.3, cx + s, cy - s * 0.1);
  ctx.lineTo(cx + s * 0.2, cy + s * 0.9);
  ctx.closePath();
  fillStroke(ctx, c.color);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.85);
    ctx.lineTo(cx + i * s * 0.38, cy - s * 0.55 + Math.abs(i) * s * 0.18);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.dark;
    ctx.stroke();
  }
}

function lantern(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.85, s * 0.28, Math.PI, 0);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0a1420';
  ctx.stroke();
  polygon(ctx, [[cx - s * 0.5, cy - s * 0.6], [cx + s * 0.5, cy - s * 0.6], [cx + s * 0.4, cy - s * 0.4], [cx - s * 0.4, cy - s * 0.4]], '#444f66');
  ctx.beginPath();
  ctx.roundRect(cx - s * 0.55, cy - s * 0.4, s * 1.1, s * 1.1, 10);
  fillStroke(ctx, c.color);
  ctx.beginPath();
  ctx.roundRect(cx - s * 0.3, cy - s * 0.2, s * 0.6, s * 0.7, 8);
  fillStroke(ctx, '#fffbe0', c.dark, 2);
  polygon(ctx, [[cx - s * 0.6, cy + s * 0.7], [cx + s * 0.6, cy + s * 0.7], [cx + s * 0.45, cy + s * 0.95], [cx - s * 0.45, cy + s * 0.95]], '#444f66');
}

function anchor(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0a1420';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.7);
  ctx.lineTo(cx, cy + s * 0.8);
  ctx.moveTo(cx - s * 0.5, cy - s * 0.3);
  ctx.lineTo(cx + s * 0.5, cy - s * 0.3);
  ctx.arc(cx, cy + s * 0.1, s * 0.85, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  ctx.strokeStyle = c.light;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.9, s * 0.25, 0, Math.PI * 2);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function coral(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  const branches = [
    [0, s * 0.9, 0, -s * 0.8], [0, s * 0.3, -s * 0.6, -s * 0.4], [0, s * 0.1, s * 0.6, -s * 0.5],
    [-s * 0.6, -s * 0.4, -s * 0.8, -s * 0.9], [s * 0.6, -s * 0.5, s * 0.85, -s * 0.9],
  ];
  for (const [color, width] of [['#0a1420', 17], [c.color, 10]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const [x1, y1, x2, y2] of branches) {
      ctx.beginPath();
      ctx.moveTo(cx + x1, cy + y1);
      ctx.lineTo(cx + x2, cy + y2);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
}

function bubbles(ctx, cx, cy, s, c) {
  circle(ctx, cx - s * 0.3, cy + s * 0.3, s * 0.55, c.color);
  circle(ctx, cx + s * 0.45, cy - s * 0.2, s * 0.38, c.light);
  circle(ctx, cx - s * 0.1, cy - s * 0.65, s * 0.25, c.color);
  circle(ctx, cx - s * 0.45, cy + s * 0.15, s * 0.14, '#ffffff', 'rgba(0,0,0,0)');
}

function whirl(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  for (const [color, width] of [['#0a1420', 16], [c.color, 9]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.2; a += 0.2) {
      const r = (a / (Math.PI * 4.2)) * s;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

function pearl(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.2, s * 0.95, 0, Math.PI);
  ctx.quadraticCurveTo(cx, cy + s * 0.2, cx + s * 0.95, cy + s * 0.2);
  fillStroke(ctx, c.color);
  circle(ctx, cx, cy - s * 0.15, s * 0.5, '#ffffff');
  circle(ctx, cx - s * 0.15, cy - s * 0.3, s * 0.14, c.light, 'rgba(0,0,0,0)');
}

function sprout(ctx, cx, cy, s, c) {
  ctx.strokeStyle = '#0a1420';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.lineTo(cx, cy - s * 0.1);
  ctx.stroke();
  ctx.strokeStyle = c.color;
  ctx.lineWidth = 6;
  ctx.stroke();
  leaf(ctx, cx - s * 0.5, cy - s * 0.2, s * 0.55, c);
  ctx.save();
  ctx.translate(cx + s * 0.5, cy - s * 0.2);
  ctx.scale(-1, 1);
  leaf(ctx, 0, 0, s * 0.55, c);
  ctx.restore();
}

function thorn(ctx, cx, cy, s, c) {
  for (const dx of [-0.55, 0, 0.55]) {
    polygon(ctx, [[cx + dx * s - s * 0.28, cy + s * 0.9], [cx + dx * s, cy - s * (dx === 0 ? 1 : 0.6)], [cx + dx * s + s * 0.28, cy + s * 0.9]], dx === 0 ? c.light : c.color);
  }
}

function bloom(ctx, cx, cy, s, c) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    circle(ctx, cx + Math.cos(a) * s * 0.55, cy + Math.sin(a) * s * 0.55, s * 0.4, c.color);
  }
  circle(ctx, cx, cy, s * 0.38, '#fff2a0');
}

function vine(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  for (const [color, width] of [['#0a1420', 16], [c.color, 9]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.8, cy + s * 0.8);
    ctx.bezierCurveTo(cx + s * 0.2, cy + s * 0.9, cx - s * 0.9, cy - s * 0.2, cx + s * 0.8, cy - s * 0.8);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  leaf(ctx, cx + s * 0.55, cy - s * 0.2, s * 0.45, c);
  circle(ctx, cx - s * 0.5, cy + s * 0.35, s * 0.2, '#ff4b6e');
}

function kelp(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  for (const dx of [-0.5, 0, 0.5]) {
    for (const [color, width] of [['#0a1420', 15], [dx === 0 ? c.light : c.color, 8]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy + s * 0.9);
      ctx.bezierCurveTo(cx + dx * s + s * 0.5, cy + s * 0.3, cx + dx * s - s * 0.5, cy - s * 0.3, cx + dx * s, cy - s * 0.9);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
}

function tree(ctx, cx, cy, s, c) {
  polygon(ctx, [[cx - s * 0.18, cy + s * 0.9], [cx - s * 0.12, cy + s * 0.1], [cx + s * 0.12, cy + s * 0.1], [cx + s * 0.18, cy + s * 0.9]], '#8a5a2b');
  circle(ctx, cx, cy - s * 0.35, s * 0.62, c.color);
  circle(ctx, cx - s * 0.5, cy + s * 0.05, s * 0.4, c.color);
  circle(ctx, cx + s * 0.5, cy + s * 0.05, s * 0.4, c.color);
  circle(ctx, cx - s * 0.15, cy - s * 0.5, s * 0.2, c.light, 'rgba(0,0,0,0)');
}

function twinStar(ctx, cx, cy, s, c) {
  polygon(ctx, starPoints(cx - s * 0.45, cy + s * 0.15, s * 0.6, s * 0.28, 5), c.color);
  polygon(ctx, starPoints(cx + s * 0.45, cy - s * 0.2, s * 0.65, s * 0.3, 5), c.light);
}

function moon(ctx, cx, cy, s, c) {
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.9, Math.PI * 0.35, Math.PI * 1.65, false);
  ctx.arc(cx + s * 0.4, cy, s * 0.7, Math.PI * 1.55, Math.PI * 0.45, true);
  ctx.closePath();
  fillStroke(ctx, c.color);
  polygon(ctx, starPoints(cx + s * 0.55, cy - s * 0.4, s * 0.3, s * 0.13, 4), c.light);
}

function comet(ctx, cx, cy, s, c) {
  polygon(ctx, [[cx + s * 0.1, cy - s * 0.1], [cx - s * 1.0, cy - s * 0.85], [cx - s * 0.6, cy - s * 0.05], [cx - s * 0.9, cy + s * 0.55]], c.light);
  circle(ctx, cx + s * 0.35, cy + s * 0.3, s * 0.6, c.color);
  circle(ctx, cx + s * 0.2, cy + s * 0.15, s * 0.2, '#ffffff', 'rgba(0,0,0,0)');
}

function nova(ctx, cx, cy, s, c) {
  polygon(ctx, starPoints(cx, cy, s, s * 0.5, 8, 0), c.color);
  polygon(ctx, starPoints(cx, cy, s * 0.55, s * 0.28, 8, 0.2), c.light);
}

function spark(ctx, cx, cy, s, c) {
  polygon(ctx, [[cx + s * 0.2, cy - s], [cx - s * 0.55, cy + s * 0.15], [cx - s * 0.05, cy + s * 0.15], [cx - s * 0.3, cy + s], [cx + s * 0.65, cy - s * 0.2], [cx + s * 0.1, cy - s * 0.2]], c.light);
}

function brazier(ctx, cx, cy, s, c) {
  polygon(ctx, [[cx - s * 0.8, cy + s * 0.1], [cx + s * 0.8, cy + s * 0.1], [cx + s * 0.45, cy + s * 0.7], [cx - s * 0.45, cy + s * 0.7]], '#59607a');
  polygon(ctx, [[cx - s * 0.2, cy + s * 0.7], [cx + s * 0.2, cy + s * 0.7], [cx + s * 0.35, cy + s * 0.95], [cx - s * 0.35, cy + s * 0.95]], '#3d435a');
  flame(ctx, cx, cy - s * 0.35, s * 0.7, c);
}

function whip(ctx, cx, cy, s, c) {
  ctx.lineCap = 'round';
  for (const [color, width] of [['#0a1420', 15], [c.color, 8]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.9, cy + s * 0.8);
    ctx.bezierCurveTo(cx - s * 0.2, cy + s * 0.9, cx - s * 0.9, cy - s * 0.6, cx + s * 0.2, cy - s * 0.5);
    ctx.bezierCurveTo(cx + s * 0.8, cy - s * 0.45, cx + s * 0.9, cy - s * 0.1, cx + s * 0.6, cy + s * 0.1);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  flame(ctx, cx + s * 0.55, cy + s * 0.3, s * 0.45, c);
}

function volcano(ctx, cx, cy, s, c) {
  polygon(ctx, [[cx - s * 1.0, cy + s * 0.9], [cx - s * 0.3, cy - s * 0.1], [cx + s * 0.3, cy - s * 0.1], [cx + s * 1.0, cy + s * 0.9]], '#5a3a48');
  flame(ctx, cx, cy - s * 0.45, s * 0.7, c);
  polygon(ctx, [[cx - s * 0.1, cy - s * 0.05], [cx + s * 0.1, cy - s * 0.05], [cx + s * 0.25, cy + s * 0.8], [cx - s * 0.25, cy + s * 0.8]], c.light, 'rgba(0,0,0,0)');
}

const ICONS = {
  spark, flame, brazier, whip, volcano, shell, wave, bubbles, whirl, coral, pearl, anchor,
  sprout, leaf, thorn, bloom, vine, kelp, tree, lantern, twinstar: twinStar, moon, comet, nova,
};

export function drawCardIcon(ctx, iconName, cx, cy, s, suit) {
  const painter = ICONS[iconName] || ICONS[suit];
  ctx.save();
  painter(ctx, cx, cy, s, SUITS[suit]);
  ctx.restore();
}

// The small suit emblem used on card corners and the combo popup.
export function drawSuitEmblem(ctx, suit, cx, cy, s) {
  const painter = { ember: flame, wave, leaf, star }[suit];
  ctx.save();
  painter(ctx, cx, cy, s, SUITS[suit]);
  ctx.restore();
}
