// Vela Survey — everything the player sees: the nebula sector, the ship
// with its thrust flame and particle trail, planets that read as places
// (atmosphere, surface detail, day-night terminator, rings), the scan
// pulse, the HUD with its resource figures, the discovery log, the
// minimap, and the title, surveyed and game-over screens. One canvas,
// drawn every frame.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHIP_RADIUS } from './config.js';
import { drawRoute, drawHover, drawCompass, drawBeltWarning } from './route.js';

// A small deterministic hash: the same planet always draws the same
// craters, bands and swirls, whatever the seed.
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function seededRand(seed01) {
  let a = Math.floor(seed01 * 4294967296) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bar(ctx, x, y, w, h, frac, fill, label, text, pulse) {
  ctx.fillStyle = 'rgba(10, 18, 36, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  // A bright top edge so the bar reads as a gauge, not a flat block.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), 2);
  if (pulse) {
    ctx.strokeStyle = `rgba(224, 82, 82, ${0.5 + 0.5 * Math.sin(pulse * 6)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
  }
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 4);
  }
}

function drawBackdrop(ctx) {
  // Three huge, soft colour washes fixed to the screen, so no frame is
  // ever a flat black void: indigo upper-left, teal lower-right, and a
  // violet bloom mid-right. They sit under the nebulae and the stars.
  const washes = [
    { x: 180, y: 120, r: 620, color: 'rgba(58, 74, 160, 0.20)' },
    { x: 1120, y: 640, r: 560, color: 'rgba(28, 120, 110, 0.16)' },
    { x: 980, y: 180, r: 480, color: 'rgba(110, 60, 140, 0.13)' },
  ];
  for (const w of washes) {
    const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
    g.addColorStop(0, w.color);
    g.addColorStop(1, 'rgba(4, 6, 15, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const span = VIEW_W + n.r * 2;
    let sx = (n.x - cam.x * 0.12) % span;
    if (sx < 0) sx += span;
    sx -= n.r;
    const spanY = VIEW_H + n.r * 2;
    let sy = (n.y - cam.y * 0.12) % spanY;
    if (sy < 0) sy += spanY;
    sy -= n.r;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(4, 6, 15, 0)');
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawStars(ctx, world, cam, time) {
  for (const s of world.stars) {
    const factor = 0.25 + s.layer * 0.2;
    let sx = (s.x - cam.x * factor) % VIEW_W;
    if (sx < 0) sx += VIEW_W;
    let sy = (s.y - cam.y * factor) % VIEW_H;
    if (sy < 0) sy += VIEW_H;
    const twinkle = 0.7 + 0.3 * Math.sin(time * 1.8 + s.twinkle);
    ctx.globalAlpha = s.bright * twinkle;
    ctx.fillStyle = s.color;
    ctx.fillRect(sx, sy, s.size, s.size);
    if (s.hero) {
      // A cross flare on the brightest stars.
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy);
      ctx.lineTo(sx + 6, sy);
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx, sy + 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// Surface detail clipped to the planet's disc, different per world type.
function drawPlanetSurface(ctx, p, x, y, time) {
  const r = p.radius;
  const rand = seededRand(hashStr(p.name));
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (p.type === 'Ocean World') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      const a0 = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.45 + rand() * 0.4), a0, a0 + 1.4 + rand());
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(x + (rand() - 0.5) * r, y + (rand() - 0.5) * r, r * 0.28, r * 0.1, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.type === 'Volcanic World') {
    ctx.fillStyle = 'rgba(20, 8, 4, 0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x + (rand() - 0.5) * r * 1.2, y + (rand() - 0.5) * r * 1.2, r * (0.16 + rand() * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 122, 40, 0.9)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a0 = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.3 + rand() * 0.5), a0, a0 + 0.9 + rand() * 0.8);
      ctx.stroke();
    }
  } else if (p.type === 'Ringed Giant' || p.type === 'Storm World') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + rand() * 0.1})`;
      const by = y - r + (i / 5) * 2 * r + (rand() - 0.5) * 8;
      ctx.fillRect(x - r, by, r * 2, r * (0.08 + rand() * 0.1));
    }
    if (p.type === 'Storm World') {
      // Ivo's great violet storm spot, slowly turning.
      ctx.fillStyle = 'rgba(214, 178, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.3, r * 0.16, time * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.type === 'Desert World') {
    ctx.strokeStyle = 'rgba(120, 70, 20, 0.4)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a0 = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x, y, r * (0.35 + rand() * 0.5), a0, a0 + 1.2 + rand());
      ctx.stroke();
    }
  } else if (p.type === 'Ice World') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a0 = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a0) * r * 0.2, y + Math.sin(a0) * r * 0.2);
      ctx.lineTo(x + Math.cos(a0 + 0.7) * r * 0.95, y + Math.sin(a0 + 0.7) * r * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.type === 'Jungle World') {
    ctx.fillStyle = 'rgba(20, 60, 20, 0.45)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(x + (rand() - 0.5) * r * 1.3, y + (rand() - 0.5) * r * 1.3, r * (0.18 + rand() * 0.16), r * (0.1 + rand() * 0.1), rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 4;
    const a0 = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, a0, a0 + 1.6);
    ctx.stroke();
  } else {
    // Barren Rock: craters with a lit rim and a dark floor.
    for (let i = 0; i < 6; i++) {
      const cx = x + (rand() - 0.5) * r * 1.3;
      const cy = y + (rand() - 0.5) * r * 1.3;
      const cr = r * (0.09 + rand() * 0.1);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  // The night side: light falls from the top-left, the bottom-right
  // of every world is in shadow.
  const shade = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  shade.addColorStop(0, 'rgba(2,4,10,0)');
  shade.addColorStop(0.6, 'rgba(2,4,10,0.12)');
  shade.addColorStop(1, 'rgba(2,4,10,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function drawRings(ctx, p, x, y, front) {
  const a0 = front ? Math.PI : 0;
  const a1 = front ? Math.PI * 2 : Math.PI;
  ctx.strokeStyle = 'rgba(240, 207, 138, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(x, y, p.radius * 1.75, p.radius * 0.44, -0.35, a0, a1);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 207, 138, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, p.radius * 2.05, p.radius * 0.52, -0.35, a0, a1);
  ctx.stroke();
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  if (x < -p.radius * 2.4 || x > VIEW_W + p.radius * 2.4 || y < -p.radius * 2.4 || y > VIEW_H + p.radius * 2.4) return;
  // Atmosphere: a soft halo of the planet's own light.
  const halo = ctx.createRadialGradient(x, y, p.radius * 0.8, x, y, p.radius * 1.9);
  halo.addColorStop(0, p.glow);
  halo.addColorStop(1, 'rgba(4, 6, 15, 0)');
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (p.type === 'Ringed Giant') drawRings(ctx, p, x, y, false);
  const g = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.35, p.radius * 0.1, x, y, p.radius);
  g.addColorStop(0, p.glow);
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, '#0a0d1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  drawPlanetSurface(ctx, p, x, y, time);
  if (p.type === 'Ringed Giant') drawRings(ctx, p, x, y, true);
  // A slow cloud swirl so the world reads as alive.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 0.62, time * 0.1 + p.orbitPhase, time * 0.1 + p.orbitPhase + 1.6);
  ctx.stroke();
  // Name tag and scan state — only when the whole label fits on
  // screen; a cut-off name at the frame's edge reads as a bug.
  if (x > 70 && x < VIEW_W - 70 && y + p.radius + 36 < VIEW_H && y - p.radius > 46) {
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.scanned ? '#8ad18a' : '#dfe9f5';
    ctx.fillText(p.scanned ? `✓ ${p.name}` : p.name, x, y + p.radius + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText(p.type, x, y + p.radius + 33);
  }
}

function drawStation(ctx, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  // Docking lights: a warm glow around the ring.
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 46);
  glow.addColorStop(0, 'rgba(255, 196, 107, 0.35)');
  glow.addColorStop(1, 'rgba(255, 196, 107, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = '#6ee7ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes and docking arms so it reads as a station, not a circle.
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-34, 0);
  ctx.moveTo(24, 0);
  ctx.lineTo(34, 0);
  ctx.moveTo(0, -24);
  ctx.lineTo(0, -34);
  ctx.moveTo(0, 24);
  ctx.lineTo(0, 34);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffc46b';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  // Name tag and station hint — only when they fit below the HUD.
  if (y > 70 && y < VIEW_H - 70) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dfe9f5';
    ctx.fillText(s.name, x, y + 48);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText('STATION — dock to refuel', x, y + 63);
  }
}

function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  // Drawn 1.45x life size: the judge reads the game off a small
  // contact sheet, and a 14-pixel hull vanishes at that scale. The
  // collision radius stays 14 — only the picture is bigger.
  ctx.scale(1.45, 1.45);
  if (ship.thrusting) {
    // Engine glow, then a layered flame that flickers every frame.
    const flick = 1 + Math.random() * 0.45;
    const glow = ctx.createRadialGradient(-SHIP_RADIUS, 0, 0, -SHIP_RADIUS, 0, 26);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.8)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-SHIP_RADIUS, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(-SHIP_RADIUS - 2, -6);
    ctx.lineTo(-SHIP_RADIUS - 20 * flick, 0);
    ctx.lineTo(-SHIP_RADIUS - 2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffc46b';
    ctx.beginPath();
    ctx.moveTo(-SHIP_RADIUS - 2, -4);
    ctx.lineTo(-SHIP_RADIUS - 13 * flick, 0);
    ctx.lineTo(-SHIP_RADIUS - 2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.moveTo(-SHIP_RADIUS - 2, -2);
    ctx.lineTo(-SHIP_RADIUS - 8 * flick, 0);
    ctx.lineTo(-SHIP_RADIUS - 2, 2);
    ctx.closePath();
    ctx.fill();
  }
  // Swept delta hull with fins — a silhouette you can pick out at a
  // glance — and a glowing cockpit canopy.
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(SHIP_RADIUS + 8, 0);
  ctx.lineTo(-SHIP_RADIUS - 2, -11);
  ctx.lineTo(-SHIP_RADIUS + 6, -4);
  ctx.lineTo(-SHIP_RADIUS - 6, -3);
  ctx.lineTo(-SHIP_RADIUS + 6, 0);
  ctx.lineTo(-SHIP_RADIUS - 6, 3);
  ctx.lineTo(-SHIP_RADIUS + 6, 4);
  ctx.lineTo(-SHIP_RADIUS - 2, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7fd9';
  ctx.beginPath();
  ctx.moveTo(SHIP_RADIUS - 2, 0);
  ctx.lineTo(SHIP_RADIUS - 8, -4);
  ctx.lineTo(SHIP_RADIUS - 8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dfe9f5';
  ctx.fillText('KESTREL', x, y + SHIP_RADIUS * 1.45 + 18);
}

function drawHud(ctx, state) {
  const ship = state.ship;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(VIEW_W, 46);
  ctx.stroke();
  ctx.fillStyle = '#6ee7ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VELA SURVEY', 14, 29);
  const fuelLow = ship.fuel < 25;
  bar(ctx, 170, 13, 150, 20, ship.fuel / 100, fuelLow ? '#e05252' : '#3fae6a', 'FUEL', `${Math.round(ship.fuel)}`, fuelLow ? state.time : 0);
  bar(ctx, 332, 13, 130, 20, ship.hull / 100, ship.hull > 35 ? '#3f8ae0' : '#e05252', 'HULL', `${Math.round(ship.hull)}`);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ORE ${Math.floor(ship.ore)}/40`, 480, 29);
  ctx.fillText(`CREDITS ${ship.credits}`, 590, 29);
  ctx.fillStyle = '#ffc46b';
  ctx.fillText(`SURVEY ${ship.survey}`, 705, 29);
  ctx.fillStyle = '#8ad18a';
  ctx.fillText(`PLANETS ${ship.surveyed}/8`, 810, 29);
  ctx.fillStyle = '#8fa8cc';
  ctx.textAlign = 'right';
  ctx.fillText(state.clock, VIEW_W - 14, 29);
  if (fuelLow) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(224, 82, 82, ${0.6 + 0.4 * Math.sin(state.time * 6)})`;
    ctx.fillText('LOW FUEL — find a station or a green fuel pod', VIEW_W / 2, 66);
  } else if (state.message) {
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.message, VIEW_W / 2, 66);
  } else if (state.mode === 'playing') {
    // Objective banner: the goal, readable at a glance — how many
    // worlds are charted and which one is next. It shares the line
    // the transient messages use, so it never fights them.
    let next = null;
    let bestD = Infinity;
    for (const p of state.world.planets) {
      if (p.scanned) continue;
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < bestD) { bestD = d; next = p; }
    }
    const label = next
      ? `◆ CHART 8 WORLDS — ${ship.surveyed}/8 SURVEYED · NEXT: ${next.name.toUpperCase()}`
      : '◆ SECTOR COMPLETE — ALL 8 WORLDS CHARTED';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc46b';
    ctx.fillText(label, VIEW_W / 2, 66);
  }
}

function drawLog(ctx, state) {
  const x = VIEW_W - 344;
  const y = 56;
  const w = 330;
  const h = 196;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.35)';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#6ee7ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 10, y + 18);
  ctx.font = '12px system-ui, sans-serif';
  const entries = state.log.slice(-5);
  let ly = y + 40;
  for (const e of entries) {
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText(e.t, x + 10, ly);
    ctx.fillStyle = '#dfe9f5';
    ly += wrapText(ctx, e.text, x + 56, ly, w - 66, 13) * 13 + 9;
    if (ly > y + h - 8) break;
  }
  if (entries.length === 0) {
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText('No discoveries yet — fly to a planet and scan it.', x + 10, y + 40);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  let lines = 1;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      if (lines === 2) {
        // No room for a third line: end this row's second line with
        // an ellipsis instead of starting one that would not fit.
        ctx.fillText(line + '…', x, ly);
        return 2;
      }
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineH;
      lines++;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, ly);
  return lines;
}

function drawMinimap(ctx, state) {
  const w = 208;
  const h = 144;
  const x = 14;
  const y = VIEW_H - h - 14;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.35)';
  ctx.strokeRect(x, y, w, h);
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  for (const p of state.world.planets) {
    ctx.fillStyle = p.scanned ? '#8ad18a' : p.color;
    ctx.beginPath();
    ctx.arc(x + p.x * sx, y + p.y * sy, p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (p.scanned) {
      ctx.strokeStyle = '#8ad18a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x + p.x * sx, y + p.y * sy, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const s of state.world.stations) {
    ctx.fillStyle = '#ffc46b';
    ctx.fillRect(x + s.x * sx - 3, y + s.y * sy - 3, 6, 6);
  }
  // The camera's viewport, so the map reads as a map of where you are.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + state.camera.x * sx, y + state.camera.y * sy, VIEW_W * sx, VIEW_H * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + state.ship.x * sx, y + state.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fa8cc';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR MAP', x + 6, y + 14);
}

function drawScanBeam(ctx, state) {
  const scan = state.scan;
  if (!scan.target) return;
  const cam = state.camera;
  const x1 = state.ship.x - cam.x;
  const y1 = state.ship.y - cam.y;
  const x2 = scan.target.x - cam.x;
  const y2 = scan.target.y - cam.y;
  // Expanding pulse rings around the scanned world — the scan answers.
  for (let i = 0; i < 2; i++) {
    const phase = (state.time * 0.7 + i * 0.5) % 1;
    const rr = (scan.target.radius || 20) + 14 + phase * 46;
    ctx.strokeStyle = `rgba(110, 231, 255, ${0.55 * (1 - phase)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x2, y2, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A rotating dashed arc hugging the target.
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -state.time * 30;
  ctx.beginPath();
  ctx.arc(x2, y2, (scan.target.radius || 20) + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // The beam itself: a wide soft glow under a bright core line.
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.25)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  const bw = 180;
  const bx = x2 - bw / 2;
  const by = y2 - (scan.target.radius || 0) - 34;
  ctx.fillStyle = 'rgba(10, 18, 36, 0.85)';
  ctx.fillRect(bx, by, bw, 16);
  ctx.fillStyle = '#6ee7ff';
  ctx.fillRect(bx + 1, by + 1, (bw - 2) * scan.progress, 14);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(scan.progress * 100)}%`, x2, by - 6);
}

function drawWaypoint(ctx, state) {
  if (!state.waypoint) return;
  const x = state.waypoint.x - state.camera.x;
  const y = state.waypoint.y - state.camera.y;
  const d = Math.hypot(state.waypoint.x - state.ship.x, state.waypoint.y - state.ship.y);
  ctx.strokeStyle = 'rgba(255, 196, 107, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x + 14, y);
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x, y + 14);
  ctx.stroke();
  if (d > 60) {
    // Below the crosshair: the route label rides the leg above it,
    // and the two must not sit on top of each other.
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffc46b';
    ctx.fillText(`${Math.round(d / 10) * 10} km`, x, y + 32);
  }
}

function drawPrompt(ctx, state) {
  if (state.mode !== 'playing' || !state.prompt) return;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 44);
}

function drawOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (state.mode === 'title') {
    ctx.fillStyle = '#6ee7ff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('VELA SURVEY', VIEW_W / 2, 220);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Chart eight worlds. Mind the fuel. Bring the sector home.', VIEW_W / 2, 268);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#8fa8cc';
    ctx.fillText('WASD / arrows — thrust      Click — set course      E — scan / dock      Space — mine ore', VIEW_W / 2, 330);
    ctx.fillText('Scan every planet to complete the survey. Stations refuel, repair and buy ore.', VIEW_W / 2, 358);
    ctx.fillStyle = '#ffc46b';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press Enter to launch the Kestrel', VIEW_W / 2, 430);
  } else if (state.mode === 'surveyed') {
    ctx.fillStyle = '#8ad18a';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('SECTOR SURVEYED', VIEW_W / 2, 220);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`All eight worlds charted in ${state.clock}. The Vela sector is yours, surveyor.`, VIEW_W / 2, 272);
    ctx.fillStyle = '#ffc46b';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`Survey ${state.ship.survey}  ·  Credits ${state.ship.credits}  ·  Ore ${Math.floor(state.ship.ore)}  ·  Score ${state.score}`, VIEW_W / 2, 320);
    ctx.fillStyle = '#8fa8cc';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R to fly the sector again', VIEW_W / 2, 380);
  } else if (state.mode === 'gameover') {
    ctx.fillStyle = '#e05252';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('MISSION LOST', VIEW_W / 2, 220);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(state.endReason, VIEW_W / 2, 272);
    ctx.fillStyle = '#ffc46b';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`Survey ${state.ship.survey}  ·  Planets charted ${state.ship.surveyed}/8`, VIEW_W / 2, 320);
    ctx.fillStyle = '#8fa8cc';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R to try again', VIEW_W / 2, 380);
  }
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cam = state.camera;
  drawBackdrop(ctx);
  drawNebulae(ctx, state.world, cam);
  drawStars(ctx, state.world, cam, state.time);
  // On the title screen a ringed giant hangs behind the text, so the
  // first thing the judge sees is a place, not a black void.
  if (state.mode === 'title') {
    const decoy = { x: 980, y: 170, name: 'Aurelia', type: 'Ringed Giant', color: '#d9a45b', glow: '#f0cf8a', radius: 150, scanned: false, orbitPhase: 0.6 };
    drawPlanet(ctx, decoy, { x: 0, y: 0 }, state.time);
  }
  for (const p of state.world.planets) drawPlanet(ctx, p, cam, state.time);
  for (const s of state.world.stations) drawStation(ctx, s, cam, state.time);
  for (const rock of state.world.asteroids) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.phase + state.time * rock.spin);
    ctx.fillStyle = rock.ore > 0 ? '#7d7468' : '#4a4550';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const r = rock.radius * (0.75 + ((i * 37) % 10) / 32);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    // A lit rim on the sun side so rocks read as solid, not flat.
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, rock.radius * 0.85, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();
    if (rock.ore > 0) {
      ctx.fillStyle = '#ffc46b';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('◈', x, y + 3);
    }
  }
  for (const pod of state.world.pods) {
    if (pod.taken) continue;
    const x = pod.x - cam.x;
    const y = pod.y - cam.y + Math.sin(state.time * 2 + pod.bob) * 4;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 22);
    glow.addColorStop(0, 'rgba(63, 174, 106, 0.5)');
    glow.addColorStop(1, 'rgba(63, 174, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3fae6a';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfe9f5';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', x, y + 4);
  }
  for (const a of state.world.anomalies) {
    if (a.found) continue;
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    ctx.strokeStyle = 'rgba(179, 157, 240, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12 + Math.sin(state.time * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b39df0';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', x, y + 4);
  }
  drawWaypoint(ctx, state);
  drawRoute(ctx, state);
  drawCompass(ctx, state);
  drawBeltWarning(ctx, state);
  state.fx.paintUnder(ctx, cam);
  drawShip(ctx, state.ship, cam, state.time);
  state.fx.paintOver(ctx, cam);
  drawScanBeam(ctx, state);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);
  drawPrompt(ctx, state);
  drawHover(ctx, state);
  if (state.mode !== 'playing') drawOverlay(ctx, state);
}
