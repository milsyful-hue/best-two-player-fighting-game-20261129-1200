// moves.js — how a hit works: starting a move, the active hitbox, landing it.
// One job: attack resolution. No drawing, no round logic lives here.

import { FIGHT } from './config.js';
import { addEmber, emberGain } from './fighters.js';

// Begin a move. Returns false when the fighter cannot act (busy, airborne for
// ground-only moves, or the special without a full Ember Meter).
export function startMove(fighter, move) {
  if (!move) return false;
  if (fighter.state === 'attack' || fighter.state === 'hitstun' || fighter.state === 'blockstun'
    || fighter.state === 'taunt' || fighter.state === 'ko') return false;
  if (move.needsEmber && fighter.ember < move.needsEmber) return false;
  if (!fighter.onGround && move.id !== 'jab') return false; // only the jab works in the air
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.move = move;
  fighter.moveT = 0;
  fighter.moveHitLanded = false;
  fighter.vx = 0;
  // Ember Overdrive: a special thrown below 25 HP with a full meter hits
  // half as hard again. The flag is spent when the move ends.
  fighter.overdrive = move.id === 'special' && fighter.hp <= FIGHT.lastEmberHp;
  if (move.id === 'special') fighter.ember = 0; // the special spends the whole meter
  return true;
}

// Is this move in its active (hitting) frames right now?
export function moveIsActive(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return false;
  const m = fighter.move;
  return fighter.moveT >= m.startup && fighter.moveT < m.startup + m.active;
}

// The attack's hitbox in world coordinates: a box in front of the fist/foot.
export function moveHitbox(fighter) {
  const m = fighter.move;
  const reach = m.reach;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const x0 = fighter.facing === 1 ? front : front - reach;
  const top = fighter.y - fighter.def.height + (fighter.def.height - m.height) / 2
    + (m.arc === -1 ? -14 : 0); // uppercuts rise
  return { x: x0, y: top, w: reach, h: m.height };
}

// The defender's body box.
export function bodyBox(fighter) {
  return {
    x: fighter.x - fighter.def.width / 2,
    y: fighter.y - fighter.def.height,
    w: fighter.def.width,
    h: fighter.def.height,
  };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Resolve one attack frame against the defender. Returns 'hit' | 'blocked' |
// 'perfect' | 'whiff' | null (not active, or already landed this swing).
// `onEvent` is called with a small event object the game loop turns into sparks,
// hit-stop, screen shake and sound-free flashes.
export function resolveAttack(attacker, defender, onEvent) {
  if (!moveIsActive(attacker) || attacker.moveHitLanded) return null;
  const hitbox = moveHitbox(attacker);
  if (!boxesOverlap(hitbox, bodyBox(defender))) return 'whiff';

  const move = attacker.move;
  attacker.moveHitLanded = true;
  const defenderBlocking = defender.state === 'block' || defender.blocking;

  if (defenderBlocking && defender.onGround) {
    // Perfect Guard — the block went up in the last few frames before the
    // hit landed: no chip damage, a burst of Ember for the defender, and
    // the attacker gains nothing. The defender stays in block and can act.
    if (defender.state === 'block' && defender.stateT <= FIGHT.perfectGuardWindow) {
      addEmber(defender, emberGain(defender, FIGHT.perfectGuardEmber));
      onEvent({ type: 'perfect', x: hitbox.x + (attacker.facing === 1 ? hitbox.w : 0),
        y: hitbox.y + hitbox.h / 2, move, attacker, defender });
      return 'perfect';
    }
    const chip = Math.max(1, Math.round(move.damage * FIGHT.blockChip));
    defender.hp = Math.max(0, defender.hp - chip);
    defender.state = 'blockstun';
    defender.stateT = 0;
    defender.vx = attacker.facing * 2;
    addEmber(defender, emberGain(defender, FIGHT.emberOnBlock));
    addEmber(attacker, emberGain(attacker, 3));
    onEvent({ type: 'blocked', x: hitbox.x + (attacker.facing === 1 ? hitbox.w : 0),
      y: hitbox.y + hitbox.h / 2, move, attacker, defender });
    return 'blocked';
  }

  // Ember Overdrive: a full-meter special thrown below 25 HP hits half as
  // hard again. Chip damage on a blocked special stays at the base value.
  const dmg = Math.round(move.damage * (attacker.overdrive && move.id === 'special' ? FIGHT.overdriveDamageMult : 1));
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.state = 'hitstun';
  defender.stateT = 0;
  defender.flashT = 6;
  defender.vx = attacker.facing * move.knockback;
  if (move.launch && defender.onGround) {
    defender.vy = -move.launch;
    defender.onGround = false;
  }
  addEmber(attacker, emberGain(attacker, move.ember));
  addEmber(defender, emberGain(defender, FIGHT.emberOnHurt));
  onEvent({ type: 'hit', x: hitbox.x + (attacker.facing === 1 ? hitbox.w : 0),
    y: hitbox.y + hitbox.h / 2, move, attacker, defender, damage: dmg });
  return 'hit';
}

// Advance a fighter's move clock; when the move ends, return to idle.
export function advanceMove(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return;
  fighter.moveT += 1;
  const m = fighter.move;
  if (fighter.moveT >= m.startup + m.active + m.recovery) {
    fighter.state = 'idle';
    fighter.stateT = 0;
    fighter.move = null;
    fighter.moveT = 0;
    fighter.overdrive = false;
  }
}
