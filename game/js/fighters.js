// fighters.js — who fights: the two fighters' names, stories, bodies and move lists.
// One job: define Bara and Kirana. No drawing, no physics, no input lives here.

import { ARENA, FIGHT } from './config.js';

// Every move: startup / active / recovery frames, reach in px, damage, knockback,
// hit-stun, and how much Ember the attacker gains. Reach and recovery differ
// per move on purpose — that is the match-up the player learns.
export const BARA_MOVES = {
  jab: {
    id: 'jab', name: 'Forge Jab', key: 'light',
    startup: 5, active: 4, recovery: 10, reach: 78, damage: 6,
    knockback: 3, hitstun: 12, ember: 9, height: 46, arc: 0,
  },
  heavy: {
    id: 'heavy', name: 'Anvil Hook', key: 'heavy',
    startup: 11, active: 5, recovery: 18, reach: 96, damage: 11,
    knockback: 7, hitstun: 16, ember: 12, height: 52, arc: 0,
  },
  launcher: {
    id: 'launcher', name: 'Ember Uppercut', key: 'launcher',
    startup: 16, active: 6, recovery: 24, reach: 84, damage: 15,
    knockback: 9, hitstun: 20, ember: 15, height: 58, arc: -1, launch: 11,
  },
  special: {
    id: 'special', name: 'Forge Slam', key: 'special',
    startup: 14, active: 8, recovery: 30, reach: 138, damage: 24,
    knockback: 16, hitstun: 26, ember: 0, height: 64, arc: 0, needsEmber: 100,
  },
};

export const KIRANA_MOVES = {
  jab: {
    id: 'jab', name: 'Moon Flick', key: 'light',
    startup: 4, active: 3, recovery: 8, reach: 82, damage: 5,
    knockback: 2, hitstun: 11, ember: 9, height: 44, arc: 0,
  },
  heavy: {
    id: 'heavy', name: 'Crescent Kick', key: 'heavy',
    startup: 9, active: 5, recovery: 15, reach: 128, damage: 10,
    knockback: 6, hitstun: 15, ember: 12, height: 48, arc: 0,
  },
  launcher: {
    id: 'launcher', name: 'Spiral Sweep', key: 'launcher',
    startup: 13, active: 6, recovery: 20, reach: 116, damage: 13,
    knockback: 8, hitstun: 19, ember: 15, height: 40, arc: 0, launch: 9,
  },
  special: {
    id: 'special', name: 'Moon Spiral', key: 'special',
    startup: 12, active: 10, recovery: 26, reach: 156, damage: 22,
    knockback: 14, hitstun: 24, ember: 0, height: 60, arc: 0, needsEmber: 100,
  },
};

export const FIGHTER_DEFS = {
  bara: {
    id: 'bara',
    name: 'BARA',
    epithet: 'the Ember Smith',
    story: 'He forged every lantern in the court — and he will not let the last one go dark.',
    colors: 'bara',
    width: 74,          // body width for push-apart and hit tests
    height: 168,        // standing height in px
    walkSpeed: 4.0,     // a touch slower: he is the heavy one
    jumpVelocity: -18,
    moves: BARA_MOVES,
    introLine: '“The forge never cools.”',
  },
  kirana: {
    id: 'kirana',
    name: 'KIRANA',
    epithet: 'the Moon Dancer',
    story: 'She dances between the lanterns and strikes from the dark side of the moon.',
    colors: 'kirana',
    width: 66,
    height: 158,
    walkSpeed: 5.0,     // a touch faster: she is the quick one
    jumpVelocity: -20,
    moves: KIRANA_MOVES,
    introLine: '“Watch the ribbon, not the foot.”',
  },
};

// Build a live fighter from a definition: position, health, Ember Meter, state.
export function makeFighter(defId, x, facing) {
  const def = FIGHTER_DEFS[defId];
  return {
    def,
    x,
    y: ARENA.floorY,    // feet y; y < floorY while airborne
    vx: 0,
    vy: 0,
    facing,             // 1 faces right, -1 faces left
    hp: FIGHT.maxHealth,
    ember: 0,
    roundsWon: 0,
    state: 'idle',      // idle | walk | jump | attack | block | hitstun | blockstun | taunt | ko | win
    stateT: 0,          // frames spent in the current state
    move: null,         // current move definition while attacking
    moveT: 0,           // frames spent in the current move
    moveHitLanded: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,       // walk-cycle animation phase
    flashT: 0,          // white flash frames after being hit
    overdrive: false,   // true while an Ember Overdrive special is in flight
    koT: 0,
  };
}

// The Last Ember comeback system: under 25 health, Ember builds twice as fast.
export function emberGain(fighter, base) {
  const mult = fighter.hp <= FIGHT.lastEmberHp ? 2 : 1;
  return base * mult;
}

export function addEmber(fighter, amount) {
  fighter.ember = Math.max(0, Math.min(FIGHT.maxEmber, fighter.ember + amount));
}

export function canUseSpecial(fighter) {
  return fighter.ember >= FIGHT.maxEmber;
}
