// Deck, hand and discard handling: drawing with reshuffle, and fighter construction.

import { RULES } from './config.js';
import { makeCard } from './cards.js';

export function createFighter(name, maxLife, life = maxLife) {
  return {
    name,
    life,
    maxLife,
    shield: 0,
    energy: 0,
    maxEnergy: 0,
    deck: [],
    hand: [],
    discard: [],
    burn: 0,
    poison: 0,
    weak: false,
    doubleNext: false,
    suitPlays: { ember: 0, wave: 0, leaf: 0, star: 0 },
    playsThisTurn: 0,
  };
}

export function buildDeck(fighter, cardIds, nextUid, rng) {
  fighter.deck = rng.shuffle(cardIds.map((id) => makeCard(id, nextUid())));
  fighter.hand = [];
  fighter.discard = [];
}

// Moves the discard pile into the deck (shuffled) when the deck runs dry.
export function reshuffleIfEmpty(fighter, rng) {
  if (fighter.deck.length === 0 && fighter.discard.length > 0) {
    fighter.deck = rng.shuffle(fighter.discard);
    fighter.discard = [];
    return true;
  }
  return false;
}

// Draws up to `count` cards, never exceeding the hand limit. Returns how many were drawn.
export function drawCards(fighter, count, rng) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (fighter.hand.length >= RULES.maxHand) break;
    reshuffleIfEmpty(fighter, rng);
    if (fighter.deck.length === 0) break;
    fighter.hand.push(fighter.deck.shift());
    drawn++;
  }
  return drawn;
}

export function drawUpToHandSize(fighter, rng) {
  return drawCards(fighter, Math.max(0, RULES.handSize - fighter.hand.length), rng);
}

export function totalCards(fighter) {
  return fighter.deck.length + fighter.hand.length + fighter.discard.length;
}
