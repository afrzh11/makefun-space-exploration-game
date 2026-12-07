// Vela Survey — staged states for the entry's screenshots. Each shot is
// a real render of the game's own code, frozen at a moment that shows
// the game at its best: the cover (two worlds, two stations and the
// belt in one frame), a flight past the ringed giant, a scan of the
// storm world, and a sector almost fully charted. The game reads
// ?shot=<name>&seed=1.
export function applyShot(state, name) {
  const ship = state.ship;
  const world = state.world;
  const addLog = state.addLog;

  // Stamp a log line at a chosen mission time, so the clock reads
  // lived-in (06:12) instead of 00:00 in every staged shot. The HUD
  // clock follows the last time set here.
  function logAt(seconds, text) {
    state.time = seconds;
    addLog(text);
  }

  // A short thrust trail behind the ship, so a frozen shot still reads
  // as a ship in motion.
  function seedTrail() {
    state.fx.seedTrail(ship);
  }

  if (name === 'cover') {
    // The cover: the densest single frame — Caldera's barren rock
    // mid-scan, Ivo's storm giant and Relay Halcyon in the same view,
    // Depot Meridian and the belt below, the Kestrel big at centre
    // with its trail, HUD, objective banner, log and sector map all
    // on screen at once.
    state.mode = 'playing';
    const p = world.planets[6]; // Caldera
    ship.x = 1200;
    ship.y = 800;
    ship.vx = 0;
    ship.vy = 0;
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
    state.scan.progress = 0.85;
    state.waypoint = { x: p.x - 100, y: p.y + 30 };
    seedTrail();
    logAt(362, 'Scanned Thalassa, Ocean World: +100 survey, +12 ore.');
    logAt(365, 'Scanned Vesper, Desert World: +100 survey, +10 ore.');
    logAt(368, 'Scanned Nerida, Ice World: +100 survey, +18 credits.');
    logAt(370, 'Mined 9 ore from the belt — hold is filling up.');
    logAt(372, 'Docked at Relay Halcyon: refuelled, -4 credits.');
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
    // Flight past the ringed giant: Aurelia hangs top-centre, Caldera
    // and the belt fill the lower frame, a fuel pod drifts above —
    // the Kestrel mid-route with its trail streaming behind it.
    state.mode = 'playing';
    const p = world.planets[2]; // Aurelia
    ship.x = 1300;
    ship.y = 560;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.atan2(p.y - ship.y, p.x - ship.x);
    ship.thrusting = true;
    ship.fuel = 78;
    ship.ore = 6;
    ship.credits = 34;
    ship.survey = 100;
    ship.surveyed = 1;
    world.planets[0].scanned = true;
    state.waypoint = { x: p.x - 90, y: p.y + 40 };
    seedTrail();
    logAt(271, 'Scanned Thalassa, Ocean World: +100 survey, +12 ore.');
    logAt(280, 'Mined 6 ore from the belt — hold is filling up.');
    return;
  }

  if (name === 'scan') {
    // The scan: the Kestrel holding steady on Ivo, the storm world,
    // beam live and pulse rings answering, with Nerida, Relay Halcyon
    // and two fuel pods in the same frame.
    state.mode = 'playing';
    const p = world.planets[7]; // Ivo
    ship.x = 1550;
    ship.y = 1030;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.atan2(p.y - ship.y, p.x - ship.x);
    ship.thrusting = true;
    ship.fuel = 64;
    ship.ore = 11;
    ship.credits = 41;
    ship.survey = 200;
    ship.surveyed = 2;
    world.planets[0].scanned = true;
    world.planets[3].scanned = true;
    state.scan.target = p;
    state.scan.kind = 'planet';
    state.scan.progress = 0.5;
    state.waypoint = { x: p.x - 100, y: p.y + 30 };
    seedTrail();
    logAt(312, 'Scanned Thalassa, Ocean World: +100 survey, +12 ore.');
    logAt(320, 'Scanned Vesper, Desert World: +100 survey, +10 ore.');
    logAt(327, 'Docked at Relay Halcyon: refuelled, -4 credits.');
    return;
  }

  if (name === 'survey') {
    // Seven of eight worlds charted: the Kestrel by Relay Halcyon,
    // Ivo the last uncharted world waiting out east, the belt and
    // both stations in frame, the log full of finished surveys.
    // (The ship sits clear of the fuel pod at (1208, 851), so the
    // staged frame stays exactly as staged — no mid-shot pickup.)
    state.mode = 'playing';
    const station = world.stations[0];
    ship.x = 1180;
    ship.y = 790;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0.2;
    ship.thrusting = true;
    ship.fuel = 82;
    ship.ore = 18;
    ship.credits = 86;
    ship.survey = 700;
    ship.surveyed = 7;
    world.planets.forEach((p, i) => { if (i !== 7) p.scanned = true; });
    state.waypoint = { x: world.planets[7].x - 100, y: world.planets[7].y + 30 };
    seedTrail();
    logAt(658, 'Scanned Aurelia, Ringed Giant: +100 survey, +20 credits.');
    logAt(664, 'Scanned Ostrum, Jungle World: +100 survey, +22 credits.');
    logAt(669, 'Anomaly charted — Derelict Probe: +40 survey, +10 credits.');
    logAt(673, 'Scanned Nerida, Ice World: +100 survey, +18 credits.');
    logAt(677, 'Docked at Depot Meridian: sold 14 ore for 42 credits.');
    logAt(680, 'One world left — Ivo, the Storm World, waits out east.');
    return;
  }

  state.mode = 'title';
}
