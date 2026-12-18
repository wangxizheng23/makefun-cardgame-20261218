// Stages the four screenshot scenes through the real duel rules so the numbers,
// intents, logs and tables are all produced by the same engine the game runs.

import {
  createGame, startLadder, startDuel, planIntent, playerPlay, endPlayerTurn, enemyPlayNext,
} from './duel.js';
import { makeCard } from './cards.js';

function setHand(state, fighter, ids) {
  fighter.hand = ids.map((id) => makeCard(id, ++state.uid));
}

function setDeck(state, fighter, ids) {
  fighter.deck = ids.map((id) => makeCard(id, ++state.uid));
}

// ?shot=cover: title banner over a live table: Mira at 24/30, 5 readable cards, 2/3 energy, intent shown.
function buildCover(seed) {
  const state = createGame(seed);
  startLadder(state);
  setHand(state, state.player, ['ember_dart', 'tide_ward', 'spark_flick', 'cinder_lash', 'venom_thorn']);
  setDeck(state, state.player, ['kelp_salve', 'shell_guard', 'lantern_spark', 'pearl_drift', 'comet_strike', 'sea_bloom', 'tide_ward']);
  state.player.discard = [];
  setHand(state, state.enemy, ['ember_dart', 'ember_dart', 'tide_ward', 'shell_guard', 'kelp_salve']);
  setDeck(state, state.enemy, ['cinder_lash', 'scorch_mark', 'coral_wall', 'comet_strike', 'pearl_drift', 'kelp_salve']);
  state.enemy.discard = [];
  state.player.life = state.player.maxLife;
  state.player.shield = 0;
  state.player.energy = 3;
  state.player.maxEnergy = 3;
  state.enemy.life = state.enemy.maxLife;
  state.enemy.shield = 0;
  state.turn = 1;
  playerPlay(state, 0); // Ember Dart: 6 damage (30 -> 24), draws 1, energy 3 -> 2
  planIntent(state);
  return { state, ui: { scene: 'title', hoverCard: -1, hoverButton: null, hoverReward: -1 } };
}

// ?shot=duel: vs Captain Brine (captain 2), turn 6: foe 17/34 with burn, you 21/30 with shield 6,
// an Ember card freshly played on the table with COMBO x2, and one unaffordable dimmed card.
function buildDuel(seed) {
  const state = createGame(seed);
  startDuel(state, 1, 21);
  state.turn = 6;
  state.totalTurns = 5;
  state.stats.duelsWon = 1;
  state.player.life = 21;
  state.player.maxLife = 30;
  state.player.shield = 6;
  state.player.energy = 4;
  state.player.maxEnergy = 4;
  state.player.doubleNext = false;
  state.player.suitPlays = { ember: 1, wave: 0, leaf: 0, star: 0 };
  state.player.playsThisTurn = 1;
  setHand(state, state.player, ['cinder_lash', 'ember_dart', 'tide_ward', 'kelp_salve', 'comet_strike']);
  setDeck(state, state.player, ['reef_inferno', 'pearl_drift', 'shell_guard', 'lantern_spark', 'spark_flick', 'deep_current', 'coral_wall']);
  state.player.discard = [];
  state.enemy.life = 27;
  state.enemy.maxLife = 34;
  state.enemy.shield = 0;
  state.enemy.burn = 0;
  state.enemy.poison = 0;
  state.enemy.weak = false;
  setHand(state, state.enemy, ['ember_dart', 'cinder_lash', 'tide_ward', 'shell_guard']);
  setDeck(state, state.enemy, ['reef_inferno', 'ember_dart', 'comet_strike', 'comet_tail', 'spark_flick', 'scorch_mark', 'kelp_salve']);
  state.enemy.discard = [];
  state.log = [];
  playerPlay(state, 0); // Cinder Lash with second Ember play: 8 + 2 combo = 10 (27 -> 17), burn 2, energy 4 -> 2
  state.player.hand.push(makeCard('reef_inferno', ++state.uid)); // cost 3 with 2 energy -> dimmed
  planIntent(state);
  return { state, ui: { scene: 'playing', hoverCard: -1, hoverButton: null, hoverReward: -1 } };
}

// ?shot=win: victory over the Warden's table, foe 0/38, score and grade from computeScore.
function buildWin(seed) {
  const state = createGame(seed);
  startDuel(state, 2, 22);
  state.turn = 9;
  state.totalTurns = 26;
  state.player.life = 22;
  state.player.maxLife = 30;
  state.player.shield = 0;
  state.player.energy = 5;
  state.player.maxEnergy = 5;
  state.player.suitPlays = { ember: 0, wave: 0, leaf: 0, star: 0 };
  state.stats = { damageDealt: 186, damageTaken: 41, duelsWon: 2, cardsPlayed: 33, combos: 6 };
  setHand(state, state.player, ['reef_inferno', 'tide_ward', 'kelp_salve', 'comet_strike', 'ember_dart', 'spark_flick']);
  setDeck(state, state.player, ['pearl_drift', 'shell_guard', 'deep_current', 'lantern_spark', 'coral_wall']);
  state.player.discard = [];
  state.enemy.life = 8;
  state.enemy.maxLife = 38;
  state.enemy.shield = 0;
  state.enemy.burn = 0;
  state.enemy.poison = 0;
  state.enemy.weak = false;
  state.enemy.doubleNext = false;
  setHand(state, state.enemy, ['venom_thorn', 'tide_ward', 'sea_bloom']);
  state.log = [];
  state.lastAction = null;
  state.phase = 'player';
  planIntent(state);
  playerPlay(state, 0); // Reef Inferno finishes the Warden; finishLadder sets finalScore and grade
  state.newBest = state.finalScore > 4000;
  return { state, ui: { scene: 'victory', hoverCard: -1, hoverButton: null, hoverReward: -1, best: 4000 } };
}

// ?shot=lose: defeat to Captain Brine, you 0/30, computed grade D and stats, RETRY + RESTART.
function buildLose(seed) {
  const state = createGame(seed);
  startDuel(state, 1, 22);
  state.turn = 7;
  state.totalTurns = 12;
  state.player.life = 3;
  state.player.maxLife = 30;
  state.player.shield = 0;
  state.player.energy = 4;
  state.player.maxEnergy = 4;
  state.player.suitPlays = { ember: 0, wave: 0, leaf: 0, star: 0 };
  state.stats = { damageDealt: 78, damageTaken: 59, duelsWon: 1, cardsPlayed: 14, combos: 2 };
  setHand(state, state.player, ['ember_dart', 'tide_ward', 'kelp_salve', 'comet_strike', 'spark_flick']);
  setDeck(state, state.player, ['shell_guard', 'pearl_drift', 'coral_wall', 'lantern_spark', 'deep_current', 'venom_thorn']);
  state.player.discard = [];
  state.enemy.life = 34;
  state.enemy.maxLife = 34;
  state.enemy.shield = 0;
  setHand(state, state.enemy, ['ember_dart', 'ember_dart', 'cinder_lash']);
  setDeck(state, state.enemy, ['reef_inferno', 'spark_flick', 'comet_strike', 'tide_ward', 'kelp_salve']);
  state.enemy.discard = [];
  state.log = [];
  state.lastAction = null;
  state.phase = 'player';
  planIntent(state);
  endPlayerTurn(state);
  let guard = 0;
  while (state.phase === 'enemy' && guard++ < 6) {
    const action = enemyPlayNext(state); // the enemy attack kills the player -> defeat
    if (!action) break;
  }
  return { state, ui: { scene: 'defeat', hoverCard: -1, hoverButton: null, hoverReward: -1, best: 2600 } };
}

export const SHOT_SCENES = ['cover', 'duel', 'win', 'lose'];

export function buildShot(scene, seed = 1) {
  switch (scene) {
    case 'cover': return buildCover(seed);
    case 'duel': return buildDuel(seed);
    case 'win': return buildWin(seed);
    case 'lose': return buildLose(seed);
    default: return null;
  }
}
