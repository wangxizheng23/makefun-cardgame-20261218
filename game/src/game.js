// Game controller: owns the live state, UI scene flags, enemy-turn pacing, floating
// numbers, hit-testing/actions and the compose-and-render order.

import { STORAGE_KEY_BEST, SUITS } from './config.js';
import {
  createGame, startLadder, playerPlay, canPlay, endPlayerTurn, enemyPlayNext,
  finishEnemyTurn, chooseReward, retryDuel, snapshotDuelStart,
} from './duel.js';
import { pointInRect } from './draw-utils.js';
import { END_BUTTON, handRect, rewardRect } from './layout.js';
import {
  drawBackdrop, drawArena, drawOpponent, drawCenter, drawPlayer, drawHand,
  drawEndTurn, drawControlHints, drawFloaters,
} from './render-table.js';
import { BTN, drawTitle, drawReward, drawPause, drawVictory, drawDefeat } from './hud.js';

function loadBest() {
  try {
    const v = Number(localStorage.getItem(STORAGE_KEY_BEST) || 0);
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(STORAGE_KEY_BEST, String(value));
  } catch {
    // storage unavailable: best is kept in memory for this session
  }
}

function freshState(seed) {
  const state = createGame(seed);
  startLadder(state);
  snapshotDuelStart(state);
  return state;
}

export function createApp(seed, sfx, shot = null) {
  const app = { seed, sfx, shot: shot ? shot.scene : null, state: null, ui: null, fxSeq: 0 };
  if (shot) {
    app.state = shot.state;
    app.ui = {
      scene: shot.ui.scene,
      paused: false,
      hoverCard: -1,
      hoverButton: null,
      hoverReward: -1,
      hoverAdd: -1,
      time: 0.4,
      enemyTimer: 0,
      floaters: [],
      best: shot.ui.best || 0,
      muted: sfx ? sfx.muted : false,
    };
    return app;
  }
  app.state = freshState(seed);
  app.ui = {
    scene: 'title',
    paused: false,
    hoverCard: -1,
    hoverButton: null,
    hoverReward: -1,
    hoverAdd: -1,
    time: 0,
    enemyTimer: 0,
    floaters: [],
    best: loadBest(),
    muted: sfx ? sfx.muted : false,
  };
  return app;
}

// ---------------------------------------------------------------- effects

function addFloater(app, text, x, y, color, size = 24) {
  const jitter = (app.fxSeq++ % 3) * 14 - 14;
  app.ui.floaters.push({ text, x: x + jitter, y, color, size, life: 1.15, maxLife: 1.15 });
  if (app.ui.floaters.length > 10) app.ui.floaters.shift();
}

function applyActionFx(app, who, card, result) {
  const { sfx } = app;
  const own = who === 'player' ? { x: 132, y: 398 } : { x: 512, y: 116 };
  const foe = who === 'player' ? { x: 512, y: 116 } : { x: 132, y: 398 };
  sfx.card(card.suit, who === 'enemy');
  if (result.dmg + result.absorbed > 0) {
    if (result.absorbed > 0 && result.dmg === 0) sfx.block();
    else sfx.damage(result.dmg + result.absorbed);
    const text = result.absorbed > 0
      ? (result.dmg > 0 ? `-${result.dmg} (${result.absorbed} blocked)` : `BLOCKED ${result.absorbed}`)
      : `-${result.dmg}`;
    addFloater(app, text, foe.x, foe.y, '#ff6a6a', 26);
  }
  if (result.shield) {
    sfx.shield();
    addFloater(app, `+${result.shield} SHIELD`, own.x, own.y - 18, '#6fd8ff', 22);
  }
  if (result.heal) {
    sfx.heal();
    addFloater(app, `+${result.heal} HP`, own.x, own.y - 34, '#59f08a', 22);
  }
  if (result.stolen) {
    sfx.heal();
    addFloater(app, `+${result.stolen} HP`, own.x, own.y - (result.heal ? 52 : 34), '#59f08a', 22);
  }
  if (result.burn || result.poison) {
    sfx.curse();
    if (result.burn) addFloater(app, `BURN +${result.burn}`, foe.x, foe.y - 24, '#ff9a3a', 20);
    if (result.poison) addFloater(app, `POISON +${result.poison}`, foe.x, foe.y - 44, '#9bff4f', 20);
  }
  if (result.energy) {
    sfx.energy();
    addFloater(app, `+${result.energy} ENERGY`, own.x, own.y - 52, '#ffd23a', 20);
  }
  if (result.combo) {
    sfx.combo();
    addFloater(app, `COMBO x${result.combo.count}`, 640, 344, SUITS[result.combo.suit].light, 26);
  }
}

function syncOutcome(app, prevPhase) {
  const { state, ui, sfx } = app;
  if (state.phase === prevPhase) return;
  if (state.phase === 'reward') {
    ui.scene = 'reward';
    ui.hoverReward = -1;
    ui.hoverAdd = -1;
    ui.hoverButton = null;
    ui.floaters = [];
    sfx.reward();
  } else if (state.phase === 'victory') {
    ui.scene = 'victory';
    ui.hoverButton = null;
    ui.hoverCard = -1;
    ui.floaters = [];
    if (state.finalScore > ui.best) {
      ui.best = state.finalScore;
      state.newBest = true;
      saveBest(ui.best);
    } else {
      state.newBest = false;
    }
    sfx.win();
  } else if (state.phase === 'defeat') {
    ui.scene = 'defeat';
    ui.hoverButton = null;
    ui.hoverCard = -1;
    ui.floaters = [];
    sfx.lose();
  } else if (state.phase === 'player') {
    ui.scene = 'playing';
    ui.enemyTimer = 0;
    sfx.endTurn();
  } else if (state.phase === 'enemy') {
    ui.scene = 'playing';
  }
}

// ---------------------------------------------------------------- actions

export function startGame(app) {
  if (app.ui.scene !== 'title') return;
  app.ui.scene = 'playing';
  app.ui.hoverButton = null;
  app.ui.hoverCard = -1;
  app.sfx.click();
}

export function restartLadder(app) {
  app.state = freshState(app.seed);
  app.ui.scene = 'playing';
  app.ui.paused = false;
  app.ui.hoverCard = -1;
  app.ui.hoverButton = null;
  app.ui.hoverReward = -1;
  app.ui.hoverAdd = -1;
  app.ui.enemyTimer = 0;
  app.ui.floaters = [];
  app.sfx.click();
}

function retryDuelAction(app) {
  retryDuel(app.state);
  app.ui.scene = 'playing';
  app.ui.paused = false;
  app.ui.hoverCard = -1;
  app.ui.hoverButton = null;
  app.ui.enemyTimer = 0;
  app.ui.floaters = [];
  app.sfx.click();
}

function tryPlay(app, index) {
  const { state, ui, sfx } = app;
  if (ui.scene !== 'playing' || ui.paused || state.phase !== 'player') return;
  const card = state.player.hand[index];
  if (!card) return;
  if (!canPlay(state, index)) {
    sfx.error();
    addFloater(app, 'NOT ENOUGH ENERGY', 640, 430, '#ff8a8a', 20);
    return;
  }
  const prev = state.phase;
  const played = playerPlay(state, index);
  if (!played) {
    sfx.error();
    return;
  }
  applyActionFx(app, 'player', played.card, played.result);
  ui.hoverCard = -1;
  syncOutcome(app, prev);
}

function tryEndTurn(app) {
  const { state, ui, sfx } = app;
  if (ui.scene !== 'playing' || ui.paused || state.phase !== 'player') return;
  const prev = state.phase;
  endPlayerTurn(state);
  ui.hoverCard = -1;
  if (state.phase === 'enemy') {
    ui.enemyTimer = 0.65;
    sfx.endTurn();
  }
  syncOutcome(app, prev);
}

function pickReward(app, index) {
  const { state, ui, sfx } = app;
  if (ui.scene !== 'reward' || state.phase !== 'reward') return;
  if (!chooseReward(state, index)) {
    sfx.error();
    return;
  }
  sfx.pick();
  ui.scene = 'playing';
  ui.hoverReward = -1;
  ui.hoverAdd = -1;
  ui.hoverCard = -1;
  ui.hoverButton = null;
  ui.enemyTimer = 0;
  ui.floaters = [];
  ui.paused = false;
}

function togglePause(app) {
  if (app.ui.scene !== 'playing') return;
  app.ui.paused = !app.ui.paused;
  app.ui.hoverCard = -1;
  app.ui.hoverButton = null;
  app.sfx.pause();
}

// ---------------------------------------------------------------- per-frame update

export function update(app, dt) {
  if (app.shot) return;
  const { state, ui } = app;
  ui.time += dt;
  if (!ui.paused) {
    for (let i = ui.floaters.length - 1; i >= 0; i--) {
      ui.floaters[i].life -= dt;
      if (ui.floaters[i].life <= 0) ui.floaters.splice(i, 1);
    }
  }
  if (ui.scene !== 'playing' || ui.paused) return;
  if (state.phase !== 'enemy') return;
  ui.enemyTimer -= dt;
  if (ui.enemyTimer > 0) return;

  const action = enemyPlayNext(state);
  if (action) {
    applyActionFx(app, 'enemy', action.card, action.result);
    if (state.phase === 'enemy') {
      ui.enemyTimer = 0.8;
    } else {
      syncOutcome(app, 'enemy');
    }
  } else {
    finishEnemyTurn(state);
    syncOutcome(app, 'enemy');
  }
}

// ---------------------------------------------------------------- input routing

function findHandIndex(app, x, y) {
  const hand = app.state.player ? app.state.player.hand : [];
  const count = hand.length;
  if (app.ui.hoverCard >= 0 && app.ui.hoverCard < count) {
    if (pointInRect(x, y, handRect(app.ui.hoverCard, count, app.ui.hoverCard))) return app.ui.hoverCard;
  }
  for (let i = count - 1; i >= 0; i--) {
    if (pointInRect(x, y, handRect(i, count, -1))) return i;
  }
  return -1;
}

export function handleMove(app, x, y) {
  const { state, ui } = app;
  if (ui.scene === 'title') {
    ui.hoverButton = pointInRect(x, y, BTN.titleStart) ? 'titleStart' : null;
    return;
  }
  if (ui.scene === 'playing') {
    if (ui.paused) {
      ui.hoverButton = pointInRect(x, y, BTN.pauseResume) ? 'pauseResume'
        : pointInRect(x, y, BTN.pauseRestart) ? 'pauseRestart' : null;
      ui.hoverCard = -1;
      return;
    }
    ui.hoverButton = pointInRect(x, y, END_BUTTON) ? 'end' : null;
    if (state.phase === 'player') {
      const idx = findHandIndex(app, x, y);
      if (idx !== ui.hoverCard) {
        if (idx >= 0 && canPlay(state, idx)) app.sfx.hover();
        ui.hoverCard = idx;
      }
    } else {
      ui.hoverCard = -1;
    }
    return;
  }
  if (ui.scene === 'reward') {
    let hover = -1;
    for (let i = 0; i < 3; i++) {
      if (pointInRect(x, y, rewardRect(i))) hover = i;
    }
    ui.hoverReward = hover;
    return;
  }
  if (ui.scene === 'victory') {
    ui.hoverButton = pointInRect(x, y, BTN.winPlay) ? 'winPlay' : null;
    return;
  }
  if (ui.scene === 'defeat') {
    ui.hoverButton = pointInRect(x, y, BTN.loseRetry) ? 'loseRetry'
      : pointInRect(x, y, BTN.loseRestart) ? 'loseRestart' : null;
    return;
  }
  ui.hoverButton = null;
}

export function handleLeave(app) {
  app.ui.hoverCard = -1;
  app.ui.hoverButton = null;
  app.ui.hoverReward = -1;
}

export function handleDown(app, x, y) {
  const { state, ui } = app;
  handleMove(app, x, y);
  if (ui.scene === 'title') {
    if (pointInRect(x, y, BTN.titleStart)) startGame(app);
    return;
  }
  if (ui.scene === 'playing') {
    if (ui.paused) {
      if (pointInRect(x, y, BTN.pauseResume)) togglePause(app);
      else if (pointInRect(x, y, BTN.pauseRestart)) restartLadder(app);
      return;
    }
    if (pointInRect(x, y, END_BUTTON)) {
      tryEndTurn(app);
      return;
    }
    if (state.phase === 'player') {
      const idx = findHandIndex(app, x, y);
      if (idx >= 0) tryPlay(app, idx);
    }
    return;
  }
  if (ui.scene === 'reward') {
    for (let i = 0; i < 3; i++) {
      if (pointInRect(x, y, rewardRect(i))) {
        pickReward(app, i);
        return;
      }
    }
    return;
  }
  if (ui.scene === 'victory') {
    if (pointInRect(x, y, BTN.winPlay)) restartLadder(app);
    return;
  }
  if (ui.scene === 'defeat') {
    if (pointInRect(x, y, BTN.loseRetry)) retryDuelAction(app);
    else if (pointInRect(x, y, BTN.loseRestart)) restartLadder(app);
  }
}

export function handleKey(app, action) {
  const { state, ui } = app;
  if (action === 'mute') {
    ui.muted = app.sfx.toggle();
    return;
  }
  if (ui.scene === 'title') {
    if (action === 'end') startGame(app);
    return;
  }
  if (action === 'restart') {
    restartLadder(app);
    return;
  }
  if (ui.scene === 'reward') {
    if (action >= '1' && action <= '3') pickReward(app, Number(action) - 1);
    return;
  }
  if (ui.scene === 'victory') {
    if (action === 'end') restartLadder(app);
    return;
  }
  if (ui.scene === 'defeat') {
    if (action === 'end') retryDuelAction(app);
    return;
  }
  if (ui.scene === 'playing') {
    if (action === 'pause') {
      togglePause(app);
      return;
    }
    if (ui.paused) return;
    if (state.phase === 'player') {
      if (action >= '1' && action <= '7') tryPlay(app, Number(action) - 1);
      else if (action === 'end') tryEndTurn(app);
    }
  }
}

// ---------------------------------------------------------------- render

export function render(app, ctx) {
  const { state, ui } = app;
  const t = ui.time;
  drawBackdrop(ctx, t);
  drawArena(ctx, state, ui, t);
  drawOpponent(ctx, state, ui, t);
  drawCenter(ctx, state, ui, t);
  drawPlayer(ctx, state, ui, t);
  drawHand(ctx, state, ui);
  drawEndTurn(ctx, state, ui, t);
  drawControlHints(ctx, ui);
  drawFloaters(ctx, ui.floaters);
  if (ui.scene === 'title') drawTitle(ctx, state, ui, t);
  else if (ui.scene === 'reward') drawReward(ctx, state, ui, t);
  else if (ui.scene === 'victory') drawVictory(ctx, state, ui);
  else if (ui.scene === 'defeat') drawDefeat(ctx, state, ui);
  if (ui.paused) drawPause(ctx, state, ui, t);
}
