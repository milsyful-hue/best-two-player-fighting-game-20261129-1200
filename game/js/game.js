// game.js — the match itself: state machine, rounds, timer, hit-stop, physics.
// One job: run the fight. Drawing lives in render.js, hits in moves.js.

import { ARENA, FIGHT, SPLASH_ART } from './config.js';
import { makeFighter, addEmber, emberGain } from './fighters.js';
import { isSplashReady } from './render.js';
import { startMove, resolveAttack, advanceMove, bodyBox, boxesOverlap } from './moves.js';
import { makeStage, resetStageForRound, checkLanternBreak, updateOrbs, updateStage } from './stage.js';
import * as stageModule from './stage.js';

export function makeGame() {
  const game = {
    stageModule,
    stage: makeStage(),
    p1: makeFighter('bara', 440, 1),
    p2: makeFighter('kirana', 840, -1),
    phase: 'title',        // title | intro | fight | roundEnd | matchEnd | paused
    phaseT: 0,
    round: 1,
    timer: ARENA.roundTime,
    timerAcc: 0,
    time: 0,               // global frame counter for animation
    hitStop: 0,
    shake: 0,
    sparks: [],            // { x, y, t, max, kind, angle }
    splash: null,          // { key, name, fighter, overdrive, t, max } while a move cinematic plays
    fightBannerT: 0,
    roundEndText: '',
    winner: null,
    events: [],            // readable log for the play-test harness
  };
  return game;
}

function logEvent(game, text) {
  game.events.push({ frame: game.time, phase: game.phase, text });
  if (game.events.length > 400) game.events.shift();
}

export function startMatch(game) {
  game.p1 = makeFighter('bara', 440, 1);
  game.p2 = makeFighter('kirana', 840, -1);
  game.round = 1;
  game.winner = null;
  startRound(game);
}

function startRound(game) {
  resetStageForRound(game.stage);
  const p1Wins = game.p1.roundsWon;
  const p2Wins = game.p2.roundsWon;
  game.p1 = makeFighter('bara', 440, 1);
  game.p2 = makeFighter('kirana', 840, -1);
  game.p1.roundsWon = p1Wins;
  game.p2.roundsWon = p2Wins;
  game.timer = ARENA.roundTime;
  game.timerAcc = 0;
  game.sparks = [];
  game.splash = null;
  game.phase = 'intro';
  game.phaseT = 0;
  logEvent(game, `round ${game.round} begins`);
}

function endRound(game, winner, reason) {
  winner.roundsWon += 1;
  game.roundEndText = `${winner.def.name} takes round ${game.round} — ${reason}`;
  game.splash = null; // the K.O. banner takes over from any splash
  logEvent(game, game.roundEndText);
  const loser = winner === game.p1 ? game.p2 : game.p1;
  loser.state = 'ko';
  loser.stateT = 0;
  winner.state = 'win';
  winner.stateT = 0;
  game.phase = 'roundEnd';
  game.phaseT = 0;
  game.hitStop = FIGHT.koSlowFrames;
  if (winner.roundsWon >= ARENA.roundsToWin) {
    game.winner = winner;
  }
}

function addSpark(game, kind, x, y) {
  game.sparks.push({ x, y, t: 0, max: kind === 'special' ? 26 : 16, kind, angle: Math.random() * Math.PI * 2 });
}

function handleFightEvent(game, ev) {
  if (ev.type === 'hit') {
    game.hitStop = FIGHT.hitStopFrames;
    game.shake = ev.move.id === 'special' ? 14 : 6;
    addSpark(game, ev.move.id === 'special' ? 'special' : 'hit', ev.x, ev.y);
    if (ev.move.id === 'special' || ev.move.id === 'launcher') game.stage.gongRing = 40;
    if (ev.attacker.overdrive && ev.move.id === 'special') {
      logEvent(game, `EMBER OVERDRIVE! ${ev.attacker.def.name}'s ${ev.move.name} erupts for ${ev.damage}`);
    } else {
      logEvent(game, `${ev.attacker.def.name}'s ${ev.move.name} hits ${ev.defender.def.name} for ${ev.damage}`);
    }
    // Signature-move splash: the fight holds for a cinematic beat while the
    // move's art plays. Only when the art has actually loaded; otherwise the
    // hit plays out normally with sparks and hit-stop alone.
    const splashKey = SPLASH_ART[`${ev.attacker.def.id}-${ev.move.id}`];
    if (splashKey && isSplashReady(splashKey)) {
      game.splash = {
        key: splashKey,
        name: ev.move.name,
        fighter: ev.attacker.def.name,
        overdrive: !!ev.attacker.overdrive,
        t: 0,
        max: ev.attacker.overdrive ? FIGHT.splashOverdriveFrames : FIGHT.splashFrames,
      };
      logEvent(game, `${ev.attacker.def.name} unleashes ${ev.move.name}!`);
    }
  } else if (ev.type === 'blocked') {
    game.hitStop = 3;
    game.shake = 2;
    addSpark(game, 'block', ev.x, ev.y);
    logEvent(game, `${ev.defender.def.name} blocks ${ev.attacker.def.name}'s ${ev.move.name}`);
  } else if (ev.type === 'perfect') {
    game.hitStop = 3;
    game.shake = 2;
    addSpark(game, 'perfect', ev.x, ev.y);
    logEvent(game, `PERFECT GUARD! ${ev.defender.def.name} turns aside ${ev.attacker.def.name}'s ${ev.move.name} (+${FIGHT.perfectGuardEmber} Ember)`);
  }
}

// Keep the two bodies from overlapping: push them apart.
function separateFighters(a, b) {
  const minDist = (a.def.width + b.def.width) / 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(dx) < minDist && a.y > ARENA.floorY - 10 && b.y > ARENA.floorY - 10) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(ARENA.leftWall, a.x - dir * push);
    b.x = Math.min(ARENA.rightWall, b.x + dir * push);
  }
}

function updateFighterPhysics(f) {
  if (!f.onGround) {
    f.vy += ARENA.gravity;
    f.y += f.vy;
    if (f.y >= ARENA.floorY) {
      f.y = ARENA.floorY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  f.x += f.vx;
  // friction on the ground
  if (f.onGround) f.vx *= 0.72;
  else f.vx *= 0.96;
  if (Math.abs(f.vx) < 0.15) f.vx = 0;
  f.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, f.x));
  if (f.flashT > 0) f.flashT -= 1;
}

function updateFighter(game, f, foe, ctrl) {
  const busy = ['attack', 'hitstun', 'blockstun', 'taunt', 'ko', 'win'].includes(f.state);
  // face the opponent
  if (f.state !== 'ko' && f.state !== 'win') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
  // block: hold the block key while standing
  f.blocking = !busy && ctrl.block && f.onGround;
  if (f.blocking && f.state !== 'block') { f.state = 'block'; f.stateT = 0; }
  if (!f.blocking && f.state === 'block') { f.state = 'idle'; f.stateT = 0; }

  if (!busy && f.onGround && !f.blocking) {
    if (ctrl.left || ctrl.right) {
      const dir = ctrl.left ? -1 : 1;
      // walking backwards is slightly slower
      const speed = dir === -f.facing ? f.def.walkSpeed * 0.8 : f.def.walkSpeed;
      f.x += dir * speed;
      f.walkPhase += 0.35;
      if (f.state !== 'walk') { f.state = 'walk'; f.stateT = 0; }
    } else if (f.state === 'walk') {
      f.state = 'idle';
      f.stateT = 0;
    }
    if (ctrl.jump) {
      f.vy = f.def.jumpVelocity;
      f.onGround = false;
      f.state = 'jump';
      f.stateT = 0;
    }
  }

  if (!busy) {
    const moves = f.def.moves;
    if (ctrl.light) startMove(f, moves.jab);
    else if (ctrl.heavy) startMove(f, moves.heavy);
    else if (ctrl.launcher) startMove(f, moves.launcher);
    else if (ctrl.special) startMove(f, moves.special);
    else if (ctrl.taunt) {
      f.state = 'taunt';
      f.stateT = 0;
      logEvent(game, `${f.def.name} taunts — Lantern Taunt`);
    }
  }

  // state timers
  f.stateT += 1;
  if (f.state === 'attack') advanceMove(f);
  if (f.state === 'hitstun' && f.stateT >= hitstunOf(f)) {
    f.state = 'idle';
    f.stateT = 0;
  }
  if (f.state === 'blockstun' && f.stateT >= FIGHT.blockStun) {
    f.state = 'idle';
    f.stateT = 0;
  }
  if (f.state === 'taunt' && f.stateT >= FIGHT.tauntFrames) {
    addEmber(f, emberGain(f, FIGHT.emberOnTaunt));
    logEvent(game, `${f.def.name} finishes the taunt (+${FIGHT.emberOnTaunt} Ember)`);
    f.state = 'idle';
    f.stateT = 0;
  }
}

// Hit-stun length is stored on the defender when the hit lands.
function hitstunOf(f) {
  return f._hitstun ?? 12;
}

// One simulation step (60 fps). `controls` is { p1, p2 } from input.js.
export function stepGame(game, controls) {
  game.time += 1;
  updateStage(game.stage, 1);
  for (const s of game.sparks) s.t += 1;
  game.sparks = game.sparks.filter((s) => s.t < s.max);
  if (game.shake > 0) game.shake *= 0.82;
  if (game.shake < 0.4) game.shake = 0;

  if (game.phase === 'title' || game.phase === 'paused') return;
  if (game.phase === 'matchEnd') return;

  if (game.phase === 'intro') {
    game.phaseT += 1;
    if (game.phaseT >= FIGHT.roundIntroFrames) {
      game.phase = 'fight';
      game.phaseT = 0;
      game.fightBannerT = 40;
      logEvent(game, 'FIGHT!');
    }
    return;
  }

  if (game.phase === 'roundEnd') {
    game.phaseT += 1;
    // let the KO slow-motion beat play out, then advance
    if (game.hitStop > 0) { game.hitStop -= 1; return; }
    if (game.phaseT > 130) {
      if (game.winner) {
        game.phase = 'matchEnd';
        game.phaseT = 0;
        logEvent(game, `${game.winner.def.name} wins the match`);
      } else {
        game.round += 1;
        startRound(game);
      }
    }
    // fighters still settle on the ground during the beat
    updateFighterPhysics(game.p1);
    updateFighterPhysics(game.p2);
    return;
  }

  // ---- fight phase ----
  // Cinematic splash: the fight holds its breath while the move art plays.
  // The stage keeps animating and sparks keep burning; fighters, timer and
  // physics wait until the splash ends.
  if (game.splash) {
    game.splash.t += 1;
    if (game.splash.t >= game.splash.max) game.splash = null;
    return;
  }

  if (game.fightBannerT > 0) game.fightBannerT -= 1;

  // hit-stop freezes everything except the spark animation
  if (game.hitStop > 0) {
    game.hitStop -= 1;
    return;
  }

  // round timer
  game.timerAcc += 1;
  if (game.timerAcc >= 60) {
    game.timerAcc = 0;
    game.timer -= 1;
  }

  updateFighter(game, game.p1, game.p2, controls.p1);
  updateFighter(game, game.p2, game.p1, controls.p2);

  // attacks land
  const onEvent = (ev) => handleFightEvent(game, ev);
  if (game.p1.state === 'attack') {
    const r = resolveAttack(game.p1, game.p2, onEvent);
    if (r === 'hit') game.p2._hitstun = game.p1.move.hitstun;
  }
  if (game.p2.state === 'attack') {
    const r = resolveAttack(game.p2, game.p1, onEvent);
    if (r === 'hit') game.p1._hitstun = game.p2.move.hitstun;
  }

  updateFighterPhysics(game.p1);
  updateFighterPhysics(game.p2);
  separateFighters(game.p1, game.p2);

  // Lantern Break: a hard knockback into a hanging lantern shatters it
  for (const f of [game.p1, game.p2]) {
    const broken = checkLanternBreak(game.stage, f);
    if (broken) {
      logEvent(game, `Lantern Break! ${f.def.name} shatters a lantern — an Ember Orb drops`);
      addSpark(game, 'orb', broken.lantern.x, broken.lantern.y + 20);
    }
  }
  updateOrbs(game.stage, [game.p1, game.p2], ({ orb, fighter }) => {
    addEmber(fighter, emberGain(fighter, FIGHT.emberOrb));
    addSpark(game, 'orb', orb.x, orb.y);
    logEvent(game, `${fighter.def.name} catches an Ember Orb (+${FIGHT.emberOrb} Ember)`);
  });

  // Lantern's Blessing: standing close to an unbroken lantern slowly feeds
  // your Ember Meter — the court rewards holding your ground. A gold glint
  // marks each tick; nothing is logged, so the event log stays readable.
  if (game.time % FIGHT.blessingEvery === 0) {
    for (const f of [game.p1, game.p2]) {
      if (f.state === 'ko' || f.ember >= FIGHT.maxEmber) continue;
      for (const lantern of game.stage.lanterns) {
        if (!lantern.broken && Math.abs(f.x - lantern.x) < FIGHT.blessingRange) {
          addEmber(f, emberGain(f, FIGHT.blessingEmber));
          addSpark(game, 'orb', f.x, f.y - f.def.height - 12);
          break;
        }
      }
    }
  }

  // KO or time-up ends the round
  if (game.p1.hp <= 0 || game.p2.hp <= 0) {
    const winner = game.p1.hp > 0 ? game.p1 : game.p2;
    endRound(game, winner, 'K.O.');
  } else if (game.timer <= 0) {
    const winner = game.p1.hp === game.p2.hp
      ? (game.p1.ember >= game.p2.ember ? game.p1 : game.p2)
      : (game.p1.hp > game.p2.hp ? game.p1 : game.p2);
    endRound(game, winner, 'time — more health left');
  }
}

// Start a fresh match from the title screen.
export function pressStart(game) {
  if (game.phase === 'title' || game.phase === 'matchEnd') {
    startMatch(game);
    return true;
  }
  return false;
}
