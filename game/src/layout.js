// Where things sit on the 1280x720 table. Renderers and input both read these rectangles.

export const CARD_W = 150;
export const CARD_H = 205;
export const HAND_LEFT = 240;
export const HAND_WIDTH = 800;
export const HAND_TOP = 500;
export const HOVER_LIFT = 28;

export const END_BUTTON = { x: 1052, y: 630, w: 218, h: 76 };
export const LOG_PANEL = { x: 250, y: 356, w: 780, h: 56 };
export const TURN_CHIP = { x: 440, y: 424, w: 400, h: 60 };
export const PLAYED_SCALE = 0.8;

// Rectangle of hand card `index` of `count`. The hovered card lifts up.
export function handRect(index, count, hoverIndex = -1) {
  const step = count <= 5 ? CARD_W + 12 : (HAND_WIDTH - CARD_W) / (count - 1);
  const total = CARD_W + (count - 1) * step;
  const x = HAND_LEFT + (HAND_WIDTH - total) / 2 + index * step;
  const lift = index === hoverIndex ? HOVER_LIFT : 0;
  return { x, y: HAND_TOP - lift, w: CARD_W, h: CARD_H };
}

// Rectangle of the i-th card in the centre played zone.
export function playedRect(index, count) {
  const w = CARD_W * PLAYED_SCALE;
  const h = CARD_H * PLAYED_SCALE;
  const gap = 16;
  const total = count * w + (count - 1) * gap;
  return { x: 640 - total / 2 + index * (w + gap), y: 176, w, h };
}

// The three reward cards on the choice screen (drawn 1.2x).
export function rewardRect(index) {
  const w = CARD_W * 1.25;
  const h = CARD_H * 1.25;
  return { x: 640 - w * 1.5 - 30 + index * (w + 30), y: 232, w, h };
}

export const PLAYER_PORTRAIT = { x: 56, y: 405, r: 46 };
export const ENEMY_PORTRAIT = { x: 76, y: 76, r: 58 };
