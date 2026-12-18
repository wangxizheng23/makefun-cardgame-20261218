// Shared constants: canvas size, suit palette, rule numbers and scoring weights.

export const WIDTH = 1280;
export const HEIGHT = 720;

export const SUITS = {
  ember: { id: 'ember', label: 'EMBER', color: '#ff6a2b', light: '#ffc15a', dark: '#6e1a06', comboText: '+2 DAMAGE' },
  wave: { id: 'wave', label: 'WAVE', color: '#28c2ff', light: '#a6ecff', dark: '#06336b', comboText: '+2 SHIELD' },
  leaf: { id: 'leaf', label: 'LEAF', color: '#4fe06a', light: '#c4ffa6', dark: '#0b4a24', comboText: '+2 HEAL' },
  star: { id: 'star', label: 'STAR', color: '#ffd23a', light: '#fff2a0', dark: '#6b4a05', comboText: '+1 ENERGY' },
};

export const RULES = {
  handSize: 5,
  maxHand: 7,
  maxPlaysPerTurn: 12,
  healAfterDuel: 12,
  playerLife: 30,
  comboDamage: 2,
  comboShield: 2,
  comboHeal: 2,
  comboEnergy: 1,
  weakenFactor: 0.5,
  enemyMaxPlan: 3,
};

// Energy per turn: 3 for turns 1-3, 4 for turns 4-6, 5 from turn 7 on.
export function energyForTurn(turn, bonus = 0) {
  return Math.min(5, 3 + Math.floor((turn - 1) / 3)) + bonus;
}

export const SCORE = {
  perDamage: 10,
  perDuelWon: 500,
  perLifeLeft: 25,
  speedBase: 400,
  perTurnPenalty: 8,
  gradeS: 3300,
  gradeA: 3000,
  gradeB: 2750,
};

export const COLORS = {
  gold: '#ffd23a',
  white: '#ffffff',
  ink: '#07121f',
  red: '#ff4b4b',
  green: '#59f08a',
  blue: '#3fc8ff',
  panel: 'rgba(5, 18, 34, 0.82)',
  panelEdge: '#ffe08a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", Verdana, Arial, sans-serif';
export const STORAGE_KEY_BEST = 'lanternReefDuel.best';
export const STORAGE_KEY_MUTE = 'lanternReefDuel.muted';
