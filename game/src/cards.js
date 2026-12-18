// The card pool: 26 original cards across four suits.
// Effect keys: dmg, shield, heal, draw, energy, burn, poison, weaken, double, lifesteal.

function define(id, name, suit, cost, icon, effects, text) {
  return Object.freeze({ id, name, suit, cost, icon, fx: Object.freeze(effects), text });
}

export const CARD_POOL = [
  // Ember: attack and burn
  define('spark_flick', 'Spark Flick', 'ember', 0, 'spark', { dmg: 2, draw: 1 }, '2 damage. Draw 1.'),
  define('ember_dart', 'Ember Dart', 'ember', 1, 'flame', { dmg: 6, draw: 1 }, '6 damage. Draw 1.'),
  define('scorch_mark', 'Scorch Mark', 'ember', 1, 'brazier', { burn: 4 }, 'Burn 4. Fades 1/turn.'),
  define('cinder_lash', 'Cinder Lash', 'ember', 2, 'whip', { dmg: 8, burn: 2 }, '8 damage. Burn 2.'),
  define('reef_inferno', 'Reef Inferno', 'ember', 3, 'volcano', { dmg: 14 }, '14 damage.'),
  // Wave: shield and draw
  define('shell_guard', 'Shell Guard', 'wave', 0, 'shell', { shield: 3 }, '3 shield.'),
  define('tide_ward', 'Tide Ward', 'wave', 1, 'wave', { shield: 6 }, '6 shield.'),
  define('deep_current', 'Deep Current', 'wave', 1, 'bubbles', { draw: 2 }, 'Draw 2 cards.'),
  define('undertow', 'Undertow', 'wave', 1, 'whirl', { shield: 3, weaken: true }, '3 shield. Weaken foe.'),
  define('coral_wall', 'Coral Wall', 'wave', 2, 'coral', { shield: 10 }, '10 shield.'),
  define('pearl_drift', 'Pearl Drift', 'wave', 2, 'pearl', { shield: 6, draw: 1 }, '6 shield. Draw 1.'),
  define('kraken_bulwark', 'Kraken Bulwark', 'wave', 3, 'anchor', { shield: 16 }, '16 shield.'),
  // Leaf: healing and poison
  define('sprout', 'Sprout', 'leaf', 0, 'sprout', { heal: 2 }, 'Heal 2.'),
  define('kelp_salve', 'Kelp Salve', 'leaf', 1, 'leaf', { heal: 6 }, 'Heal 6.'),
  define('venom_thorn', 'Venom Thorn', 'leaf', 1, 'thorn', { poison: 3 }, 'Poison 3, ignores shield.'),
  define('sea_bloom', 'Sea Bloom', 'leaf', 2, 'bloom', { heal: 10 }, 'Heal 10.'),
  define('leech_frond', 'Leech Frond', 'leaf', 2, 'vine', { dmg: 7, lifesteal: true }, '7 damage. Lifesteal.'),
  define('blight_kelp', 'Blight Kelp', 'leaf', 2, 'kelp', { dmg: 3, poison: 4 }, '3 damage. Poison 4.'),
  define('grove_renewal', 'Grove Renewal', 'leaf', 3, 'tree', { heal: 14, shield: 4 }, 'Heal 14. Shield 4.'),
  // Star: energy and combos
  define('lantern_spark', 'Lantern Spark', 'star', 0, 'lantern', { energy: 1 }, 'Gain 1 energy.'),
  define('twin_star', 'Twin Star', 'star', 1, 'twinstar', { double: true }, 'Next card x2.'),
  define('astral_lantern', 'Astral Lantern', 'star', 1, 'lantern', { energy: 2 }, 'Gain 2 energy.'),
  define('tidal_chart', 'Tidal Chart', 'star', 1, 'moon', { draw: 1, energy: 1 }, 'Draw 1. Gain 1 energy.'),
  define('comet_strike', 'Comet Strike', 'star', 2, 'comet', { dmg: 10 }, '10 damage.'),
  define('comet_tail', 'Comet Tail', 'star', 2, 'comet', { dmg: 7, energy: 1 }, '7 damage. +1 energy.'),
  define('nova_lantern', 'Nova Lantern', 'star', 3, 'nova', { dmg: 12, draw: 1 }, '12 damage. Draw 1.'),
];

const BY_ID = new Map(CARD_POOL.map((card) => [card.id, card]));

export function cardDef(id) {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown card id: ${id}`);
  return def;
}

// A card instance in a deck: the shared definition plus a unique id for this duel.
export function makeCard(id, uid) {
  return { ...cardDef(id), uid };
}

export const STARTER_DECK = [
  'ember_dart', 'ember_dart', 'spark_flick', 'cinder_lash', 'tide_ward', 'tide_ward',
  'shell_guard', 'kelp_salve', 'venom_thorn', 'lantern_spark', 'comet_strike', 'pearl_drift',
];

// What the card does, as one of: attack, shield, heal, curse (status only), utility.
export function cardKind(card) {
  const fx = card.fx;
  if (fx.dmg) return 'attack';
  if (fx.heal) return 'heal';
  if (fx.shield) return 'shield';
  if (fx.burn || fx.poison) return 'curse';
  return 'utility';
}

// The big number printed on the card face and its label.
export function primaryValue(card) {
  const fx = card.fx;
  if (fx.dmg) return { value: String(fx.dmg), label: 'DAMAGE' };
  if (fx.shield) return { value: String(fx.shield), label: 'SHIELD' };
  if (fx.heal) return { value: String(fx.heal), label: 'HEAL' };
  if (fx.burn) return { value: String(fx.burn), label: 'BURN' };
  if (fx.poison) return { value: String(fx.poison), label: 'POISON' };
  if (fx.energy) return { value: '+' + fx.energy, label: 'ENERGY' };
  if (fx.draw) return { value: String(fx.draw), label: 'DRAW' };
  if (fx.double) return { value: 'x2', label: 'NEXT CARD' };
  return { value: '0', label: '' };
}
