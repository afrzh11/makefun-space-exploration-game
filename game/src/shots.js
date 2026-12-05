// Vela Survey — staged states for the entry's screenshots. Each shot is
// a real render of the game's own code, frozen at a moment that shows
// the game at its best: the cover (a scan in progress by Aurelia's
// rings), a flight, a scan, and a sector almost fully charted. The game
// reads ?shot=<name>&seed=1.
export function applyShot(state, name) {
  const ship = state.ship;
  const world = state.world;
  const addLog = state.addLog;

  // A short thrust trail behind the ship, so a frozen shot still reads
  // as a ship in motion.
  function seedTrail() {
    state.trail = [];
    for (let i = 1; i <= 14; i++) {
      state.trail.push({
        x: ship.x - Math.cos(ship.angle) * 20 * i,
        y: ship.y - Math.sin(ship.angle) * 20 * i,
        life: 0.6 - i * 0.04,
      });
    }
  }

  if (name === 'cover') {
    // The cover: the richest single frame — the Kestrel sweeping past
    // Aurelia's rings with the scan beam live, HUD, log and sector map
    // all on screen at once.
    state.mode = 'playing';
    const p = world.planets[2];
    ship.x = p.x - 260;
    ship.y = p.y + 150;
    ship.vx = 130;
    ship.vy = -30;
    ship.angle = Math.atan2(p.y - ship.y, p.x - ship.x);
    ship.thrusting = true;
    ship.fuel = 71;
    ship.hull = 88;
    ship.ore = 14;
    ship.credits = 52;
    ship.survey = 300;
    ship.surveyed = 3;
    world.planets[0].scanned = true;
    world.planets[3].scanned = true;
    world.planets[4].scanned = true;
    state.scan.target = p;
    state.scan.kind = 'planet';
    state.scan.progress = 0.65;
    state.waypoint = { x: p.x - 90, y: p.y + 40 };
    seedTrail();
    addLog('Scanned Thalassa (Ocean World): +100 survey, +12 ore samples.');
    addLog('Scanned Vesper (Desert World): +100 survey, +10 ore samples.');
    addLog('Scanned Nerida (Ice World): +100 survey, +18 credits in samples.');
    addLog('Mined 9 ore from the belt — hold is filling up.');
    addLog('Docked at Relay Halcyon: refuelled to full, -4 credits.');
    return;
  }

  if (name === 'start') {
    state.mode = 'title';
    const p = world.planets[0];
    ship.x = p.x - 260;
    ship.y = p.y + 120;
    ship.angle = -0.3;
    return;
  }

  if (name === 'flight') {
    state.mode = 'playing';
    const p = world.planets[2];
    ship.x = p.x - 300;
    ship.y = p.y + 160;
    ship.vx = 120;
    ship.vy = -40;
    ship.angle = -0.35;
    ship.thrusting = true;
    ship.fuel = 78;
    ship.ore = 6;
    ship.credits = 34;
    ship.survey = 100;
    ship.surveyed = 1;
    world.planets[0].scanned = true;
    state.waypoint = { x: p.x - 90, y: p.y + 40 };
    seedTrail();
    addLog('Scanned Thalassa (Ocean World): +100 survey, +12 ore samples.');
    addLog('Mined 6 ore from the belt — hold is filling up.');
    return;
  }

  if (name === 'scan') {
    state.mode = 'playing';
    const p = world.planets[1];
    ship.x = p.x - 150;
    ship.y = p.y + 60;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.atan2(p.y - ship.y, p.x - ship.x);
    ship.fuel = 64;
    ship.ore = 11;
    ship.credits = 41;
    ship.survey = 200;
    ship.surveyed = 2;
    world.planets[0].scanned = true;
    world.planets[3].scanned = true;
    state.scan.target = p;
    state.scan.kind = 'planet';
    state.scan.progress = 0.65;
    addLog('Scanned Thalassa (Ocean World): +100 survey, +12 ore samples.');
    addLog('Scanned Vesper (Desert World): +100 survey, +10 ore samples.');
    addLog('Docked at Relay Halcyon: refuelled to full, -4 credits.');
    return;
  }

  if (name === 'survey') {
    state.mode = 'playing';
    const station = world.stations[0];
    ship.x = station.x - 180;
    ship.y = station.y - 130;
    ship.vx = 40;
    ship.vy = -10;
    ship.angle = 0.2;
    ship.fuel = 82;
    ship.ore = 18;
    ship.credits = 86;
    ship.survey = 700;
    ship.surveyed = 7;
    world.planets.forEach((p, i) => { if (i !== 7) p.scanned = true; });
    state.waypoint = { x: world.planets[7].x - 100, y: world.planets[7].y + 30 };
    addLog('Scanned Aurelia (Ringed Giant): +100 survey, +20 credits.');
    addLog('Scanned Ostrum (Jungle World): +100 survey, +22 credits.');
    addLog('Anomaly charted — Derelict Probe: +40 survey, +10 credits.');
    addLog('Scanned Nerida (Ice World): +100 survey, +18 credits.');
    addLog('Docked at Depot Meridian: sold 14 ore for 42 credits.');
    addLog('One world left — Ivo, the Storm World, waits out east.');
    return;
  }

  state.mode = 'title';
}
