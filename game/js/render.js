// render.js — everything the player sees: fighters, health bars, Ember Meters,
// banners, the title screen and the KO screen. One job: draw the current state.

import { ARENA, FIGHT, PALETTE, FIGHTER_COLORS, SPLASH_ART } from './config.js';
import { canUseSpecial } from './fighters.js';

// ---- static art ----
// The title art and the four signature-move splashes are plain files in
// game/ (no network): they load once, and the game falls back gracefully
// when any of them is missing — the drawn title and the spark effects
// still play, the cinematic just does not trigger.
const titleImage = new Image();
let titleImageReady = false;
titleImage.onload = () => { titleImageReady = true; };
titleImage.src = './title.webp';
export function isTitleReady() { return titleImageReady; }

const splashImages = {};
for (const key of Object.values(SPLASH_ART)) {
  const img = new Image();
  img.onload = () => { splashImages[key] = img; };
  img.src = `./splash-${key}.webp`;
}
export function isSplashReady(key) { return !!splashImages[key]; }

// ---- fighter drawing ----
// LEGO style: both fighters are blocky minifigures — bright brick torsos,
// yellow faces with a printed smile, studs on the head and shoulders, and
// a dark edge on every piece so each brick reads against the court.
// Poses, proportions and timing are unchanged, so every hitbox and move
// reads exactly as before; only the paint is brick.

const OUTLINE = 'rgba(24,12,24,0.65)';  // dark edge on every LEGO piece
const STUD_YELLOW = '#e8b64c';          // stud on top of the yellow head

// A LEGO piece: a filled rectangle with a dark edge.
function brick(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

// A stud: a small cylinder on top of a piece, with a lighter top edge.
function stud(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A brick limb: a rotated rectangle with a dark edge.
function limb(ctx, x, y, len, width, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(-width / 2, 0, width, len);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(-width / 2, 0, width, len);
  ctx.restore();
}

// The far end of a limb drawn from (x, y) with this length and angle.
function limbEnd(x, y, len, angle) {
  return { x: x - len * Math.sin(angle), y: y + len * Math.cos(angle) };
}

// A minifigure hand: a yellow circle with a dark edge, at a limb's far end.
function hand(ctx, x, y, len, angle, color) {
  const end = limbEnd(x, y, len, angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

// An arm: a brick limb with a yellow minifigure hand at the end.
function arm(ctx, x, y, len, width, angle, color, handColor) {
  limb(ctx, x, y, len, width, angle, color);
  hand(ctx, x, y, len, angle, handColor);
}

// A boot: a dark brick at the far end of an extended leg.
function boot(ctx, x, y, len, angle, color) {
  const end = limbEnd(x, y, len, angle);
  ctx.save();
  ctx.translate(end.x, end.y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(-8, -5, 16, 12);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(-8, -5, 16, 12);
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

  // KO: a minifigure lying flat on the stones — dark legs, a brick torso
  // with studs, a yellow head with X eyes.
  if (f.state === 'ko') {
    ctx.translate(x, feetY - 14);
    ctx.rotate(dir * 0.05);
    // legs, flat
    brick(ctx, -h * 0.42, -6, h * 0.42, 12, c.clothDark);
    // torso, flat, with two studs on top
    brick(ctx, -h * 0.10, -13, h * 0.34, 26, c.cloth);
    stud(ctx, -h * 0.10 + 8, -18, 9, 5, c.trim);
    stud(ctx, -h * 0.10 + 26, -18, 9, 5, c.trim);
    // head, yellow, with a stud and X eyes
    const hx = dir * (h * 0.42 + 8);
    ctx.fillStyle = c.skin;
    roundRect(ctx, hx - 12, -13, 24, 24, 6);
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    stud(ctx, hx - 5, -19, 10, 6, STUD_YELLOW);
    ctx.strokeStyle = '#1c1024';
    ctx.lineWidth = 2;
    for (const ex of [hx + dir * 1, hx + dir * 7]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3, -7);
      ctx.lineTo(ex + 3, -1);
      ctx.moveTo(ex + 3, -7);
      ctx.lineTo(ex - 3, -1);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ground shadow under the minifigure
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feetY + 4, wide ? 42 : 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // A hit flashes the whole minifigure white, so the impact reads even
  // on bright bricks; otherwise the body wears its own brick colours.
  const flash = f.flashT > 0;
  const coat = flash ? '#ffffff' : c.cloth;
  const dark = flash ? '#ffe9c9' : c.clothDark;
  const skin = flash ? '#ffffff' : c.skin;
  const hairC = flash ? '#ffffff' : c.hair;

  // legs: stance, walk cycle, jump tuck, or sweep extension — dark bricks
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legSpread = f.state === 'attack' && f.move && f.move.id === 'launcher' ? 26 : 12;
  limb(ctx, x - 6, hipY, h * 0.5, wide ? 15 : 11, 0.22 + walkSwing * 0.02, dark);
  limb(ctx, x + 6, hipY, h * 0.5, wide ? 15 : 11, -0.22 - walkSwing * 0.02, dark);
  if (f.state === 'attack' && f.move && f.move.id === 'heavy' && f.def.id === 'kirana') {
    // Crescent Kick: the leg extends far forward, boot brick at the end
    const ext = Math.min(1, f.moveT / 4);
    limb(ctx, x, hipY, 62 + ext * 46, 12, -dir * (Math.PI / 2 - 0.35), dark);
    boot(ctx, x, hipY, 62 + ext * 46, -dir * (Math.PI / 2 - 0.35), c.boot);
  }
  if (f.state === 'attack' && f.move && f.move.id === 'launcher' && f.def.id === 'kirana') {
    // Spiral Sweep: low leg sweep, boot brick at the end
    limb(ctx, x, hipY, 96, 11, -dir * (Math.PI / 2 - 0.12), dark);
    boot(ctx, x, hipY, 96, -dir * (Math.PI / 2 - 0.12), c.boot);
  }

  // torso: a brick — a coloured rectangle with a dark edge and two studs
  // on the shoulders, plus the fighter's print (apron for Bara, sash
  // and moon for Kirana)
  const tw = wide ? 27 : 17;
  brick(ctx, x - tw, shoulderY, tw * 2, hipY + 4 - shoulderY, coat);
  stud(ctx, x - tw + 4, shoulderY - 5, 9, 5, c.trim);
  stud(ctx, x + tw - 13, shoulderY - 5, 9, 5, c.trim);
  // trim line
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - tw + 4, shoulderY + 8);
  ctx.lineTo(x + tw - 4, shoulderY + 8);
  ctx.stroke();
  if (wide) {
    // Bara's apron: a darker front panel with a gold buckle
    const apX = dir === 1 ? x + 2 : x - 22;
    brick(ctx, apX, shoulderY + 12, 20, hipY - shoulderY - 10, dark);
    ctx.fillStyle = c.trim;
    ctx.fillRect(apX + 6, shoulderY + 22, 8, 8);
  } else {
    // Kirana's sash: a diagonal band across the chest, and a moon print
    ctx.save();
    ctx.translate(x, shoulderY + 20);
    ctx.rotate(0.5);
    ctx.fillStyle = c.trim;
    ctx.fillRect(-18, -4, 36, 8);
    ctx.restore();
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.arc(x + dir * 6, shoulderY + 30, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(x + dir * 8, shoulderY + 28, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kirana's ribbon trails behind her — three brick segments, low and drooping
  if (f.def.id === 'kirana') {
    const wave = Math.sin(time * 0.14 + f.x * 0.01) * 8;
    brick(ctx, x - dir * 30, shoulderY + 22, 16, 8, c.accent);
    brick(ctx, x - dir * 46, shoulderY + 30 + wave, 16, 8, c.accent);
    brick(ctx, x - dir * 62, shoulderY + 38 - wave, 16, 8, c.accent);
  }

  // arms: brick limbs with yellow minifigure hands — pose depends on state
  const armLen = wide ? h * 0.28 : h * 0.26;
  if (f.state === 'block') {
    // both forearms crossed in front
    arm(ctx, x + dir * 10, shoulderY + 6, armLen, 11, -dir * 1.15, coat, skin);
    arm(ctx, x + dir * 6, shoulderY + 12, armLen, 11, -dir * 0.75, coat, skin);
    ctx.fillStyle = 'rgba(255,224,102,0.85)';
    ctx.beginPath();
    ctx.arc(x + dir * 34, shoulderY + 16, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.move) {
    const m = f.move;
    const active = f.moveT >= m.startup && f.moveT < m.startup + m.active;
    const ext = active ? 1 : Math.max(0.25, f.moveT / Math.max(1, m.startup));
    if (m.id === 'launcher') {
      // rising uppercut / sweep arm, fist out
      arm(ctx, x + dir * 8, shoulderY, armLen + ext * 26, 13, -dir * 2.36, coat, skin);
    } else if (m.id === 'special') {
      // both arms slam down together
      arm(ctx, x + dir * 10, shoulderY, armLen + ext * 30, 15, -dir * 0.85, coat, skin);
      arm(ctx, x + dir * 2, shoulderY, armLen + ext * 30, 15, -dir * 0.6, coat, skin);
    } else {
      // straight punch / flick
      arm(ctx, x + dir * 10, shoulderY + 4, armLen + ext * (m.reach * 0.42), 12, -dir * (Math.PI / 2 - 0.08), coat, skin);
      arm(ctx, x - dir * 8, shoulderY + 8, armLen * 0.8, 11, -dir * 0.9, coat, skin);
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
    arm(ctx, x + dir * 12, shoulderY, armLen, 11, -dir * 2.2, coat, skin);
    arm(ctx, x - dir * 10, shoulderY + 6, armLen, 11, -dir * 0.4, coat, skin);
  } else if (f.state === 'win') {
    // both arms raised high in a wide V, clear of the head
    arm(ctx, x - 18, shoulderY + 4, armLen + 16, 11, 2.05, coat, skin);
    arm(ctx, x + 18, shoulderY + 4, armLen + 16, 11, -2.05, coat, skin);
  } else {
    // guard: fists up in front of the chin
    const guardBob = f.state === 'hitstun' ? 8 : Math.sin(time * 0.11) * 3;
    arm(ctx, x + dir * 12, shoulderY + 2, armLen * 0.85, 11, -dir * 2.3 + guardBob * 0.01, coat, skin);
    arm(ctx, x + dir * 4, shoulderY + 8, armLen * 0.8, 11, -dir * 1.9, coat, skin);
  }

  // head: a yellow minifigure face — the hair sits behind it, a stud on
  // top, two dot eyes and a printed smile on the front
  const hw = wide ? 26 : 24, hh = wide ? 24 : 22;
  const hx = x + dir * 3;
  if (wide) {
    // Bara's flame topknot, burning above the head
    ctx.fillStyle = hairC;
    ctx.beginPath();
    ctx.arc(hx - 6, headY - hh / 2 - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 2, headY - hh / 2 - 9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 9, headY - hh / 2 - 3, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Kirana's long hair flowing back behind the head
    ctx.fillStyle = hairC;
    ctx.beginPath();
    ctx.arc(hx, headY - 4, 13, Math.PI * 0.9, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(hx - dir * 14 - 4, headY - 8, 10, 26);
  }
  // the yellow face brick
  ctx.fillStyle = skin;
  roundRect(ctx, hx - hw / 2, headY - hh / 2, hw, hh, 6);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  // the stud the hair sits on
  stud(ctx, hx - 5, headY - hh / 2 - 6, 10, 6, flash ? '#ffffff' : STUD_YELLOW);
  if (wide) {
    // Bara's beard on the chin
    ctx.fillStyle = '#3a2418';
    roundRect(ctx, hx + dir * 2 - 7, headY + 5, 14, 8, 3);
    ctx.fill();
  } else {
    // Kirana's moon hairpin
    ctx.fillStyle = '#bfe8ff';
    ctx.fillRect(hx + dir * 6 - 2, headY - hh / 2 - 2, 4, 4);
  }
  // eyes: two black dots, and a smile
  ctx.fillStyle = '#1c1024';
  ctx.beginPath();
  ctx.arc(hx + dir * 1, headY - 1, 2.5, 0, Math.PI * 2);
  ctx.arc(hx + dir * 7, headY - 1, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1024';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hx + dir * 3, headY, 4.5, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // angry brows while attacking
  if (f.state === 'attack') {
    ctx.strokeStyle = '#1c1024';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + dir * 0, headY - 9);
    ctx.lineTo(hx + dir * 6, headY - 6);
    ctx.moveTo(hx + dir * 8, headY - 6);
    ctx.lineTo(hx + dir * 13, headY - 9);
    ctx.stroke();
  }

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
    } else if (s.kind === 'perfect') {
      // Perfect Guard: a gold ring, a blue core, and the label — upright
      // however the spark itself spun
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * life + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#bfe8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14 * life + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 6 * life + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(-s.angle);
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText('PERFECT GUARD!', 0, -42);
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

  // Ember Meters under the health bars, label tucked to the side of the bar.
  // A full meter below 25 health is an Ember Overdrive, so the label says so.
  const emberY = top + 44;
  const p1Label = canUseSpecial(p1) ? (p1.hp <= FIGHT.lastEmberHp ? 'OVERDRIVE READY!' : 'EMBER READY!') : 'EMBER';
  const p2Label = canUseSpecial(p2) ? (p2.hp <= FIGHT.lastEmberHp ? 'OVERDRIVE READY!' : 'EMBER READY!') : 'EMBER';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = canUseSpecial(p1) ? PALETTE.emberFull : PALETTE.textDim;
  ctx.fillText(p1Label, 40, emberY + 10);
  drawBar(ctx, 150, emberY, 220, 10, p1.ember / FIGHT.maxEmber,
    canUseSpecial(p1) ? PALETTE.emberFull : PALETTE.ember, '#8a6a2a');
  ctx.textAlign = 'right';
  ctx.fillStyle = canUseSpecial(p2) ? PALETTE.emberFull : PALETTE.textDim;
  ctx.fillText(p2Label, ARENA.width - 40 - 220 - 14, emberY + 10);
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

// ---- move splash ----
// A signature move landing freezes the fight for a cinematic beat while its
// art plays in a framed panel. The art carries its own move-name caption,
// so no banner is drawn under the panel — only an Ember Overdrive splash
// gets a tag. The HUD stays visible around the panel, dimmed. The splash
// fades in and out; a staged splash (max > 100) holds without fading, for
// screenshots.

export function drawSplash(ctx, game) {
  const s = game.splash;
  if (!s) return;
  const img = splashImages[s.key];
  const fadeIn = Math.min(1, s.t / 8);
  const fadeOut = s.max > 100 ? 1 : Math.max(0, Math.min(1, (s.max - s.t) / 10));
  const alpha = Math.min(fadeIn, fadeOut);
  ctx.save();
  ctx.globalAlpha = alpha;
  // dim the fight behind the art
  ctx.fillStyle = 'rgba(8,4,12,0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  if (img) {
    const pw = 1060, ph = 540, px = (ARENA.width - pw) / 2, py = 84;
    const scale = Math.min(pw / img.width, ph / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    const dx = px + (pw - dw) / 2, dy = py + (ph - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.strokeStyle = PALETTE.hudFrame;
    ctx.lineWidth = 4;
    ctx.strokeRect(dx - 4, dy - 4, dw + 8, dh + 8);
    // Overdrive splashes get a tag under the panel
    if (s.overdrive) {
      const tw = 360, th = 38, tx = (ARENA.width - tw) / 2, ty = py + ph + 12;
      ctx.fillStyle = 'rgba(12,6,18,0.85)';
      ctx.fillRect(tx, ty, tw, th);
      ctx.strokeStyle = PALETTE.hudFrame;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, ty, tw, th);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5a3c';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('EMBER OVERDRIVE!', ARENA.width / 2, ty + 27);
    }
  }
  ctx.restore();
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
  if (!titleImageReady) {
    // Fallback when the title art failed to load: the drawn title, same
    // words, same layout as before — the screen still works.
    ctx.fillStyle = 'rgba(12,6,18,0.55)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.emberFull;
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText('EMBERFIST', ARENA.width / 2, 168);
    ctx.fillStyle = PALETTE.textCream;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('— Duel at the Lantern Court —', ARENA.width / 2, 214);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 21px sans-serif';
    ctx.fillText('The last lantern of the Ember Festival burns out at midnight.', ARENA.width / 2, 258);
    ctx.fillText('Bara and Kirana fight for the right to light it.', ARENA.width / 2, 288);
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
    ctx.fillStyle = PALETTE.textCream;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G hook · V uppercut · B special · T taunt', ARENA.width / 2, 652);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; sweep · P special · O taunt', ARENA.width / 2, 678);
    if (Math.floor(time / 30) % 2 === 0) {
      ctx.fillStyle = PALETTE.emberFull;
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('CLICK OR PRESS ANY KEY TO FIGHT', ARENA.width / 2, 710);
    }
    return;
  }

  // The title art, cover-fit and anchored to the top (art is 1920x1280,
  // canvas 1280x720): the big EMBERFIST letters are never clipped at the
  // top, and the cropped bottom hides behind the menu band.
  const scale = Math.max(ARENA.width / titleImage.width, ARENA.height / titleImage.height);
  const dw = titleImage.width * scale, dh = titleImage.height * scale;
  ctx.drawImage(titleImage, (ARENA.width - dw) / 2, 0, dw, dh);

  // Bottom menu band so the text reads over the art.
  const band = ctx.createLinearGradient(0, 580, 0, ARENA.height);
  band.addColorStop(0, 'rgba(12,6,18,0)');
  band.addColorStop(1, 'rgba(12,6,18,0.88)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 580, ARENA.width, ARENA.height - 580);

  ctx.textAlign = 'center';
  // story hook
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'italic 17px sans-serif';
  ctx.fillText('The last lantern of the Ember Festival burns out at midnight — Bara and Kirana fight for the right to light it.', ARENA.width / 2, 612);
  // fighter names, one half each, in their own colours
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = PALETTE.p1Health;
  ctx.fillText('BARA — the Ember Smith, heavy fists', 320, 638);
  ctx.fillStyle = PALETTE.p2Health;
  ctx.fillText('KIRANA — the Moon Dancer, long kicks', 960, 638);
  // controls, one line
  ctx.fillStyle = PALETTE.textCream;
  ctx.font = '15px sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G hook · V uppercut · B special · T taunt  |  P2 — ←/→ move · ↑ jump · ↓ block · K jab · L kick · ; sweep · P special · O taunt', ARENA.width / 2, 662);
  // the newest system, named on the menu so players try it
  ctx.fillStyle = PALETTE.emberFull;
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText('Perfect Guard — block just as a hit lands: no chip damage, +12 Ember', ARENA.width / 2, 686);
  // start prompt, blinking
  if (Math.floor(time / 30) % 2 === 0) {
    ctx.fillStyle = PALETTE.emberFull;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CLICK OR PRESS ANY KEY TO FIGHT', ARENA.width / 2, 708);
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
  // the move splash plays last, over everything, while the fight holds
  if (game.splash) drawSplash(ctx, game);
}
