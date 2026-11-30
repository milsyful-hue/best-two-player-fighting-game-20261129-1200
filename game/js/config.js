// Emberfist — Duel at the Lantern Court
// config.js — every shared constant: arena size, timing, colours, balance numbers.
// One job: hold the numbers so the other files never hard-code them.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 600,          // y of the fighters' feet / the courtyard stones
  leftWall: 70,         // fighters may not walk past these x values
  rightWall: 1210,
  gravity: 1.6,         // px per frame^2 while airborne
  jumpVelocity: -19,    // initial upward velocity on jump
  walkSpeed: 4.4,
  roundTime: 60,        // seconds on the round timer
  roundsToWin: 2,       // best of 3
};

export const FIGHT = {
  hitStopFrames: 5,     // both fighters freeze this long when a hit lands
  blockChip: 0.15,      // blocked hits still deal this fraction as chip damage
  blockStun: 8,         // frames of block-stun after a blocked hit
  maxHealth: 100,
  maxEmber: 100,        // Ember Meter cap; full meter unlocks the special move
  emberOnHit: 9,        // Ember gained by the attacker on a clean hit
  emberOnHurt: 6,       // Ember gained by the defender when hit
  emberOnBlock: 3,      // Ember gained by the defender when blocking a hit
  emberOnTaunt: 22,     // Ember gained by a completed Lantern Taunt
  emberOrb: 30,         // Ember gained by catching a lantern Ember Orb
  lastEmberHp: 25,      // below this health, Ember builds twice as fast
  tauntFrames: 42,      // how long a taunt leaves you standing open
  perfectGuardWindow: 6, // a block raised this many frames before a hit lands is a Perfect Guard
  perfectGuardEmber: 12, // Ember a Perfect Guard pays the defender
  overdriveDamageMult: 1.5, // Ember Overdrive: a full-meter special below 25 HP hits this much harder
  splashFrames: 50,        // how long a move splash holds the fight (≈0.8 s)
  splashOverdriveFrames: 70, // Overdrive splashes hold longer
  blessingRange: 130,      // Lantern's Blessing: stand this close to an unbroken lantern…
  blessingEvery: 30,       // …and gain Ember this often (frames)…
  blessingEmber: 1,        // …this much Ember per tick
  koSlowFrames: 70,     // slow-motion beat after a KO before the winner screen
  roundIntroFrames: 95, // "ROUND 1 — FIGHT!" banner length
};

export const PALETTE = {
  skyTop: '#1e2a5e',    // deep night blue at the top of the court
  skyMid: '#6a4a8a',    // festival purple
  skyLow: '#ff9e45',    // bright orange horizon where the sun has just set
  floorTop: '#9a7b52',  // tan LEGO baseplate
  floorBottom: '#6a4a30',
  floorLine: '#e8b64c',
  gongGold: '#e8b64c',
  gongRed: '#a83232',
  lanternGlow: '#ffb347',
  crowd: '#1c1024',     // dark terrace rail behind the minifig crowd
  hudBack: '#120a18',
  hudFrame: '#e8b64c',
  p1Health: '#ff7847',
  p2Health: '#4fd8e8',
  ember: '#ffb347',
  emberFull: '#ffe066',
  textCream: '#fff3d6',
  textDim: '#d9b8a3',
  spark: '#ffe066',
};

// Move splash art: which cinematic image plays when a signature move lands.
// Keys are "<fighter id>-<move id>"; the files live in game/ beside index.html.
export const SPLASH_ART = {
  'bara-special': 'bara-forge-slam',
  'bara-launcher': 'bara-ember-uppercut',
  'kirana-special': 'kirana-moon-spiral',
  'kirana-heavy': 'kirana-crescent-kick',
};

// A fighter's palette: LEGO minifigure colours — bright brick torsos,
// yellow faces, dark legs and boots — so the two are told apart at a glance.
export const FIGHTER_COLORS = {
  bara: {
    skin: '#ffd23d',    // classic minifigure yellow
    cloth: '#e8481f',   // bright red-orange smith's apron
    clothDark: '#7a3a1a', // dark brown legs
    boot: '#3a2418',    // dark brown boots
    trim: '#ffb347',    // gold trim and studs
    hair: '#ff7847',    // flame-orange topknot
    accent: '#ff7847',
  },
  kirana: {
    skin: '#ffd23d',    // classic minifigure yellow
    cloth: '#2f6fd0',   // bright blue dancer's dress
    clothDark: '#1a2a5e', // dark navy legs
    boot: '#12203f',    // dark navy boots
    trim: '#bfe8ff',    // pale blue trim and studs
    hair: '#1a1a2a',    // long black hair
    accent: '#4fd8e8',
  },
};
