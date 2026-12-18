// Overlay screens drawn above the live table: title banner, reward choice, pause,
// victory and defeat. Also holds the button rectangles shared with input hit-testing.

import { FONT, RULES } from './config.js';
import { CAPTAINS } from './captains.js';
import { cardDef } from './cards.js';
import { captainOf } from './duel.js';
import { formatNumber, drawText, drawPanel, drawGlow, roundRectPath } from './draw-utils.js';
import { drawCard } from './render-cards.js';
import { rewardRect } from './layout.js';

export const BTN = {
  titleStart: { x: 480, y: 338, w: 320, h: 46 },
  pauseResume: { x: 470, y: 374, w: 340, h: 42 },
  pauseRestart: { x: 470, y: 428, w: 340, h: 42 },
  winPlay: { x: 470, y: 408, w: 340, h: 46 },
  loseRetry: { x: 392, y: 408, w: 238, h: 46 },
  loseRestart: { x: 650, y: 408, w: 238, h: 46 },
};

function drawButton(ctx, rect, label, opts = {}) {
  const hover = opts.hover === true;
  const colors = opts.colors || ['#ffe36a', '#ffb02e', '#e88a1a'];
  ctx.save();
  if (opts.glow !== false) drawGlow(ctx, rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w * 0.62, colors[1], hover ? 0.42 : 0.2);
  roundRectPath(ctx, rect.x + 3, rect.y + 5, rect.w, rect.h, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, colors[0]);
  g.addColorStop(0.55, colors[1]);
  g.addColorStop(1, colors[2]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = hover ? '#ffffff' : '#fff3c4';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#06101c';
  roundRectPath(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 15);
  ctx.stroke();
  drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, opts.size || 24, '#1a1305', {
    align: 'center', weight: '900',
  });
  ctx.restore();
}

function keyCircle(ctx, x, y, text, color = '#ffd23a') {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4, 12, 24, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  drawText(ctx, text, x, y + 1, 14, color, { align: 'center', weight: '900' });
}

// ---------------------------------------------------------------- title

export function drawTitle(ctx, state, ui, time = 0) {
  // keep the live table visible: light scrim, then a banner across the middle
  ctx.fillStyle = 'rgba(2, 8, 18, 0.34)';
  ctx.fillRect(0, 0, 1280, 720);

  const bx = 288;
  const by = 148;
  const bw = 704;
  const bh = 262;
  ctx.save();
  roundRectPath(ctx, bx, by, bw, bh, 22);
  const bg = ctx.createLinearGradient(0, by, 0, by + bh);
  bg.addColorStop(0, 'rgba(7, 24, 46, 0.93)');
  bg.addColorStop(0.55, 'rgba(5, 16, 34, 0.9)');
  bg.addColorStop(1, 'rgba(8, 28, 44, 0.93)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffd23a';
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#06101c';
  roundRectPath(ctx, bx - 2, by - 2, bw + 4, bh + 4, 24);
  ctx.stroke();
  ctx.restore();

  // flickering lantern glows behind the title
  const flick = 0.8 + 0.2 * Math.sin(time * 3.2);
  drawGlow(ctx, 330, 190, 120, '#ffb347', 0.22 * flick);
  drawGlow(ctx, 950, 190, 120, '#3fc8ff', 0.18 * flick);

  // giant name
  const titleGrad = ctx.createLinearGradient(0, 166, 0, 216);
  titleGrad.addColorStop(0, '#fff7bc');
  titleGrad.addColorStop(0.5, '#ffd23a');
  titleGrad.addColorStop(1, '#ff9a2e');
  ctx.save();
  ctx.font = `900 58px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText('LANTERN REEF DUEL', 643, 198);
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#04101c';
  ctx.strokeText('LANTERN REEF DUEL', 640, 195);
  ctx.fillStyle = titleGrad;
  ctx.fillText('LANTERN REEF DUEL', 640, 195);
  ctx.restore();

  drawText(ctx, 'A CARD DUEL AGAINST THREE CAPTAINS', 640, 232, 13, '#8fd6ee', { align: 'center', weight: '900' });

  // how to play, two short lines
  drawText(ctx, 'Play cards with energy. Match suits for combos. Shield blocks damage.', 640, 258, 13, '#ffffff', { align: 'center', weight: '800' });
  drawText(ctx, 'Win all three duels: life carries over and each win adds a new card.', 640, 277, 13, '#cfe9f5', { align: 'center', weight: '800' });

  // ladder chips
  const chipW = 204;
  const chipH = 28;
  const gap = 10;
  const startX = 640 - (chipW * 3 + gap * 2) / 2;
  const capColors = ['#3fc8ff', '#ff7a4a', '#ffd23a'];
  CAPTAINS.forEach((cap, i) => {
    const x = startX + i * (chipW + gap);
    const y = 294;
    roundRectPath(ctx, x, y, chipW, chipH, 14);
    ctx.fillStyle = 'rgba(6, 20, 38, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = capColors[i];
    ctx.stroke();
    drawText(ctx, `${i + 1}  ${cap.short}`, x + 14, y + chipH / 2 + 1, 13, capColors[i], { weight: '900' });
    drawText(ctx, `${cap.life} LIFE`, x + chipW - 14, y + chipH / 2 + 1, 12, '#ffffff', { align: 'right', weight: '900' });
  });

  // START button
  drawButton(ctx, BTN.titleStart, 'START', {
    hover: ui.hoverButton === 'titleStart',
    size: 25,
    colors: ['#fff3a6', '#ffc447', '#ff9422'],
  });
  drawText(ctx, 'Click START or press ENTER', 640, 398, 11, '#b7d4e4', { align: 'center', weight: '800' });
}

// ---------------------------------------------------------------- reward

export function drawReward(ctx, state, ui, time = 0) {
  ctx.fillStyle = 'rgba(2, 8, 18, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);

  drawGlow(ctx, 640, 120, 260, '#ffd23a', 0.22);
  drawText(ctx, 'DUEL WON!', 640, 92, 48, '#ffd23a', { align: 'center', weight: '900', stroke: 8, strokeColor: '#04101c' });
  drawText(ctx, 'Choose one card to add to your deck', 640, 140, 18, '#ffffff', { align: 'center', weight: '800' });

  const choices = state.rewardChoices || [];
  choices.forEach((id, i) => {
    const card = cardDef(id);
    const rect = rewardRect(i);
    const hover = ui.hoverReward === i || ui.hoverAdd === i;
    // pedestal shadow
    roundRectPath(ctx, rect.x + 6, rect.y + rect.h - 2, rect.w - 12, 20, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    drawCard(ctx, card, rect, { hover, glow: hover ? '#ffd23a' : null });
    keyCircle(ctx, rect.x + 16, rect.y + rect.h - 14, String(i + 1));
    // suit label under the card
    const suitLabel = card.suit.toUpperCase();
    const suitColor = { ember: '#ff8a5a', wave: '#6fd8ff', leaf: '#7dff9a', star: '#ffe36a' }[card.suit];
    drawText(ctx, suitLabel, rect.x + rect.w / 2, rect.y + rect.h + 26, 12, suitColor, { align: 'center', weight: '900' });
  });

  const nextCap = CAPTAINS[state.captainIndex + 1];
  const carried = state.player ? Math.min(RULES.playerLife, state.player.life + RULES.healAfterDuel) : RULES.playerLife;
  const nextLine = nextCap
    ? `Heal +${RULES.healAfterDuel} after the duel  ·  Next: ${nextCap.name} (${nextCap.life} LIFE)  ·  Your life ${carried}/${RULES.playerLife}`
    : '';
  drawPanel(ctx, 320, 548, 640, 74, { radius: 14, fill: 'rgba(5, 18, 34, 0.9)', edge: 'rgba(255, 210, 58, 0.75)', edgeWidth: 2 });
  drawText(ctx, nextLine, 640, 574, 13, '#d7edf8', { align: 'center', weight: '800' });
  drawText(ctx, 'Click a card or press 1 / 2 / 3', 640, 600, 12, '#ffd23a', { align: 'center', weight: '900' });
  void time;
}

// ---------------------------------------------------------------- pause

const PAUSE_LINES = [
  ['1-7 / click', 'Play a card from your hand'],
  ['Space / Enter', 'End your turn'],
  ['R', 'Restart the ladder'],
  ['P / Esc', 'Pause or resume'],
  ['M', 'Mute / unmute sound'],
];

export function drawPause(ctx, state, ui, time = 0) {
  ctx.fillStyle = 'rgba(2, 8, 18, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, 410, 118, 460, 452, { radius: 20, fill: 'rgba(5, 18, 34, 0.95)', edge: '#ffd23a', edgeWidth: 4 });
  drawGlow(ctx, 640, 170, 180, '#3fc8ff', 0.16);
  drawText(ctx, 'PAUSED', 640, 170, 52, '#ffd23a', { align: 'center', weight: '900', stroke: 8, strokeColor: '#04101c' });
  drawText(ctx, `${state.enemy ? captainOf(state).name : ''}  ·  TURN ${state.turn}`, 640, 208, 13, '#9cc6dc', { align: 'center', weight: '800' });
  PAUSE_LINES.forEach(([key, text], i) => {
    const y = 242 + i * 26;
    ctx.font = `900 12px ${FONT}`;
    drawText(ctx, key, 446, y, 12, '#ffd23a', { weight: '900' });
    drawText(ctx, text, 594, y, 12, '#ffffff', { weight: '800' });
  });
  drawButton(ctx, BTN.pauseResume, 'RESUME', { hover: ui.hoverButton === 'pauseResume', size: 21 });
  drawButton(ctx, BTN.pauseRestart, 'RESTART LADDER', {
    hover: ui.hoverButton === 'pauseRestart', size: 19,
    colors: ['#8fd8ff', '#3fa8e8', '#1f6fb8'], glow: false,
  });
  drawText(ctx, ui.muted ? 'Sound is muted (M)' : 'Sound is on (M)', 640, 502, 12, ui.muted ? '#ff8f8f' : '#9cc6dc', { align: 'center', weight: '800' });
  drawText(ctx, 'Press P or Esc to resume', 640, 536, 11, '#7fa6bd', { align: 'center', weight: '800' });
  void time;
}

// ---------------------------------------------------------------- end screens

const GRADE_COLORS = { S: '#ffd23a', A: '#3fc8ff', B: '#59f08a', C: '#cfdbe6', D: '#ff6a5a' };

function drawEndScreen(ctx, state, ui, won) {
  // light scrim so the table, hands and life totals stay readable around the panel
  ctx.fillStyle = 'rgba(2, 8, 18, 0.42)';
  ctx.fillRect(0, 0, 1280, 720);

  const px = 330;
  const py = 140;
  const pw = 620;
  const ph = 350;
  const edge = won ? '#ffd23a' : '#ff6a5a';
  drawGlow(ctx, 640, 290, 420, won ? '#ffd23a' : '#ff4b4b', 0.18);
  drawPanel(ctx, px, py, pw, ph, { radius: 22, fill: 'rgba(4, 14, 30, 0.95)', edge, edgeWidth: 4 });

  // title
  const title = won ? 'VICTORY' : 'DEFEAT';
  ctx.save();
  ctx.font = `900 56px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText(title, 643, 188);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#04101c';
  ctx.strokeText(title, 640, 184);
  const tg = ctx.createLinearGradient(0, 156, 0, 208);
  if (won) {
    tg.addColorStop(0, '#fff8c4');
    tg.addColorStop(0.5, '#ffd23a');
    tg.addColorStop(1, '#ff962e');
  } else {
    tg.addColorStop(0, '#ffd0c4');
    tg.addColorStop(0.5, '#ff6a5a');
    tg.addColorStop(1, '#b02020');
  }
  ctx.fillStyle = tg;
  ctx.fillText(title, 640, 184);
  ctx.restore();

  const sub = won
    ? 'The Lantern Reef is yours. All three captains bow.'
    : `${state.enemy ? captainOf(state).name : 'The reef'} holds the lantern tonight.`;
  drawText(ctx, sub, 640, 220, 13.5, '#cfe9f5', { align: 'center', weight: '800' });

  // grade badge
  const gradeColor = GRADE_COLORS[state.grade] || '#cfdbe6';
  drawGlow(ctx, 452, 290, 80, gradeColor, 0.35);
  ctx.beginPath();
  ctx.arc(452, 290, 48, 0, Math.PI * 2);
  const gg = ctx.createRadialGradient(440, 276, 6, 452, 290, 52);
  gg.addColorStop(0, '#17334e');
  gg.addColorStop(1, '#061221');
  ctx.fillStyle = gg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = gradeColor;
  ctx.stroke();
  drawText(ctx, 'GRADE', 452, 256, 10, '#9cc6dc', { align: 'center', weight: '900' });
  drawText(ctx, state.grade || 'C', 452, 298, 62, gradeColor, { align: 'center', weight: '900', stroke: 7, strokeColor: '#04101c' });

  // score
  drawText(ctx, 'FINAL SCORE', 532, 258, 11, '#9cc6dc', { weight: '900' });
  drawText(ctx, formatNumber(state.finalScore || 0), 532, 296, 46, '#ffffff', { weight: '900', stroke: 6, strokeColor: '#04101c' });
  const bestLine = state.newBest ? 'NEW BEST!' : `BEST ${formatNumber(ui.best || 0)}`;
  drawText(ctx, bestLine, 532, 330, 12, state.newBest ? '#ffd23a' : '#7fa6bd', { weight: '900' });

  // stats row
  const stats = [
    ['DAMAGE', state.stats.damageDealt],
    ['CARDS PLAYED', state.stats.cardsPlayed],
    ['COMBOS', state.stats.combos],
    ['TURNS', state.totalTurns],
  ];
  stats.forEach(([label, value], i) => {
    const cx = 415 + i * 150;
    drawText(ctx, label, cx, 356, 9.5, '#8fb6cc', { align: 'center', weight: '900' });
    drawText(ctx, String(value), cx, 380, 22, '#ffffff', { align: 'center', weight: '900', stroke: 4, strokeColor: '#04101c' });
  });

  // buttons
  if (won) {
    drawButton(ctx, BTN.winPlay, 'PLAY AGAIN', {
      hover: ui.hoverButton === 'winPlay', size: 23,
      colors: ['#fff3a6', '#ffc447', '#ff9422'],
    });
    drawText(ctx, 'Press ENTER or R', 640, 472, 11, '#9cc6dc', { align: 'center', weight: '800' });
  } else {
    drawButton(ctx, BTN.loseRetry, 'RETRY', {
      hover: ui.hoverButton === 'loseRetry', size: 23,
      colors: ['#fff3a6', '#ffc447', '#ff9422'],
    });
    drawButton(ctx, BTN.loseRestart, 'RESTART', {
      hover: ui.hoverButton === 'loseRestart', size: 22,
      colors: ['#9fe0ff', '#3fa8e8', '#1f6fb8'], glow: false,
    });
    drawText(ctx, 'ENTER — retry this captain  ·  R — restart ladder', 640, 472, 11, '#9cc6dc', { align: 'center', weight: '800' });
  }
}

export function drawVictory(ctx, state, ui) {
  drawEndScreen(ctx, state, ui, true);
}

export function drawDefeat(ctx, state, ui) {
  drawEndScreen(ctx, state, ui, false);
}
