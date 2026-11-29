// render.js — everything the player sees: fighters, health bars, Ember Meters,
// banners, the title screen and the KO screen. One job: draw the current state.

import { ARENA, FIGHT, PALETTE, FIGHTER_COLORS } from './config.js';
import { canUseSpecial } from './fighters.js';

// ---- fighter drawing ----
// Each fighter is drawn from simple shapes so the two silhouettes read at a
// glance: Bara is broad with a smith's apron and heavy fists; Kirana is slim
// with a long ribbon and a dancer's sash.

function limb(ctx, x, y, len, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(-width / 2, 0, width, len);
  ctx.restore();
}

function drawFighter(ctx, f, time) {
  const c = FIGHTER_COLORS[f.def.colors];
  const dir = f.facing;
  const x = f.x;
  const feetY = f.y;
  const h = f.def.height;
  const bob = f.state === 'idle' ? Math.sin(time * 0.09 + (f.def.id === 'bara' ? 0 : 2)) * 2 : 0;
  const hipY = feetY - h * 0.52 + bob;
  const shoulderY = feetY - h * 0.82 + bob;
  const headY = feetY - h * 0.94 + bob;
  const wide = f.def.id === 'bara';

  ctx.save();

  // KO: lying flat on the stones, head resting on the body.
  if (f.state === 'ko') {
    ctx.translate(x, feetY - 14);
    ctx.rotate(dir * 0.05);
    ctx.fillStyle = c.clothDark;
    ctx.fillRect(-h * 0.42, -13, h * 0.84, 26);
    ctx.fillStyle = c.cloth;
    ctx.fillRect(-h * 0.42, -13, h * 0.84, 10);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(dir * (h * 0.42 + 8), -2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(dir * (h * 0.42 + 8) - dir * 3, -8, 12, Math.PI * 0.6, Math.PI * 1.7);
    ctx.fill();
    ctx.restore();
    return;
  }

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feetY + 4, wide ? 42 : 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = f.flashT > 0;
  const coat = flash ? '#ffffff' : c.cloth;
  const dark = flash ? '#ffe9c9' : c.clothDark;
  const skin = flash ? '#ffffff' : c.skin;

  // legs: stance, walk cycle, jump tuck, or sweep extension
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legSpread = f.state === 'attack' && f.move && f.move.id === 'launcher' ? 26 : 12;
  limb(ctx, x - 6, hipY, h * 0.5, wide ? 15 : 11, 0.22 + walkSwing * 0.02, dark);
  limb(ctx, x + 6, hipY, h * 0.5, wide ? 15 : 11, -0.22 - walkSwing * 0.02, dark);
  if (f.state === 'attack' && f.move && f.move.id === 'heavy' && f.def.id === 'kirana') {
    // Crescent Kick: the leg extends far forward
    const ext = Math.min(1, f.moveT / 4);
    limb(ctx, x, hipY, 62 + ext * 46, 12, -dir * (Math.PI / 2 - 0.35), skin);
  }
  if (f.state === 'attack' && f.move && f.move.id === 'launcher' && f.def.id === 'kirana') {
    // Spiral Sweep: low leg sweep
    limb(ctx, x, hipY, 96, 11, -dir * (Math.PI / 2 - 0.12), dark);
  }

  // torso: apron for Bara, sash for Kirana
  ctx.fillStyle = coat;
  ctx.beginPath();
  if (wide) {
    ctx.moveTo(x - 24, hipY + 4);
    ctx.lineTo(x - 27, shoulderY);
    ctx.lineTo(x + 27, shoulderY);
    ctx.lineTo(x + 24, hipY + 4);
  } else {
    ctx.moveTo(x - 15, hipY + 4);
    ctx.lineTo(x - 17, shoulderY);
    ctx.lineTo(x + 17, shoulderY);
    ctx.lineTo(x + 15, hipY + 4);
  }
  ctx.closePath();
  ctx.fill();
  // trim line
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 22, shoulderY + 8);
  ctx.lineTo(x + 22, shoulderY + 8);
  ctx.stroke();
  // Kirana's ribbon trails behind her, low and drooping
  if (f.def.id === 'kirana') {
    const wave = Math.sin(time * 0.14 + f.x * 0.01) * 8;
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - dir * 14, shoulderY + 22);
    ctx.quadraticCurveTo(x - dir * 44, shoulderY + 30 + wave, x - dir * 66, shoulderY + 46 - wave);
    ctx.stroke();
  }

  // arms: pose depends on state
  const armLen = wide ? h * 0.28 : h * 0.26;
  if (f.state === 'block') {
    // both forearms crossed in front
    limb(ctx, x + dir * 10, shoulderY + 6, armLen, 11, -dir * 1.15, skin);
    limb(ctx, x + dir * 6, shoulderY + 12, armLen, 11, -dir * 0.75, coat);
    ctx.fillStyle = 'rgba(255,224,102,0.85)';
    ctx.beginPath();
    ctx.arc(x + dir * 34, shoulderY + 16, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.move) {
    const m = f.move;
    const active = f.moveT >= m.startup && f.moveT < m.startup + m.active;
    const ext = active ? 1 : Math.max(0.25, f.moveT / Math.max(1, m.startup));
    if (m.id === 'launcher') {
      // rising uppercut / sweep arm
      limb(ctx, x + dir * 8, shoulderY, armLen + ext * 26, 13, -dir * 2.36, skin);
    } else if (m.id === 'special') {
      // both arms slam down together
      limb(ctx, x + dir * 10, shoulderY, armLen + ext * 30, 15, -dir * 0.85, skin);
      limb(ctx, x + dir * 2, shoulderY, armLen + ext * 30, 15, -dir * 0.6, coat);
    } else {
      // straight punch / flick
      limb(ctx, x + dir * 10, shoulderY + 4, armLen + ext * (m.reach * 0.42), 12, -dir * (Math.PI / 2 - 0.08), skin);
      limb(ctx, x - dir * 8, shoulderY + 8, armLen * 0.8, 11, -dir * 0.9, coat);
    }
    // fist glow on special
    if (m.id === 'special' && active) {
      ctx.fillStyle = 'rgba(255,224,102,0.9)';
      ctx.beginPath();
      ctx.arc(x + dir * (armLen + 40), shoulderY + 30, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'taunt') {
    // one arm raised, beckoning
    limb(ctx, x + dir * 12, shoulderY, armLen, 11, -dir * 2.2, skin);
    limb(ctx, x - dir * 10, shoulderY + 6, armLen, 11, -dir * 0.4, coat);
  } else if (f.state === 'win') {
    // both arms raised high in a wide V, clear of the head
    limb(ctx, x - 18, shoulderY + 4, armLen + 16, 11, 2.05, skin);
    limb(ctx, x + 18, shoulderY + 4, armLen + 16, 11, -2.05, skin);
  } else {
    // guard: fists up in front of the chin
    const guardBob = f.state === 'hitstun' ? 8 : Math.sin(time * 0.11) * 3;
    limb(ctx, x + dir * 12, shoulderY + 2, armLen * 0.85, 11, -dir * 2.3 + guardBob * 0.01, skin);
    limb(ctx, x + dir * 4, shoulderY + 8, armLen * 0.8, 11, -dir * 1.9, coat);
  }

  // head + hair
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x + dir * 3, headY, wide ? 15 : 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  if (wide) {
    // tied-back topknot
    ctx.beginPath();
    ctx.arc(x + dir * 3 - dir * 3, headY - 7, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 4, headY - 24, 8, 10);
  } else {
    // long hair flowing back
    ctx.beginPath();
    ctx.arc(x + dir * 2, headY - 6, 12, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(x - dir * 14, headY - 8, 10, 26);
  }
  // eyes
  ctx.fillStyle = '#1a0d12';
  ctx.fillRect(x + dir * 7, headY - 2, 4, 4);
  // headband
  ctx.fillStyle = c.accent;
  ctx.fillRect(x - 13, headY - 9, 26, 4);

  // Last Ember glow: a fighter under 25 health burns brighter
  if (f.hp <= FIGHT.lastEmberHp && f.state !== 'ko') {
    const pulse = 0.25 + Math.sin(time * 0.2) * 0.12;
    ctx.fillStyle = `rgba(255,120,71,${pulse})`;
    ctx.beginPath();
    ctx.ellipse(x, feetY - h / 2, 46, h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ---- hit sparks ----

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const life = 1 - s.t / s.max;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = life;
    if (s.kind === 'hit') {
      ctx.fillStyle = PALETTE.spark;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = (i % 2 === 0 ? 40 : 14) * life + 6;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 11 * life + 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'block') {
      ctx.strokeStyle = '#bfe8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * life + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.kind === 'special') {
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = (i % 2 === 0 ? 44 : 14) * life + 6;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (s.kind === 'orb') {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(0, 0, 12 * life + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----

function drawBar(ctx, x, y, w, h, frac, color, frame) {
  ctx.fillStyle = PALETTE.hudBack;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.strokeStyle = frame;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a1020';
  ctx.fillRect(x, y, w, h);
  if (frac > 0) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h * 0.35);
  }
}

function drawMedals(ctx, x, y, count, align) {
  for (let i = 0; i < 2; i++) {
    const mx = align === 'left' ? x + i * 30 : x - i * 30;
    ctx.beginPath();
    ctx.arc(mx, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < count ? PALETTE.gongGold : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudFrame;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i < count) {
      ctx.fillStyle = '#5a3a10';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', mx, y + 1);
    }
  }
}

export function drawHud(ctx, game) {
  const { p1, p2 } = game;
  const top = 26;
  const barW = 470;
  const barH = 24;

  // names
  ctx.font = 'bold 26px sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.textCream;
  ctx.fillText('BARA', 40, top + 2);
  ctx.textAlign = 'right';
  ctx.fillText('KIRANA', ARENA.width - 40, top + 2);

  // health bars (P1 drains right-to-left from the centre, P2 the mirror)
  drawBar(ctx, 40, top + 12, barW, barH, p1.hp / FIGHT.maxHealth, PALETTE.p1Health, PALETTE.hudFrame);
  drawBar(ctx, ARENA.width - 40 - barW, top + 12, barW, barH, p2.hp / FIGHT.maxHealth, PALETTE.p2Health, PALETTE.hudFrame);

  // Ember Meters under the health bars, label tucked to the side of the bar
  const emberY = top + 44;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = canUseSpecial(p1) ? PALETTE.emberFull : PALETTE.textDim;
  ctx.fillText(canUseSpecial(p1) ? 'EMBER READY!' : 'EMBER', 40, emberY + 10);
  drawBar(ctx, 150, emberY, 220, 10, p1.ember / FIGHT.maxEmber,
    canUseSpecial(p1) ? PALETTE.emberFull : PALETTE.ember, '#8a6a2a');
  ctx.textAlign = 'right';
  ctx.fillStyle = canUseSpecial(p2) ? PALETTE.emberFull : PALETTE.textDim;
  ctx.fillText(canUseSpecial(p2) ? 'EMBER READY!' : 'EMBER', ARENA.width - 40 - 220 - 14, emberY + 10);
  drawBar(ctx, ARENA.width - 40 - 220, emberY, 220, 10, p2.ember / FIGHT.maxEmber,
    canUseSpecial(p2) ? PALETTE.emberFull : PALETTE.ember, '#8a6a2a');

  // round medals on their own row, clear of the bars
  drawMedals(ctx, 56, top + 76, p1.roundsWon, 'left');
  drawMedals(ctx, ARENA.width - 56, top + 76, p2.roundsWon, 'right');

  // timer in the middle
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath();
  ctx.arc(ARENA.width / 2, top + 30, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudFrame;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = game.timer <= 10 && game.phase === 'fight' ? '#ff5a3c' : PALETTE.textCream;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(game.timer)), ARENA.width / 2, top + 32);
  ctx.textBaseline = 'alphabetic';

  // round label, clear below the timer (hidden on the winner screen, where
  // the score line already says the result)
  if (game.phase !== 'matchEnd') {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('ROUND ' + game.round, ARENA.width / 2, top + 96);
  }

  // taunt hint while a fighter taunts
  for (const f of [p1, p2]) {
    if (f.state === 'taunt') {
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAUNT! +EMBER — OPEN!', f.x, f.y - f.def.height - 18);
    }
  }
}

// ---- banners and screens ----

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,8,20,0.72)';
  ctx.fillRect(0, 250, ARENA.width, 150);
  ctx.strokeStyle = PALETTE.hudFrame;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 250);
  ctx.lineTo(ARENA.width, 250);
  ctx.moveTo(0, 400);
  ctx.lineTo(ARENA.width, 400);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = color || PALETTE.textCream;
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText(text, ARENA.width / 2, 336);
  if (sub) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(sub, ARENA.width / 2, 378);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, time) {
  // dim the stage behind the title
  ctx.fillStyle = 'rgba(12,6,18,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  // game name
  ctx.fillStyle = PALETTE.emberFull;
  ctx.font = 'bold 96px sans-serif';
  ctx.fillText('EMBERFIST', ARENA.width / 2, 168);
  ctx.fillStyle = PALETTE.textCream;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— Duel at the Lantern Court —', ARENA.width / 2, 214);
  // story hook
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'italic 21px sans-serif';
  ctx.fillText('The last lantern of the Ember Festival burns out at midnight.', ARENA.width / 2, 258);
  ctx.fillText('Bara and Kirana fight for the right to light it.', ARENA.width / 2, 288);

  // the two fighters, facing each other, names BELOW their feet so no text
  // ever crosses a body
  const left = { x: 330, y: ARENA.floorY - 80 };
  const right = { x: 950, y: ARENA.floorY - 80 };
  drawFighter(ctx, { ...game.p1, x: left.x, y: left.y, facing: 1, state: 'idle' }, time);
  drawFighter(ctx, { ...game.p2, x: right.x, y: right.y, facing: -1, state: 'idle' }, time + 40);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = PALETTE.p1Health;
  ctx.fillText('BARA', left.x, 556);
  ctx.fillStyle = PALETTE.p2Health;
  ctx.fillText('KIRANA', right.x, 556);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = PALETTE.textCream;
  ctx.fillText('the Ember Smith — heavy fists', left.x, 584);
  ctx.fillText('the Moon Dancer — long kicks', right.x, 584);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'italic 17px sans-serif';
  ctx.fillText('“The forge never cools.”', left.x, 610);
  ctx.fillText('“Watch the ribbon, not the foot.”', right.x, 610);

  // controls
  ctx.fillStyle = PALETTE.textCream;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G hook · V uppercut · B special · T taunt', ARENA.width / 2, 652);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; sweep · P special · O taunt', ARENA.width / 2, 678);

  // start prompt, blinking
  if (Math.floor(time / 30) % 2 === 0) {
    ctx.fillStyle = PALETTE.emberFull;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('CLICK OR PRESS ANY KEY TO FIGHT', ARENA.width / 2, 710);
  }
}

export function drawWinner(ctx, game) {
  const winner = game.winner;
  const loser = winner === game.p1 ? game.p2 : game.p1;
  ctx.fillStyle = 'rgba(12,6,18,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // the winner raises both arms at centre stage; the loser lies flat beside
  drawFighter(ctx, { ...winner, x: 560, y: ARENA.floorY - 30, facing: 1, state: 'win' }, game.time);
  drawFighter(ctx, { ...loser, x: 860, y: ARENA.floorY - 10, facing: -1, state: 'ko' }, game.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a3c';
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText('K.O.!', ARENA.width / 2, 150);
  ctx.fillStyle = PALETTE.emberFull;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(winner.def.name + ' WINS', ARENA.width / 2, 232);
  ctx.fillStyle = PALETTE.textCream;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(winner.def.introLine, ARENA.width / 2, 276);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '20px sans-serif';
  ctx.fillText(`${winner.def.name} takes the match ${winner.roundsWon} — ${loser.roundsWon} · ${loser.def.name} bows out`, ARENA.width / 2, 316);
  ctx.fillStyle = PALETTE.textCream;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to fight again', ARENA.width / 2, 660);
}

// Draw one frame of the whole game.
export function renderGame(ctx, game) {
  const { drawStage } = game.stageModule;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx, game.stage);
  // The title and winner screens draw their own fighters (posed, centred),
  // so the live fighters are only drawn during play.
  if (game.phase !== 'title' && game.phase !== 'matchEnd') {
    drawFighter(ctx, game.p1, game.time);
    drawFighter(ctx, game.p2, game.time);
  }
  drawSparks(ctx, game.sparks);
  ctx.restore();

  if (game.phase !== 'title') drawHud(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game, game.time);
  if (game.phase === 'intro') {
    drawBanner(ctx, 'ROUND ' + game.round, game.round === 1
      ? 'Bara vs Kirana — first to 2 rounds'
      : 'First to 2 rounds takes the lantern', PALETTE.textCream);
  }
  if (game.phase === 'fight' && game.fightBannerT > 0) {
    drawBanner(ctx, 'FIGHT!', '', PALETTE.emberFull);
  }
  if (game.phase === 'roundEnd') drawBanner(ctx, 'K.O.!', game.roundEndText, '#ff5a3c');
  if (game.phase === 'matchEnd') drawWinner(ctx, game);
  if (game.phase === 'paused') {
    drawBanner(ctx, 'PAUSED', 'Press P to resume', PALETTE.textCream);
  }
}
