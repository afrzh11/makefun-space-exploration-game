// Vela Survey — everything the player sees: the sector, the ship, the
// HUD with its resource figures, the discovery log, the minimap, and the
// title, surveyed and game-over screens. One canvas, drawn every frame.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHIP_RADIUS } from './config.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(10, 18, 36, 0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 4);
  }
}

function drawStars(ctx, world, cam) {
  for (const s of world.stars) {
    const factor = 0.25 + s.layer * 0.2;
    let sx = (s.x - cam.x * factor) % VIEW_W;
    if (sx < 0) sx += VIEW_W;
    let sy = (s.y - cam.y * factor) % VIEW_H;
    if (sy < 0) sy += VIEW_H;
    ctx.globalAlpha = s.bright;
    ctx.fillStyle = s.layer === 0 ? '#cfe4ff' : '#8fa8cc';
    ctx.fillRect(sx, sy, s.size, s.size);
    ctx.globalAlpha = 1;
  }
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const g = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.35, p.radius * 0.1, x, y, p.radius);
  g.addColorStop(0, p.glow);
  g.addColorStop(0.55, p.color);
  g.addColorStop(1, '#0a0d1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Aurelia's rings.
  if (p.type === 'Ringed Giant') {
    ctx.strokeStyle = 'rgba(240, 207, 138, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.radius * 1.7, p.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A slow cloud swirl so the world reads as alive.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 0.62, time * 0.1 + p.orbitPhase, time * 0.1 + p.orbitPhase + 1.6);
  ctx.stroke();
  // Name tag and scan state.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.scanned ? '#8ad18a' : '#dfe9f5';
  ctx.fillText(p.scanned ? `✓ ${p.name}` : p.name, x, y + p.radius + 18);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.fillText(p.type, x, y + p.radius + 33);
}

function drawStation(ctx, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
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
  ctx.restore();
  ctx.fillStyle = '#ffc46b';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dfe9f5';
  ctx.fillText(s.name, x, y + 42);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#8fa8cc';
  ctx.fillText('STATION — dock to refuel', x, y + 56);
}

function drawShip(ctx, ship, cam) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-SHIP_RADIUS - 2, -5);
    ctx.lineTo(-SHIP_RADIUS - 14 - Math.random() * 8, 0);
    ctx.lineTo(-SHIP_RADIUS - 2, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff';
  ctx.beginPath();
  ctx.moveTo(SHIP_RADIUS + 6, 0);
  ctx.lineTo(-SHIP_RADIUS, -9);
  ctx.lineTo(-SHIP_RADIUS + 5, 0);
  ctx.lineTo(-SHIP_RADIUS, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7fd9';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dfe9f5';
  ctx.fillText('KESTREL', x, y + SHIP_RADIUS + 16);
}

function drawHud(ctx, state) {
  const ship = state.ship;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = '#6ee7ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VELA SURVEY', 14, 29);
  bar(ctx, 170, 13, 150, 20, ship.fuel / 100, '#3fae6a', 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 332, 13, 130, 20, ship.hull / 100, ship.hull > 35 ? '#3f8ae0' : '#e05252', 'HULL', `${Math.round(ship.hull)}`);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ORE ${Math.floor(ship.ore)}/40`, 480, 29);
  ctx.fillText(`CREDITS ${ship.credits}`, 570, 29);
  ctx.fillStyle = '#ffc46b';
  ctx.fillText(`SURVEY ${ship.survey}`, 690, 29);
  ctx.fillStyle = '#8ad18a';
  ctx.fillText(`PLANETS ${ship.surveyed}/8`, 800, 29);
  ctx.fillStyle = '#8fa8cc';
  ctx.textAlign = 'right';
  ctx.fillText(state.clock, VIEW_W - 14, 29);
  if (state.message) {
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.message, VIEW_W / 2, 66);
  }
}

function drawLog(ctx, state) {
  const x = VIEW_W - 320;
  const y = 56;
  const w = 306;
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
      ctx.fillText(line, x, ly);
      line = word;
      ly += lineH;
      lines++;
      if (lines >= 2) {
        // Two lines is all a log row gets; cut the rest off cleanly.
        line += '…';
        break;
      }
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
  }
  for (const s of state.world.stations) {
    ctx.fillStyle = '#ffc46b';
    ctx.fillRect(x + s.x * sx - 3, y + s.y * sy - 3, 6, 6);
  }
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
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.7)';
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
  drawStars(ctx, state.world, cam);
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
  drawShip(ctx, state.ship, cam);
  drawScanBeam(ctx, state);
  drawHud(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);
  drawPrompt(ctx, state);
  if (state.mode !== 'playing') drawOverlay(ctx, state);
}
