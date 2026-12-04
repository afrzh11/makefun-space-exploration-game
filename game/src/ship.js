// Vela Survey — the survey skiff Kestrel: thrust, drift, fuel, hull,
// cargo and docking. The ship is the one thing the player steers; every
// decision in the game is a decision about where to spend its fuel.
import {
  SHIP_THRUST, SHIP_DRAG, SHIP_MAX_SPEED, SHIP_RADIUS,
  FUEL_MAX, FUEL_BURN_THRUST, FUEL_BURN_AUTO, FUEL_POD_GAIN,
  HULL_MAX, ASTEROID_HIT_DAMAGE, CARGO_MAX, MINE_RANGE, MINE_RATE,
  ORE_SELL_PRICE, FUEL_PRICE, REPAIR_PRICE,
} from './config.js';

export function newShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: FUEL_MAX, hull: HULL_MAX,
    ore: 0, credits: 20, survey: 0, surveyed: 0,
    thrusting: false, mining: false, hitCooldown: 0,
  };
}

// Steer the ship for one frame. `keys` is the live key set; `waypoint`
// is a clicked destination the autopilot steers toward, or null.
export function updateShip(ship, world, keys, waypoint, dt, log) {
  ship.thrusting = false;
  ship.mining = false;
  let ax = 0;
  let ay = 0;

  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');
  const down = keys.has('arrowdown') || keys.has('s');

  if (left) ax -= SHIP_THRUST;
  if (right) ax += SHIP_THRUST;
  if (up) ay -= SHIP_THRUST;
  if (down) ay += SHIP_THRUST;

  let burn = 0;
  if (ax !== 0 || ay !== 0) {
    burn = FUEL_BURN_THRUST;
  } else if (waypoint) {
    // Autopilot: gentle thrust toward the clicked point, then cut out.
    const dx = waypoint.x - ship.x;
    const dy = waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed < SHIP_MAX_SPEED * 0.8 || d > 200) {
        ax = (dx / d) * SHIP_THRUST * 0.7;
        ay = (dy / d) * SHIP_THRUST * 0.7;
        burn = FUEL_BURN_AUTO;
      }
    }
  }

  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP_THRUST * dt;
    ship.vy += (ay / len) * SHIP_THRUST * dt;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.fuel = Math.max(0, ship.fuel - burn * dt);
    ship.thrusting = true;
  }

  // Drag and the speed cap keep the drift readable.
  ship.vx *= Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vy *= Math.max(0, 1 - SHIP_DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP_RADIUS, Math.min(2600 - SHIP_RADIUS, ship.x));
  ship.y = Math.max(SHIP_RADIUS, Math.min(1800 - SHIP_RADIUS, ship.y));
  if (ship.hitCooldown > 0) ship.hitCooldown -= dt;

  // Bumping an asteroid costs hull and bounces the ship off it.
  for (const rock of world.asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.radius + SHIP_RADIUS && ship.hitCooldown <= 0) {
      ship.hull = Math.max(0, ship.hull - ASTEROID_HIT_DAMAGE);
      ship.hitCooldown = 1.0;
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.vx = nx * 180;
      ship.vy = ny * 180;
      log(`Hull hit — asteroid impact, -${ASTEROID_HIT_DAMAGE} hull.`);
      return 'hit';
    }
  }

  // Drifting over a fuel pod picks it up.
  for (const pod of world.pods) {
    if (!pod.taken && Math.hypot(pod.x - ship.x, pod.y - ship.y) < 34) {
      pod.taken = true;
      ship.fuel = Math.min(FUEL_MAX, ship.fuel + FUEL_POD_GAIN);
      log(`Fuel pod recovered, +${FUEL_POD_GAIN} fuel.`);
      return 'pod';
    }
  }
  return null;
}

// Hold Space near a rock to chip ore out of it.
export function updateMining(ship, world, keys, dt, log) {
  if (!keys.has(' ') && !keys.has('space')) return null;
  let best = null;
  let bestD = MINE_RANGE;
  for (const rock of world.asteroids) {
    if (rock.ore <= 0) continue;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y) - rock.radius;
    if (d < bestD) { bestD = d; best = rock; }
  }
  if (!best || ship.ore >= CARGO_MAX) return null;
  ship.mining = true;
  const gained = MINE_RATE * dt;
  const take = Math.min(gained, best.ore, CARGO_MAX - ship.ore);
  best.ore -= take;
  ship.ore += take;
  if (best.ore <= 0) log('Asteroid mined dry — hold is that much richer.');
  return 'mining';
}

// Docking at a station: sell the ore, fill the tank, patch the hull.
// Each costs credits where the fiction says it should.
export function dockAtStation(ship, station, log) {
  const lines = [];
  if (ship.ore > 0) {
    const earned = Math.floor(ship.ore) * ORE_SELL_PRICE;
    ship.credits += earned;
    lines.push(`Sold ${Math.floor(ship.ore)} ore for ${earned} credits.`);
    ship.ore = 0;
  }
  const fuelNeed = FUEL_MAX - ship.fuel;
  if (fuelNeed > 0.5) {
    const cost = Math.ceil((fuelNeed / 10) * FUEL_PRICE);
    if (ship.credits >= cost) {
      ship.credits -= cost;
      ship.fuel = FUEL_MAX;
      lines.push(`Refuelled to full, -${cost} credits.`);
    } else {
      const afford = Math.floor(ship.credits / FUEL_PRICE) * 10;
      if (afford > 0) {
        ship.credits -= Math.ceil((afford / 10) * FUEL_PRICE);
        ship.fuel = Math.min(FUEL_MAX, ship.fuel + afford);
        lines.push(`Refuelled +${afford} fuel, credits spent.`);
      } else {
        lines.push('Not enough credits to refuel.');
      }
    }
  }
  const hullNeed = HULL_MAX - ship.hull;
  if (hullNeed > 0.5) {
    const cost = Math.ceil((hullNeed / 5) * REPAIR_PRICE);
    if (ship.credits >= cost) {
      ship.credits -= cost;
      ship.hull = HULL_MAX;
      lines.push(`Hull patched to full, -${cost} credits.`);
    }
  }
  if (lines.length === 0) lines.push('Docked — tank full, hold empty, hull sound.');
  for (const line of lines) log(`${station.name}: ${line}`);
  return lines;
}
