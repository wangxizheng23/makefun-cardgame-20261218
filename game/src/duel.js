// Duel rules: turn flow, card effects, status ticks, combos, scoring and the telegraphed enemy AI.
// Nothing here touches the DOM or the canvas, so the whole game can be simulated in node.

import { RULES, SCORE, SUITS, energyForTurn } from './config.js';
import { CAPTAINS } from './captains.js';
import { CARD_POOL, STARTER_DECK, cardKind } from './cards.js';
import { buildDeck, createFighter, drawCards, drawUpToHandSize } from './deck.js';
import { createRng } from './random.js';

// ---------------------------------------------------------------- state creation

export function createGame(seed = 1, options = {}) {
  const state = {
    seed,
    rng: createRng(seed),
    uid: 0,
    phase: 'title', // title | player | enemy | reward | defeat | victory
    captainIndex: 0,
    turn: 1,
    totalTurns: 0,
    player: null,
    enemy: null,
    deckIds: [...(options.deckIds || STARTER_DECK)],
    intent: null,
    enemyQueue: [],
    table: [],
    log: [],
    lastAction: null,
    rewardChoices: [],
    fx: [],
    stats: { damageDealt: 0, damageTaken: 0, duelsWon: 0, cardsPlayed: 0, combos: 0 },
    finalScore: 0,
    grade: 'C',
    newBest: false,
    duelStartLife: SCORE_START_LIFE(),
  };
  return state;
}

function SCORE_START_LIFE() {
  return RULES.playerLife;
}

function nextUid(state) {
  state.uid += 1;
  return state.uid;
}

export function captainOf(state) {
  return CAPTAINS[state.captainIndex];
}

// Begins duel number `index` of the ladder. The player's life carries over (see advanceLadder).
export function startDuel(state, index, carriedLife = RULES.playerLife) {
  state.captainIndex = index;
  const captain = CAPTAINS[index];
  state.turn = 1;
  state.player = createFighter('You', RULES.playerLife, carriedLife);
  state.enemy = createFighter(captain.short, captain.life);
  buildDeck(state.player, state.deckIds, () => nextUid(state), state.rng);
  buildDeck(state.enemy, captain.deck, () => nextUid(state), state.rng);
  state.table = [];
  state.log = [];
  state.lastAction = null;
  state.rewardChoices = [];
  state.fx = [];
  state.duelStartLife = carriedLife;
  drawUpToHandSize(state.enemy, state.rng);
  planIntent(state);
  beginPlayerTurn(state);
  pushLog(state, `${captain.name} challenges you!`);
}

// Starts a fresh ladder run: new stats, starter deck, duel 1.
export function startLadder(state) {
  state.deckIds = [...STARTER_DECK];
  state.stats = { damageDealt: 0, damageTaken: 0, duelsWon: 0, cardsPlayed: 0, combos: 0 };
  state.totalTurns = 0;
  state.finalScore = 0;
  state.grade = 'C';
  state.newBest = false;
  startDuel(state, 0, RULES.playerLife);
}

// Replays the current captain from full health (the duel's own stats are kept honest by undoing its numbers).
export function retryDuel(state) {
  state.stats.damageDealt = state.duelSnapshot ? state.duelSnapshot.damageDealt : 0;
  state.stats.damageTaken = state.duelSnapshot ? state.duelSnapshot.damageTaken : 0;
  state.stats.cardsPlayed = state.duelSnapshot ? state.duelSnapshot.cardsPlayed : 0;
  state.stats.combos = state.duelSnapshot ? state.duelSnapshot.combos : 0;
  state.totalTurns = state.duelSnapshot ? state.duelSnapshot.totalTurns : 0;
  startDuel(state, state.captainIndex, state.duelStartLife);
}

export function snapshotDuelStart(state) {
  state.duelSnapshot = { ...state.stats, totalTurns: state.totalTurns };
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

function pushFx(state, side, text, color) {
  state.fx.push({ side, text, color });
  if (state.fx.length > 24) state.fx.shift();
}

// ---------------------------------------------------------------- effects

function dealDamage(target, amount, pierce = false) {
  let remaining = Math.max(0, amount);
  let absorbed = 0;
  if (!pierce) {
    absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
  }
  const lost = Math.min(target.life, remaining);
  target.life -= lost;
  return { lost, absorbed };
}

function heal(fighter, amount) {
  const before = fighter.life;
  fighter.life = Math.min(fighter.maxLife, fighter.life + amount);
  return fighter.life - before;
}

// Applies one card's effects from `source` onto `target`. Cost is paid by the caller.
// `hooks.draw(fighter, n)` draws real cards; a dry run passes a no-op. Returns what happened.
export function applyCard(source, target, card, hooks) {
  const fx = card.fx;
  const result = { dmg: 0, absorbed: 0, shield: 0, heal: 0, burn: 0, poison: 0, energy: 0, draw: 0, weaken: false, doubled: false, stolen: 0, combo: null, comboText: '' };
  let mult = 1;
  if (fx.double) {
    source.doubleNext = true;
  } else if (source.doubleNext) {
    mult = 2;
    source.doubleNext = false;
    result.doubled = true;
  }
  if (fx.dmg) {
    let amount = fx.dmg * mult;
    if (source.weak) {
      amount = Math.floor(amount * RULES.weakenFactor);
      source.weak = false;
    }
    const hit = dealDamage(target, amount);
    result.dmg += hit.lost;
    result.absorbed += hit.absorbed;
    if (fx.lifesteal) result.stolen = heal(source, hit.lost);
  }
  if (fx.shield) {
    source.shield += fx.shield * mult;
    result.shield += fx.shield * mult;
  }
  if (fx.heal) result.heal += heal(source, fx.heal * mult);
  if (fx.burn) {
    target.burn += fx.burn * mult;
    result.burn += fx.burn * mult;
  }
  if (fx.poison) {
    target.poison += fx.poison * mult;
    result.poison += fx.poison * mult;
  }
  if (fx.weaken) {
    target.weak = true;
    result.weaken = true;
  }
  if (fx.energy) {
    source.energy += fx.energy * mult;
    result.energy += fx.energy * mult;
  }
  if (fx.draw) result.draw += hooks.draw(source, fx.draw * mult);

  // Same-suit combo: the 2nd, 3rd... card of one suit in a turn adds a bonus.
  source.suitPlays[card.suit] += 1;
  const count = source.suitPlays[card.suit];
  if (count >= 2) {
    result.combo = { suit: card.suit, count };
    result.comboText = SUITS[card.suit].comboText;
    if (card.suit === 'ember') {
      const hit = dealDamage(target, RULES.comboDamage);
      result.dmg += hit.lost;
      result.absorbed += hit.absorbed;
    } else if (card.suit === 'wave') {
      source.shield += RULES.comboShield;
      result.shield += RULES.comboShield;
    } else if (card.suit === 'leaf') {
      result.heal += heal(source, RULES.comboHeal);
    } else {
      source.energy += RULES.comboEnergy;
      result.energy += RULES.comboEnergy;
    }
  }
  return result;
}

function describeResult(card, result) {
  const parts = [];
  if (result.dmg + result.absorbed > 0) {
    parts.push(result.absorbed > 0 ? `${result.dmg + result.absorbed} damage (${result.absorbed} blocked)` : `${result.dmg} damage`);
  }
  if (result.shield) parts.push(`${result.shield} shield`);
  if (result.heal) parts.push(`heal ${result.heal}`);
  if (result.burn) parts.push(`burn ${result.burn}`);
  if (result.poison) parts.push(`poison ${result.poison}`);
  if (result.energy) parts.push(`+${result.energy} energy`);
  if (result.draw) parts.push(`draw ${result.draw}`);
  if (result.weaken) parts.push('weakened');
  if (card.fx.double) parts.push('next card x2');
  if (result.stolen) parts.push(`stole ${result.stolen}`);
  return parts.length ? parts.join(', ') : 'no effect';
}

// ---------------------------------------------------------------- playing cards

function recordResult(state, who, card, result) {
  const mine = who === 'player' ? state.player : state.enemy;
  const theirs = who === 'player' ? state.enemy : state.player;
  const mineSide = who;
  const theirSide = who === 'player' ? 'enemy' : 'player';
  if (who === 'player') {
    state.stats.damageDealt += result.dmg;
    state.stats.cardsPlayed += 1;
  } else {
    state.stats.damageTaken += result.dmg;
  }
  if (result.dmg + result.absorbed > 0) pushFx(state, theirSide, result.absorbed ? `-${result.dmg} (${result.absorbed} blocked)` : `-${result.dmg}`, '#ff5a5a');
  if (result.shield) pushFx(state, mineSide, `+${result.shield} SHIELD`, '#6fd8ff');
  if (result.heal) pushFx(state, mineSide, `+${result.heal}`, '#6dff8f');
  if (result.burn) pushFx(state, theirSide, `BURN ${result.burn}`, '#ff9a3a');
  if (result.poison) pushFx(state, theirSide, `POISON ${result.poison}`, '#9bff4f');
  if (result.combo) {
    state.stats.combos += who === 'player' ? 1 : 0;
    pushFx(state, mineSide, `COMBO x${result.combo.count}`, SUITS[result.combo.suit].light);
  }
  void mine; void theirs;
}

function playFrom(state, who, card) {
  const source = who === 'player' ? state.player : state.enemy;
  const target = who === 'player' ? state.enemy : state.player;
  source.energy -= card.cost;
  const result = applyCard(source, target, card, { draw: (fighter, n) => drawCards(fighter, n, state.rng) });
  source.discard.push(card);
  source.playsThisTurn += 1;
  const name = who === 'player' ? 'You play' : `${CAPTAINS[state.captainIndex].short[0]}${CAPTAINS[state.captainIndex].short.slice(1).toLowerCase()} plays`;
  const text = `${name} ${card.name} — ${describeResult(card, result)}!`;
  state.table.push({ who, card, result });
  if (state.table.length > 4) state.table.shift();
  state.lastAction = { who, card, result, text };
  pushLog(state, text);
  recordResult(state, who, card, result);
  return result;
}

export function canPlay(state, handIndex) {
  if (state.phase !== 'player') return false;
  const card = state.player.hand[handIndex];
  return Boolean(card) && card.cost <= state.player.energy && state.player.playsThisTurn < RULES.maxPlaysPerTurn;
}

// Plays the card at `handIndex` from the player's hand. Returns the result or null if illegal.
export function playerPlay(state, handIndex) {
  if (!canPlay(state, handIndex)) return null;
  const [card] = state.player.hand.splice(handIndex, 1);
  const result = playFrom(state, 'player', card);
  checkOutcome(state);
  return { card, result };
}

// ---------------------------------------------------------------- turn flow

function tickStatuses(state, fighter, side) {
  if (fighter.burn > 0) {
    const hit = dealDamage(fighter, fighter.burn);
    pushFx(state, side, `BURN -${hit.lost + hit.absorbed}`, '#ff9a3a');
    if (side === 'enemy') state.stats.damageDealt += hit.lost;
    else state.stats.damageTaken += hit.lost;
    fighter.burn -= 1;
  }
  if (fighter.poison > 0) {
    const hit = dealDamage(fighter, fighter.poison, true);
    pushFx(state, side, `POISON -${hit.lost}`, '#9bff4f');
    if (side === 'enemy') state.stats.damageDealt += hit.lost;
    else state.stats.damageTaken += hit.lost;
    fighter.poison -= 1;
  }
}

function resetTurnFlags(fighter) {
  fighter.suitPlays = { ember: 0, wave: 0, leaf: 0, star: 0 };
  fighter.playsThisTurn = 0;
  fighter.doubleNext = false;
}

export function beginPlayerTurn(state) {
  const player = state.player;
  state.phase = 'player';
  state.table = [];
  player.shield = 0;
  resetTurnFlags(player);
  tickStatuses(state, player, 'player');
  player.maxEnergy = energyForTurn(state.turn);
  player.energy = player.maxEnergy;
  drawUpToHandSize(player, state.rng);
  checkOutcome(state);
}

export function endPlayerTurn(state) {
  if (state.phase !== 'player') return false;
  state.phase = 'enemy';
  state.table = [];
  const enemy = state.enemy;
  enemy.shield = 0;
  resetTurnFlags(enemy);
  tickStatuses(state, enemy, 'enemy');
  enemy.maxEnergy = energyForTurn(state.turn, captainOf(state).energyBonus);
  enemy.energy = enemy.maxEnergy;
  state.enemyQueue = state.intent ? state.intent.plan.map((card) => card.uid) : [];
  pushLog(state, `${captainOf(state).short} takes the table.`);
  checkOutcome(state);
  return true;
}

// Plays the next planned enemy card. Returns the action, or null when the enemy is finished.
export function enemyPlayNext(state) {
  if (state.phase !== 'enemy') return null;
  while (state.enemyQueue.length > 0) {
    const uid = state.enemyQueue.shift();
    const index = state.enemy.hand.findIndex((card) => card.uid === uid);
    if (index < 0) continue;
    const card = state.enemy.hand[index];
    if (card.cost > state.enemy.energy) continue;
    state.enemy.hand.splice(index, 1);
    const result = playFrom(state, 'enemy', card);
    checkOutcome(state);
    return { card, result };
  }
  return null;
}

// Ends the enemy turn: refill its hand, advance the turn counter, plan the next intent, start the player turn.
export function finishEnemyTurn(state) {
  if (state.phase !== 'enemy') return;
  drawUpToHandSize(state.enemy, state.rng);
  state.turn += 1;
  state.totalTurns += 1;
  planIntent(state);
  beginPlayerTurn(state);
}

// Resolves a full enemy turn at once (used by tests and simulations).
export function runEnemyTurn(state) {
  const actions = [];
  while (state.phase === 'enemy') {
    const action = enemyPlayNext(state);
    if (!action) break;
    actions.push(action);
  }
  if (state.phase === 'enemy') finishEnemyTurn(state);
  return actions;
}

// ---------------------------------------------------------------- outcome, rewards, ladder

export function checkOutcome(state) {
  if (state.phase === 'reward' || state.phase === 'victory' || state.phase === 'defeat') return;
  if (state.enemy.life <= 0) {
    state.stats.duelsWon += 1;
    state.totalTurns += 1;
    if (state.captainIndex >= CAPTAINS.length - 1) {
      finishLadder(state, true);
    } else {
      state.phase = 'reward';
      state.rewardChoices = rollRewards(state);
      pushLog(state, `${captainOf(state).name} is defeated!`);
    }
  } else if (state.player.life <= 0) {
    state.totalTurns += 1;
    finishLadder(state, false);
  }
}

function finishLadder(state, won) {
  state.phase = won ? 'victory' : 'defeat';
  state.finalScore = computeScore(state, won);
  state.grade = gradeFor(state.finalScore, won);
}

export function rollRewards(state) {
  const pool = CARD_POOL.filter((card) => card.cost >= 1 || card.fx.dmg >= 2 || card.fx.shield >= 3);
  const picks = [];
  const shuffled = state.rng.shuffle([...pool]);
  const hasKind = new Set();
  for (const card of shuffled) {
    const kind = cardKind(card);
    if (picks.length < 3 && !hasKind.has(kind)) {
      picks.push(card);
      hasKind.add(kind);
    }
  }
  for (const card of shuffled) {
    if (picks.length >= 3) break;
    if (!picks.includes(card)) picks.push(card);
  }
  return picks.slice(0, 3).map((card) => card.id);
}

export function chooseReward(state, choice) {
  if (state.phase !== 'reward') return false;
  const id = state.rewardChoices[choice];
  if (!id) return false;
  state.deckIds.push(id);
  advanceLadder(state);
  return true;
}

export function advanceLadder(state) {
  const carried = Math.min(RULES.playerLife, state.player.life + RULES.healAfterDuel);
  snapshotDuelStart(state);
  startDuel(state, state.captainIndex + 1, carried);
}

export function liveScore(state) {
  return state.stats.damageDealt * SCORE.perDamage + state.stats.duelsWon * SCORE.perDuelWon;
}

export function computeScore(state, won) {
  let score = liveScore(state);
  if (won) {
    score += Math.max(0, state.player.life) * SCORE.perLifeLeft;
    score += Math.max(0, SCORE.speedBase - state.totalTurns * SCORE.perTurnPenalty);
  }
  return score;
}

export function gradeFor(score, won) {
  if (!won) return 'D';
  if (score >= SCORE.gradeS) return 'S';
  if (score >= SCORE.gradeA) return 'A';
  if (score >= SCORE.gradeB) return 'B';
  return 'C';
}

// ---------------------------------------------------------------- enemy intent (telegraph + plan)

function liteFighter(fighter) {
  return {
    life: fighter.life, maxLife: fighter.maxLife, shield: fighter.shield, energy: fighter.energy,
    burn: fighter.burn, poison: fighter.poison, weak: fighter.weak, doubleNext: false,
    suitPlays: { ember: 0, wave: 0, leaf: 0, star: 0 },
  };
}

// Dry-runs `cards` in order. Returns null if the energy budget cannot pay for them, else totals.
function simulatePlan(source, target, cards, energy) {
  const me = liteFighter(source);
  const foe = liteFighter(target);
  // Report true incoming damage instead of clamping it to the target's remaining life.
  foe.life = 1e9;
  foe.maxLife = 1e9;
  me.energy = energy;
  const totals = { attack: 0, shield: 0, heal: 0, curse: 0 };
  const noDraw = { draw: () => 0 };
  for (const card of cards) {
    if (card.cost > me.energy) return null;
    me.energy -= card.cost;
    const result = applyCard(me, foe, card, noDraw);
    totals.attack += result.dmg + result.absorbed;
    totals.shield += result.shield;
    totals.heal += result.heal;
    totals.curse += result.burn + result.poison;
  }
  return totals;
}

function orderForPlay(cards) {
  const priority = (card) => (card.fx.double || card.fx.energy ? 0 : 1);
  return [...cards].sort((a, b) => priority(a) - priority(b) || a.cost - b.cost);
}

function candidateSubsets(hand) {
  const subsets = [];
  const n = hand.length;
  for (let a = 0; a < n; a++) {
    subsets.push([hand[a]]);
    for (let b = a + 1; b < n; b++) {
      subsets.push([hand[a], hand[b]]);
      for (let c = b + 1; c < n; c++) subsets.push([hand[a], hand[b], hand[c]]);
    }
  }
  return subsets;
}

const KIND_LABEL = { attack: 'ATTACK', shield: 'SHIELD', heal: 'HEAL', curse: 'CURSE' };

// Picks what the enemy will do on its next turn and stores it as state.intent.
export function planIntent(state) {
  const enemy = state.enemy;
  const player = state.player;
  const budget = energyForTurn(state.turn, captainOf(state).energyBonus);
  const best = {};
  for (const subset of candidateSubsets(enemy.hand)) {
    const ordered = orderForPlay(subset);
    const totals = simulatePlan(enemy, player, ordered, budget);
    if (!totals) continue;
    for (const kind of Object.keys(KIND_LABEL)) {
      const supportOnly = ordered.every((card) => cardKind(card) === kind || cardKind(card) === 'utility');
      if (!supportOnly || !ordered.some((card) => cardKind(card) === kind)) continue;
      let value = totals[kind];
      if (kind === 'heal') value = Math.min(value, enemy.maxLife - enemy.life);
      if (value <= 0) continue;
      const score = value * 10 - ordered.length;
      if (!best[kind] || score > best[kind].score) best[kind] = { plan: ordered, value, score };
    }
  }
  const kinds = Object.keys(best);
  if (kinds.length === 0) {
    state.intent = { kind: 'pass', plan: [], value: 0, label: 'REGROUP' };
    return;
  }
  const mood = captainOf(state).mood;
  const entries = kinds.map((kind) => {
    let weight = mood[kind];
    if (kind === 'heal') weight *= enemy.life < enemy.maxLife * 0.5 ? 3 : 1;
    if (kind === 'shield') weight *= player.life > player.maxLife * 0.6 ? 1.2 : 1;
    if (kind === 'attack') weight *= player.life <= best.attack.value + player.shield ? 20 : 1;
    if (kind === 'curse' && (player.burn + player.poison > 5)) weight *= 0.3;
    return { key: kind, weight: Math.max(0.1, weight) };
  });
  const kind = state.rng.weighted(entries);
  state.intent = { kind, plan: best[kind].plan, value: best[kind].value, label: KIND_LABEL[kind] };
}

// The number shown next to NEXT: recomputed live so a Weaken card visibly halves an attack.
export function intentAmount(state) {
  const intent = state.intent;
  if (!intent || intent.plan.length === 0) return 0;
  const totals = simulatePlan(state.enemy, state.player, intent.plan, energyForTurn(state.turn, captainOf(state).energyBonus));
  if (!totals) return intent.value;
  const value = totals[intent.kind];
  return intent.kind === 'heal' ? Math.min(value, state.enemy.maxLife - state.enemy.life) : value;
}
