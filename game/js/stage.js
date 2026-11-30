// stage.js — the Lantern Court: the night-festival stage, its breakable lanterns
// and the Ember Orbs they drop. One job: the world the fighters stand in.

import { ARENA, PALETTE } from './config.js';

// Two hanging lanterns, one near each wall. A fighter knocked hard into one
// shatters it (Lantern Break) and frees an Ember Orb worth +30 Ember.
export function makeStage() {
  return {
    lanterns: [
      { x: 128, y: 300, broken: false, swing: 0, swingSpeed: 0.011 },
      { x: 1152, y: 300, broken: false, swing: 0, swingSpeed: 0.014 },
    ],
    orbs: [],           // { x, y, vy, taken }
    gongRing: 0,        // frames of gong shimmer after a big hit lands near it
    crowdBounce: 0,
    // Ember motes drifting up through the dusk — fixed pattern, no randomness,
    // so the stage looks the same on every run.
    motes: Array.from({ length: 26 }, (_, i) => ({
      x: (i * 97 + 40) % 1280,
      y: (i * 53 + 30) % 600,
      s: 0.3 + (i % 5) * 0.14,
      r: 1.5 + (i % 3) * 0.7,
      a: 0.35 + (i % 4) * 0.15,
    })),
  };
}

export function resetStageForRound(stage) {
  for (const lantern of stage.lanterns) lantern.broken = false;
  stage.orbs = [];
  stage.gongRing = 0;
}

// A knockback that carries a fighter into a lantern's zone shatters it.
export function checkLanternBreak(stage, fighter) {
  if (Math.abs(fighter.vx) < 5) return null;
  for (const lantern of stage.lanterns) {
    if (lantern.broken) continue;
    const dx = Math.abs(fighter.x - lantern.x);
    if (dx < 46 && fighter.y > lantern.y - 40 && fighter.y < ARENA.floorY + 10) {
      lantern.broken = true;
      const orb = { x: lantern.x, y: lantern.y + 30, vy: 0.6, taken: false };
      stage.orbs.push(orb);
      return { lantern, orb };
    }
  }
  return null;
}

// Orbs drift down and bob; a fighter walking through one catches it.
export function updateOrbs(stage, fighters, onCatch) {
  for (const orb of stage.orbs) {
    if (orb.taken) continue;
    orb.vy = Math.min(orb.vy + 0.08, 2.2);
    orb.y += orb.vy;
    if (orb.y > ARENA.floorY - 14) orb.y = ARENA.floorY - 14;
    for (const f of fighters) {
      if (f.state === 'ko') continue;
      const dx = Math.abs(f.x - orb.x);
      const dy = Math.abs((f.y - f.def.height / 2) - orb.y);
      if (dx < 44 && dy < 70) {
        orb.taken = true;
        onCatch({ orb, fighter: f });
      }
    }
  }
  stage.orbs = stage.orbs.filter((o) => !o.taken);
}

export function updateStage(stage, dt) {
  for (const lantern of stage.lanterns) {
    if (!lantern.broken) lantern.swing += lantern.swingSpeed * dt;
  }
  if (stage.gongRing > 0) stage.gongRing -= dt;
  stage.crowdBounce += dt;
  // embers rise and drift, wrapping back to the floor
  for (const m of stage.motes) {
    m.y -= m.s * dt;
    m.x += 0.12 * dt;
    if (m.y < -4) { m.y = 604; m.x = (m.x + 173) % 1280; }
    if (m.x > 1284) m.x -= 1284;
  }
}

// ---- drawing ----

function drawLantern(ctx, lantern) {
  if (lantern.broken) {
    // shattered frame: a few dangling strings and the broken rim
    ctx.strokeStyle = '#8a6a4a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lantern.x - 14, lantern.y - 34);
    ctx.lineTo(lantern.x - 10, lantern.y + 6);
    ctx.moveTo(lantern.x + 14, lantern.y - 34);
    ctx.lineTo(lantern.x + 12, lantern.y + 2);
    ctx.stroke();
    return;
  }
  const swing = Math.sin(lantern.swing) * 6;
  const x = lantern.x + swing;
  const y = lantern.y;
  // glow
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 86);
  glow.addColorStop(0, 'rgba(255,179,71,0.68)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 86, y - 86, 172, 172);
  // string
  ctx.strokeStyle = '#3a2430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lantern.x, y - 110);
  ctx.lineTo(x, y - 30);
  ctx.stroke();
  // a LEGO lantern: a stack of round bricks with a glowing core, a stud
  // on top, and brick caps above and below
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(x, y, 26, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.ellipse(x, y, 18, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // mortar rings between the brick courses
  ctx.strokeStyle = 'rgba(120,30,20,0.7)';
  ctx.lineWidth = 2;
  for (const dy of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.ellipse(x, y + dy, dy === 0 ? 26 : 20, 4, 0, 0, Math.PI);
    ctx.stroke();
  }
  // brick caps, and a gold stud on top
  ctx.fillStyle = '#e8b64c';
  ctx.fillRect(x - 10, y - 36, 20, 7);
  ctx.fillRect(x - 10, y + 29, 20, 7);
  ctx.fillRect(x - 5, y - 43, 10, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x - 5, y - 43, 10, 2);
}

function drawGong(ctx, stage) {
  const cx = 640;
  const cy = 236;
  // the frame, built from bricks: two columns of stacked bricks and a
  // beam across the top, each with studs
  for (const px of [cx - 92, cx + 92]) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#5a2f1c' : '#7a4526';
      ctx.fillRect(px - 12, 146 + i * 46, 24, 44);
      ctx.strokeStyle = 'rgba(24,12,24,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 12, 146 + i * 46, 24, 44);
    }
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(px - 5, 139, 10, 7);
  }
  ctx.fillStyle = '#7a4526';
  ctx.fillRect(cx - 100, 134, 200, 12);
  ctx.strokeStyle = 'rgba(24,12,24,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 100, 134, 200, 12);
  for (const sx of [cx - 60, cx - 10, cx + 40]) {
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(sx, 127, 10, 7);
  }
  // the gong disc — a gold round tile with a centre stud
  const ring = stage.gongRing > 0 ? Math.sin(stage.gongRing * 0.35) * 3 : 0;
  const g = ctx.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, 78 + ring);
  g.addColorStop(0, '#ffe9a8');
  g.addColorStop(0.55, PALETTE.gongGold);
  g.addColorStop(1, '#8a5a1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 74 + ring, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 74 + ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a10';
  ctx.lineWidth = 2;
  ctx.stroke();
  // hanging mallet — a brick head on a string
  ctx.strokeStyle = '#3a2430';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + 118, 150);
  ctx.lineTo(cx + 104, 268);
  ctx.stroke();
  ctx.fillStyle = '#d94f2b';
  ctx.fillRect(cx + 104 - 8, 268, 16, 14);
  ctx.strokeStyle = 'rgba(24,12,24,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx + 104 - 8, 268, 16, 14);
}

function drawCrowd(ctx, stage) {
  // a terrace of LEGO minifigures watching the fight — yellow heads with
  // studs, bright brick torsos, bobbing with the fight; kept high so they
  // never merge with the fighters' bodies
  const railY = 542;
  const bounce = Math.sin(stage.crowdBounce * 0.06) * 2;
  // dusty, muted brick tones — the crowd reads as a festival audience
  // without out-shouting the two fighters in front of it
  const COLORS = ['#a85a4a', '#5a7aa8', '#5a9a6a', '#b8a05a', '#a87a3a', '#7a6aa8', '#b06a8a'];
  for (let i = 0; i < 22; i++) {
    const x = 20 + i * 58 + (i % 3) * 7;
    const h = 26 + ((i * 37) % 20);
    const bob = (i % 4 === 0) ? bounce : 0;
    // torso, a bright brick
    ctx.fillStyle = COLORS[i % COLORS.length];
    ctx.fillRect(x - 15, railY - h + 6 + bob, 30, h);
    ctx.strokeStyle = 'rgba(24,12,24,0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 15, railY - h + 6 + bob, 30, h);
    // head, yellow, with a stud
    ctx.fillStyle = '#e8c93d';
    ctx.beginPath();
    ctx.arc(x, railY - h - 4 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,12,24,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(x - 5, railY - h - 20 + bob, 10, 5);
  }
  // terrace rail
  ctx.fillStyle = PALETTE.crowd;
  ctx.fillRect(0, railY, ARENA.width, 8);
  ctx.fillStyle = '#4a2c3d';
  ctx.fillRect(0, railY, ARENA.width, 3);
}

function drawStars(ctx) {
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  const stars = [[80, 70], [210, 40], [360, 90], [520, 46], [700, 80], [880, 44], [1020, 84], [1150, 60], [1220, 120], [300, 140], [940, 130], [60, 170]];
  for (const [x, y] of stars) {
    ctx.fillRect(x, y, 3, 3);
  }
  // the moon
  const mg = ctx.createRadialGradient(1080, 96, 6, 1080, 96, 60);
  mg.addColorStop(0, 'rgba(230,245,255,0.9)');
  mg.addColorStop(1, 'rgba(230,245,255,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(1020, 36, 120, 120);
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.arc(1080, 96, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,200,220,0.5)';
  ctx.beginPath();
  ctx.arc(1072, 90, 6, 0, Math.PI * 2);
  ctx.arc(1090, 104, 4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawStage(ctx, stage) {
  // night sky
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY + 2);
  drawStars(ctx);
  // the sun has just set behind the court: a low ember glow behind the gong
  const sun = ctx.createRadialGradient(640, 330, 20, 640, 330, 340);
  sun.addColorStop(0, 'rgba(255,122,40,0.30)');
  sun.addColorStop(0.6, 'rgba(255,122,40,0.10)');
  sun.addColorStop(1, 'rgba(255,122,40,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(240, 0, 800, ARENA.floorY);
  drawGong(ctx, stage);
  // ember motes drifting up through the dusk
  for (const m of stage.motes) {
    ctx.fillStyle = `rgba(255,179,71,${m.a})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // back wall, built from LEGO bricks — five courses of warm bricks with
  // a gold trim along the top, so the court reads as a brick build
  const wallTop = ARENA.floorY - 140, wallH = 140;
  const brickH = 28, brickW = 68;
  const tones = ['#8a4a30', '#9a5638', '#7a3f26', '#a85c40'];
  for (let row = 0; row < Math.ceil(wallH / brickH); row++) {
    const y = wallTop + row * brickH;
    const off = (row % 2) * (brickW / 2);
    for (let bx = -brickW; bx < ARENA.width + brickW; bx += brickW) {
      const x = bx + off;
      const tone = tones[(row * 7 + Math.floor(bx / brickW) + 20) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
    }
  }
  ctx.fillStyle = '#e8b64c';
  ctx.fillRect(0, wallTop, ARENA.width, 6);
  drawCrowd(ctx, stage);
  // courtyard floor: a LEGO baseplate — flat plates with a grid of studs
  const floor = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  floor.addColorStop(0, PALETTE.floorTop);
  floor.addColorStop(1, PALETTE.floorBottom);
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY);
  ctx.lineTo(ARENA.width, ARENA.floorY);
  ctx.stroke();
  // baseplate studs, staggered row by row
  for (let y = ARENA.floorY + 22, r = 0; y < ARENA.height - 8; y += 34, r++) {
    for (let x = 18 + (r % 2) * 22; x < ARENA.width; x += 44) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x - 1, y - 1, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // hanging lanterns at the edges
  for (const lantern of stage.lanterns) drawLantern(ctx, lantern);
  // Ember Orbs
  for (const orb of stage.orbs) {
    if (orb.taken) continue;
    const pulse = 1 + Math.sin(orb.y * 0.2) * 0.12;
    const og = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, 26 * pulse);
    og.addColorStop(0, 'rgba(255,224,102,0.95)');
    og.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = og;
    ctx.fillRect(orb.x - 28, orb.y - 28, 56, 56);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
}
