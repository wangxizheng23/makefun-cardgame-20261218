// Browser input: pointer events mapped into 1280x720 canvas coordinates, and
// keyboard shortcuts mapped to logical actions (digits 1-7, end, restart, pause, mute).

import { WIDTH, HEIGHT } from './config.js';

export function toCanvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) / rect.width) * WIDTH,
    y: ((clientY - rect.top) / rect.height) * HEIGHT,
  };
}

const KEY_ACTIONS = {
  '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7',
  ' ': 'end', Enter: 'end',
  r: 'restart', R: 'restart',
  p: 'pause', P: 'pause', Escape: 'pause',
  m: 'mute', M: 'mute',
};

export function attachInput(canvas, handlers) {
  const onMove = (event) => {
    const p = toCanvasPoint(canvas, event.clientX, event.clientY);
    if (handlers.onMove) handlers.onMove(p.x, p.y);
  };
  const onDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    const p = toCanvasPoint(canvas, event.clientX, event.clientY);
    if (handlers.onDown) handlers.onDown(p.x, p.y);
  };
  const onLeave = () => {
    if (handlers.onLeave) handlers.onLeave();
  };
  const onContext = (event) => event.preventDefault();
  const onKey = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    let action = KEY_ACTIONS[event.key];
    if (!action && event.code && event.code.startsWith('Digit')) {
      const digit = event.code.slice(5);
      if (digit >= '1' && digit <= '7') action = digit;
    }
    if (!action || event.repeat) return;
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'Escape') event.preventDefault();
    if (handlers.onKey) handlers.onKey(action, event);
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('contextmenu', onContext);
  window.addEventListener('keydown', onKey);

  return function detach() {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('contextmenu', onContext);
    window.removeEventListener('keydown', onKey);
  };
}
