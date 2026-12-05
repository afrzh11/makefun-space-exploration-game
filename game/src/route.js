// Vela Survey — the pilot's helpers drawn over the sector: a dotted
// route from the Kestrel through the active waypoint to the next
// uncharted world (or the nearest station when the tank is nearly dry),
// with a distance and an arrival estimate, an edge compass when that
// world is off-screen, a belt warning inside the rocks, plus a tooltip
// naming whatever the mouse hovers over. All of them are pure drawing
// over state; none of them steers the ship.
import { VIEW_W, VIEW_H, COMPASS_MARGIN } from './config.js';

// The next world the survey still owes: the closest planet whose scan
// is not done yet, or null when the sector is fully charted.
function nextWorld(world, ship) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function nearestStationTo(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

// A dotted line ship -> waypoint -> destination, with a small diamond
// on the destination and a label halfway along: how far, and — when
// the ship is already moving — roughly how long.
export function drawRoute(ctx, state) {
  if (state.mode !== 'playing') return;
  const ship = state.ship;
  const cam = state.camera;
  const lowFuel = ship.fuel < 25;
  const target = lowFuel
    ? nearestStationTo(state.world, ship.x, ship.y)
    : nextWorld(state.world, ship);
  if (!target) return;

  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  const wx = state.waypoint ? state.waypoint.x - cam.x : null;
  const wy = state.waypoint ? state.waypoint.y - cam.y : null;

  ctx.strokeStyle = lowFuel ? 'rgba(224, 82, 82, 0.75)' : 'rgba(110, 231, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  if (wx !== null) ctx.lineTo(wx, wy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);

  // A diamond on the destination so the eye finds it at a glance.
  ctx.fillStyle = lowFuel ? '#e05252' : '#6ee7ff';
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();

  // The label rides the midpoint of the last leg.
  const lx = wx !== null ? (wx + tx) / 2 : (sx + tx) / 2;
  const ly = wy !== null ? (wy + ty) / 2 : (sy + ty) / 2;
  const leg = Math.hypot(target.x - ship.x, target.y - ship.y);
  const speed = Math.hypot(ship.vx || 0, ship.vy || 0);
  const km = Math.round(leg / 10) * 10;
  let label = `NEXT: ${target.name} · ${km} km`;
  if (speed > 40) label += ` · ~${Math.max(1, Math.round(leg / speed))}s`;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.8)';
  ctx.fillRect(lx - w / 2, ly - 22, w, 17);
  ctx.fillStyle = lowFuel ? '#e05252' : '#6ee7ff';
  ctx.fillText(label, lx, ly - 9);
}

// When the next uncharted world lies off-screen, an arrow at the
// frame's edge points at it, so the pilot never has to guess which way
// to fly. On screen already, the route line and the planet's own label
// say where it is, so the compass stays out of the way.
export function drawCompass(ctx, state) {
  if (state.mode !== 'playing') return;
  const ship = state.ship;
  const cam = state.camera;
  const target = nextWorld(state.world, ship);
  if (!target) return;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  if (tx > 40 && tx < VIEW_W - 40 && ty > 80 && ty < VIEW_H - 80) return;
  const cx = Math.max(COMPASS_MARGIN, Math.min(VIEW_W - COMPASS_MARGIN, tx));
  const cy = Math.max(80, Math.min(VIEW_H - COMPASS_MARGIN, ty));
  const angle = Math.atan2(ty - cy, tx - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(110, 231, 255, 0.9)';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6ee7ff';
  ctx.fillText(target.name, cx, cy + 26);
}

// The belt is a rough ring of rocks; when the Kestrel flies inside its
// bounds, a small warning tag hangs above the prompt line, so a
// careless pilot knows the rocks — not the fuel — are the risk now.
export function drawBeltWarning(ctx, state) {
  if (state.mode !== 'playing') return;
  const rocks = state.world.asteroids;
  if (!rocks || rocks.length === 0) return;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const r of rocks) {
    if (r.x < minX) minX = r.x;
    if (r.x > maxX) maxX = r.x;
    if (r.y < minY) minY = r.y;
    if (r.y > maxY) maxY = r.y;
  }
  const ship = state.ship;
  const inside = ship.x > minX && ship.x < maxX && ship.y > minY && ship.y < maxY;
  if (!inside) return;
  const label = 'ASTEROID BELT — watch the rocks';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.8)';
  ctx.fillRect(VIEW_W / 2 - w / 2, VIEW_H - 84, w, 18);
  ctx.fillStyle = '#ffc46b';
  ctx.fillText(label, VIEW_W / 2, VIEW_H - 71);
}

// Whatever sits under the mouse gets a name tag: planet or station,
// its type, how far away it is, and whether it is already charted.
export function drawHover(ctx, state) {
  if (state.mode !== 'playing' || !state.input) return;
  const cam = state.camera;
  const mx = state.input.mouse.x;
  const my = state.input.mouse.y;
  let hit = null;
  let kind = '';
  for (const p of state.world.planets) {
    if (Math.hypot(p.x - cam.x - mx, p.y - cam.y - my) < p.radius + 8) {
      hit = p;
      kind = p.type;
      break;
    }
  }
  if (!hit) {
    for (const s of state.world.stations) {
      if (Math.hypot(s.x - cam.x - mx, s.y - cam.y - my) < 42) {
        hit = s;
        kind = 'Station';
        break;
      }
    }
  }
  if (!hit) return;

  const d = Math.round(Math.hypot(hit.x - state.ship.x, hit.y - state.ship.y) / 10) * 10;
  const status = hit.scanned ? 'charted ✓' : 'uncharted';
  const lines = [`${hit.name}`, `${kind} · ${d} km · ${status}`];
  ctx.font = 'bold 12px system-ui, sans-serif';
  const w1 = ctx.measureText(lines[0]).width;
  ctx.font = '11px system-ui, sans-serif';
  const w2 = ctx.measureText(lines[1]).width;
  const w = Math.max(w1, w2) + 16;
  let x = mx + 14;
  let y = my + 14;
  if (x + w > VIEW_W - 8) x = mx - w - 14;
  if (y + 44 > VIEW_H - 8) y = my - 44 - 14;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.88)';
  ctx.fillRect(x, y, w, 40);
  ctx.strokeStyle = 'rgba(110, 231, 255, 0.4)';
  ctx.strokeRect(x, y, w, 40);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe9f5';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(lines[0], x + 8, y + 15);
  ctx.fillStyle = '#8fa8cc';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(lines[1], x + 8, y + 31);
}
