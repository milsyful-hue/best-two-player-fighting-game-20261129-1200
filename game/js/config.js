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
  koSlowFrames: 70,     // slow-motion beat after a KO before the winner screen
  roundIntroFrames: 95, // "ROUND 1 — FIGHT!" banner length
};

export const PALETTE = {
  skyTop: '#1b1033',
  skyMid: '#3b1d4e',
  skyLow: '#7a2f45',
  floorTop: '#4a2c3d',
  floorBottom: '#241423',
  floorLine: '#c98a4b',
  gongGold: '#e8b64c',
  gongRed: '#a83232',
  lanternGlow: '#ffb347',
  crowd: '#160d1f',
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

// A fighter's palette: two silhouettes the eye can tell apart at a glance.
export const FIGHTER_COLORS = {
  bara: {
    skin: '#c98a5a',
    cloth: '#d94f2b',   // ember-red smith's apron
    clothDark: '#8f2f16',
    trim: '#ffb347',
    hair: '#2a1608',
    accent: '#ff7847',
  },
  kirana: {
    skin: '#e8c39a',
    cloth: '#2fa8a0',   // moon-teal dancer's sash
    clothDark: '#14524e',
    trim: '#bfe8ff',
    hair: '#1c2a4a',
    accent: '#4fd8e8',
  },
};
