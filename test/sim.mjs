// Node simulation of the real duel rules (no DOM). Run: node test/sim.mjs
import assert from 'node:assert/strict';
import * as D from '../game/src/duel.js';
import { CARD_POOL } from '../game/src/cards.js';
import { CAPTAINS } from '../game/src/captains.js';

const find = (id) => CARD_POOL.find((c) => c.id === id);
let fakeUid = 90000;
const mk = (id) => ({ ...find(id), uid: fakeUid++ });

// Greedy bot: skill 1 prefers damage/shield, skill 0 plays random affordable cards.
function bot(state, skill) {
  let guard = 0;
  while (state.phase === 'player' && guard++ < 30) {
    let idx = -1;
    let bestScore = -1;
    state.player.hand.forEach((c, i) => {
      if (!D.canPlay(state, i)) return;
      let s = (c.fx.energy || c.fx.draw || c.fx.double ? 50 : 0) + (c.fx.dmg || 0) * skill + (c.fx.shield || 0) * 0.6 * skill
        + (c.fx.heal && state.player.life < 22 ? c.fx.heal : 0) + (c.fx.burn || 0) * 2 + (c.fx.poison || 0) * 2 + 1;
      if (skill === 0) s = state.rng.next();
      if (s > bestScore) { bestScore = s; idx = i; }
    });
    if (idx < 0) break;
    D.playerPlay(state, idx);
  }
  if (state.phase === 'player') D.endPlayerTurn(state);
}

function runLadder(seed, skill) {
  const s = D.createGame(seed);
  D.startLadder(s);
  let turns = 0;
  while ((s.phase === 'player' || s.phase === 'enemy' || s.phase === 'reward') && turns++ < 400) {
    if (s.phase === 'reward') { D.chooseReward(s, s.rng.int(3)); continue; }
    const intent = s.intent;
    bot(s, skill);
    if (s.phase === 'enemy') {
      const played = D.runEnemyTurn(s);
      for (const a of played) assert(intent.plan.some((c) => c.uid === a.card.uid), 'AI played off-plan');
      const ended = ['defeat', 'reward', 'victory'].includes(s.phase);
      if (!ended) assert.equal(played.length, intent.plan.length, 'plan not fully played');
    }
    for (const f of [s.player, s.enemy]) {
      assert(f.life >= 0 && f.life <= f.maxLife);
      assert(f.shield >= 0);
      assert(f.energy >= 0, 'negative energy');
      assert(f.hand.length <= 7);
    }
    const ids = new Set();
    for (const f of [s.player, s.enemy]) for (const c of [...f.deck, ...f.hand, ...f.discard]) { assert(!ids.has(c.uid), 'dup uid'); ids.add(c.uid); }
  }
  return s;
}

// 1. card pool
assert(CARD_POOL.length >= 18);
assert.equal(new Set(CARD_POOL.map((c) => c.suit)).size, 4);
assert(CARD_POOL.every((c) => c.cost >= 0 && c.cost <= 3));
assert.equal(new Set(CARD_POOL.map((c) => c.id)).size, CARD_POOL.length);
for (const cap of CAPTAINS) for (const id of cap.deck) assert(find(id), id);

// 2. energy enforcement, shield before life, combo, burn tick
{
  const s = D.createGame(5);
  D.startLadder(s);
  assert.equal(s.player.energy, 3);
  assert.equal(s.player.hand.length, 5);
  s.player.energy = 0;
  s.player.hand[0] = mk('ember_dart');
  assert.equal(D.playerPlay(s, 0), null, 'played with no energy');
  s.player.energy = 3;
  s.enemy.shield = 4;
  const r = D.playerPlay(s, 0);
  assert.equal(s.enemy.shield, 0);
  assert.equal(s.enemy.life, 28, 'shield absorbs first');
  assert.equal(r.result.absorbed, 4);
  assert.equal(s.player.energy, 2);
  s.player.hand[0] = mk('ember_dart');
  const r2 = D.playerPlay(s, 0);
  assert.equal(r2.result.combo.count, 2);
  assert.equal(r2.result.dmg, 8, '6 + 2 combo');
  s.enemy.burn = 4;
  const before = s.enemy.life;
  D.endPlayerTurn(s);
  assert.equal(s.enemy.life, before - 4);
  assert.equal(s.enemy.burn, 3);
}

// 3. double-next, poison pierces shield, lifesteal
{
  const s = D.createGame(9);
  D.startLadder(s);
  s.player.life = 20;
  s.enemy.shield = 100;
  s.player.energy = 9;
  s.player.hand = [mk('twin_star'), mk('reef_inferno'), mk('venom_thorn'), mk('leech_frond')];
  D.playerPlay(s, 0);
  const r = D.playerPlay(s, 0);
  assert(r.result.doubled);
  assert.equal(s.enemy.shield, 100 - 28);
  const hp = s.enemy.life;
  D.playerPlay(s, 0);
  D.endPlayerTurn(s);
  assert.equal(s.enemy.life, hp - 3, 'poison ignores shield');
}

// 3b. lifesteal heals the attacker (fresh duel, player's turn)
{
  const s = D.createGame(9);
  D.startLadder(s);
  s.player.life = 10;
  s.enemy.shield = 0;
  s.player.energy = 5;
  s.player.hand[0] = mk('leech_frond');
  const enemyBefore = s.enemy.life;
  const r = D.playerPlay(s, 0);
  assert(r, 'lifesteal card must be playable');
  assert.equal(s.enemy.life, enemyBefore - 7);
  assert.equal(s.player.life, 17, 'lifesteal heals for damage dealt');
}

// 4. weaken halves the next enemy attack, enemy follows its plan
{
  const s = D.createGame(3);
  D.startLadder(s);
  s.enemy.weak = true;
  s.enemy.hand = [mk('reef_inferno')];
  s.intent = { kind: 'attack', plan: s.enemy.hand.slice(), value: 14, label: 'ATTACK' };
  s.player.shield = 0;
  D.endPlayerTurn(s);
  const hp = s.player.life;
  D.runEnemyTurn(s);
  assert.equal(s.player.life, hp - 7, 'weakened attack halved');
}

// 5. full ladders, both bots
let wins = 0;
let losses = 0;
const scores = [];
for (let seed = 1; seed <= 200; seed++) {
  const s = runLadder(seed, 1);
  assert(['victory', 'defeat'].includes(s.phase), 'ladder stuck: ' + s.phase);
  if (s.phase === 'victory') { wins++; scores.push(s.finalScore); } else losses++;
}
console.log('skilled bot', { wins, losses, avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / (scores.length || 1)) });
let randomWins = 0;
for (let seed = 1; seed <= 200; seed++) if (runLadder(seed, 0).phase === 'victory') randomWins++;
console.log('random bot wins / 200:', randomWins);

// 6. reward adds a card; retry and restart reset state
{
  const s = D.createGame(11);
  D.startLadder(s);
  const n = s.deckIds.length;
  s.enemy.life = 1;
  s.player.energy = 9;
  s.player.hand[0] = mk('reef_inferno');
  D.playerPlay(s, 0);
  assert.equal(s.phase, 'reward');
  assert.equal(s.rewardChoices.length, 3);
  D.chooseReward(s, 1);
  assert.equal(s.deckIds.length, n + 1);
  assert.equal(s.captainIndex, 1);
  assert.equal(s.enemy.maxLife, 34);
  assert.equal(s.phase, 'player');
  D.retryDuel(s);
  assert.equal(s.captainIndex, 1);
  assert.equal(s.enemy.life, 34);
  D.startLadder(s);
  assert.equal(s.captainIndex, 0);
  assert.equal(s.deckIds.length, n);
  assert.equal(s.stats.duelsWon, 0);
}
console.log('ALL SIM CHECKS PASSED');
