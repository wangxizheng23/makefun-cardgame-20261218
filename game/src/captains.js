// The three rival captains: life, deck, portrait id and AI temperament.
// `mood` weights decide which kind of turn the AI telegraphs next.

export const CAPTAINS = [
  {
    id: 'mira',
    name: 'Mira the Tidecaller',
    short: 'MIRA',
    life: 30,
    portrait: 'mira',
    blurb: 'Patient tide-witch. Shields up, then strikes.',
    mood: { attack: 4, shield: 4, heal: 1, curse: 1 },
    energyBonus: 0,
    deck: [
      'ember_dart', 'ember_dart', 'spark_flick', 'tide_ward', 'tide_ward', 'coral_wall',
      'shell_guard', 'pearl_drift', 'undertow', 'kelp_salve', 'comet_strike', 'scorch_mark',
    ],
  },
  {
    id: 'brine',
    name: 'Captain Brine',
    short: 'BRINE',
    life: 34,
    portrait: 'brine',
    blurb: 'Loud brawler. Hits hard and hits often.',
    mood: { attack: 8, shield: 1, heal: 1, curse: 1 },
    energyBonus: 1,
    deck: [
      'ember_dart', 'ember_dart', 'cinder_lash', 'cinder_lash', 'reef_inferno', 'scorch_mark',
      'spark_flick', 'comet_strike', 'comet_tail', 'leech_frond', 'tide_ward', 'kelp_salve', 'shell_guard',
    ],
  },
  {
    id: 'warden',
    name: 'The Lantern Warden',
    short: 'WARDEN',
    life: 38,
    portrait: 'warden',
    blurb: 'Ancient light-keeper. Poison, healing, big finishers.',
    mood: { attack: 3, shield: 3, heal: 3, curse: 3 },
    energyBonus: 1,
    deck: [
      'venom_thorn', 'venom_thorn', 'blight_kelp', 'blight_kelp', 'sea_bloom', 'grove_renewal',
      'kelp_salve', 'leech_frond', 'coral_wall', 'kraken_bulwark', 'nova_lantern', 'comet_strike',
      'tide_ward', 'cinder_lash',
    ],
  },
];
