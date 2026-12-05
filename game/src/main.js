// Vela Survey — the game itself: state, the loop, and the wiring between
// the ship, the scanner, the input and the renderer. Open game/index.html
// in a desktop browser and fly.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SCAN_RANGE, PLANET_COUNT } from './config.js';
import { buildWorld, nearestScannable, nearestStation } from './world.js';
import { newShip, updateShip, updateMining, dockAtStation } from './ship.js';
import { createInput } from './input.js';
import { newScanState, aimScan, updateScan } from './scan.js';
import { drawGame } from './render.js';
import { sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000);
const shotName = params.get('shot');

const state = {
  mode: 'title',
  time: 0,
  clock: '00:00',
  ship: null,
  world: null,
  log: [],
  scan: newScanState(),
  waypoint: null,
  camera: { x: 0, y: 0 },
  message: '',
  messageT: 0,
  prompt: '',
  score: 0,
  endReason: '',
  trail: [],
  sparks: [],
  banner: null,
};

function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function addLog(text) {
  state.log.push({ t: formatClock(state.time), text });
  if (state.log.length > 40) state.log.shift();
}
state.addLog = addLog;

function showMessage(text) {
  state.message = text;
  state.messageT = 4;
}

function resetGame() {
  state.world = buildWorld(seed);
  state.ship = newShip(1300, 950);
  state.log = [];
  state.scan = newScanState();
  state.waypoint = null;
  state.time = 0;
  state.clock = '00:00';
  state.score = 0;
  state.endReason = '';
  state.message = '';
  state.prompt = '';
  state.trail = [];
  state.sparks = [];
  state.banner = null;
  state.mode = 'title';
  addLog('Kestrel launched from Relay Halcyon. Eight worlds to chart.');
}

function startGame() {
  state.mode = 'playing';
  sfx.unlock();
}

function endGame(reason, won) {
  state.mode = won ? 'surveyed' : 'gameover';
  state.endReason = reason;
  state.score = state.ship.survey + state.ship.credits * 2 + Math.floor(state.ship.ore) * 2
    + Math.max(0, 1800 - Math.floor(state.time));
  if (won) sfx.win();
  else sfx.lose();
}

function screenToWorld(sx, sy) {
  return { x: sx + state.camera.x, y: sy + state.camera.y };
}

const input = createInput(canvas, {
  onKey(k) {
    sfx.unlock();
    if (k === 'enter') {
      if (state.mode === 'title') startGame();
      return;
    }
    if (k === 'r') {
      if (state.mode !== 'title') {
        resetGame();
        startGame();
      }
      return;
    }
    if (state.mode !== 'playing') return;
    if (k === 'e') {
      const ship = state.ship;
      const station = nearestStation(state.world, ship.x, ship.y, 110);
      if (station) {
        dockAtStation(ship, station, addLog);
        showMessage(`Docked at ${station.name} — tank, hull and hold settled.`);
        sfx.dock();
        return;
      }
      const planet = nearestScannable(state.world, ship.x, ship.y, SCAN_RANGE);
      if (planet) {
        aimScan(state.scan, planet, 'planet');
        showMessage(`Scanning ${planet.name} — hold steady in range.`);
        return;
      }
      const anomaly = state.world.anomalies.find((a) => !a.found
        && Math.hypot(a.x - ship.x, a.y - ship.y) < SCAN_RANGE);
      if (anomaly) {
        aimScan(state.scan, anomaly, 'anomaly');
        showMessage(`Scanning anomaly — ${anomaly.name}.`);
      }
    }
  },
  onClick(sx, sy) {
    if (state.mode !== 'playing') return;
    const w = screenToWorld(sx, sy);
    // Clicking a planet sets a course to it and aims the scanner.
    for (const p of state.world.planets) {
      if (Math.hypot(p.x - w.x, p.y - w.y) < p.radius + 34) {
        const dx = p.x - state.ship.x;
        const dy = p.y - state.ship.y;
        const d = Math.hypot(dx, dy) || 1;
        state.waypoint = { x: p.x - (dx / d) * (p.radius + 60), y: p.y - (dy / d) * (p.radius + 60) };
        if (!p.scanned) aimScan(state.scan, p, 'planet');
        return;
      }
    }
    for (const s of state.world.stations) {
      if (Math.hypot(s.x - w.x, s.y - w.y) < 60) {
        state.waypoint = { x: s.x - 80, y: s.y + 40 };
        return;
      }
    }
    state.waypoint = w;
  },
});

function updatePrompt() {
  const ship = state.ship;
  // A scan already running outranks the "press E" hint for the same
  // planet — the prompt should say hold steady, not start again.
  if (state.scan.target) {
    state.prompt = `Scanning ${state.scan.target.name}… hold steady`;
    return;
  }
  const station = nearestStation(state.world, ship.x, ship.y, 110);
  if (station) {
    state.prompt = `Press E to dock at ${station.name} — refuel · repair · sell ore`;
    return;
  }
  const planet = nearestScannable(state.world, ship.x, ship.y, SCAN_RANGE);
  if (planet) {
    state.prompt = `Press E to scan ${planet.name} (${planet.type})`;
    return;
  }
  if (ship.fuel < 25) {
    state.prompt = 'Fuel low — find a station or a green fuel pod';
    return;
  }
  state.prompt = '';
}

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++;

  if (state.mode === 'playing') {
    state.time += dt;
    state.clock = formatClock(state.time);
    if (state.messageT > 0) {
      state.messageT -= dt;
      if (state.messageT <= 0) state.message = '';
    }
    const ship = state.ship;
    const event = updateShip(ship, state.world, input.keys, state.waypoint, dt, addLog);
    if (event === 'hit') sfx.hit();
    if (event === 'pod') sfx.pickup();
    if (updateMining(ship, state.world, input.keys, dt, addLog) === 'mining') {
      // Gold sparks fly off the rock face while the laser chews ore.
      if (frames % 6 === 0) {
        for (let i = 0; i < 3; i++) {
          state.sparks.push({
            x: ship.x + Math.cos(ship.angle) * 20,
            y: ship.y + Math.sin(ship.angle) * 20,
            vx: (Math.random() - 0.5) * 220,
            vy: (Math.random() - 0.5) * 220,
            life: 0.5,
          });
        }
      }
      if (frames % 30 === 0) sfx.pickup();
    }
    const scanEvent = updateScan(state.scan, ship, state.world, dt, addLog, (kind, name) => {
      // A discovery lands: a big banner, not just a log line.
      if (kind === 'planet') {
        state.banner = { text: `${name.toUpperCase()} CHARTED`, sub: '+100 survey — the sector map grows.', t: 3 };
      } else {
        state.banner = { text: 'ANOMALY CHARTED', sub: '+40 survey, +10 credits.', t: 3 };
      }
      sfx.discovery();
    });
    if (scanEvent === 'scanning' && frames % 45 === 0) sfx.scanTick();
    updatePrompt();

    // The thrust trail follows the ship's tail and fades fast.
    if (ship.thrusting) {
      state.trail.push({
        x: ship.x - Math.cos(ship.angle) * 20,
        y: ship.y - Math.sin(ship.angle) * 20,
        life: 0.6,
      });
      if (state.trail.length > 42) state.trail.shift();
    }
    for (const t of state.trail) t.life -= dt * 1.6;
    state.trail = state.trail.filter((t) => t.life > 0);
    for (const s of state.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 2;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);
    if (state.banner) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }

    // Arrival clears the waypoint.
    if (state.waypoint && Math.hypot(state.waypoint.x - ship.x, state.waypoint.y - ship.y) < 26) {
      state.waypoint = null;
    }
    if (ship.surveyed >= PLANET_COUNT) {
      endGame('', true);
    } else if (ship.fuel <= 0) {
      endGame('Out of fuel — the Kestrel drifts dark between the stars. Plan the route, watch the tank.', false);
    } else if (ship.hull <= 0) {
      endGame('Hull breached — the Kestrel came apart in the belt. The belt always wins a careless pilot.', false);
    }
  }

  // The camera follows the ship on a spring, clamped to the sector —
  // a snap cut on every frame would make the drift feel dead. Staged
  // screenshots snap instead, so their framing is exact from frame one.
  const targetX = Math.max(0, Math.min(WORLD_W - VIEW_W, state.ship.x - VIEW_W / 2));
  const targetY = Math.max(0, Math.min(WORLD_H - VIEW_H, state.ship.y - VIEW_H / 2));
  if (shotName) {
    state.camera.x = targetX;
    state.camera.y = targetY;
  } else {
    const k = 1 - Math.exp(-6 * dt);
    state.camera.x += (targetX - state.camera.x) * k;
    state.camera.y += (targetY - state.camera.y) * k;
  }

  drawGame(ctx, state);

  if (shotName && frames === 3) window.__shotReady = true;
  if (!shotName && frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}

resetGame();
if (shotName) applyShot(state, shotName);
requestAnimationFrame(frame);
