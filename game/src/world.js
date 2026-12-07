// Vela Survey — the sector itself: its starfield, its eight planets,
// its two stations, its asteroid belt, its fuel pods and its anomalies.
// Everything here is placed from one seed, so ?seed=1 always shows the
// same Vela sector.
import { WORLD_W, WORLD_H } from './config.js';
import { mulberry32, range } from './random.js';

// The eight worlds of the Vela sector. Each one is a place worth reaching:
// its scan pays survey data, and its sample pays ore or credits.
const PLANET_DEFS = [
  { name: 'Thalassa', type: 'Ocean World', color: '#2e7fd9', glow: '#7db8f0', radius: 46,
    sample: 'ore', bonus: 12, blurb: 'Liquid water under a thin sky — the first ocean found in the sector.' },
  { name: 'Pyrrhos', type: 'Volcanic World', color: '#c94b2a', glow: '#f08a4b', radius: 38,
    sample: 'ore', bonus: 16, blurb: 'Rivers of cooling lava; the crust is rich in heavy metals.' },
  { name: 'Aurelia', type: 'Ringed Giant', color: '#d9a45b', glow: '#f0cf8a', radius: 62,
    sample: 'credits', bonus: 20, blurb: 'A banded giant with shepherd moons in its rings.' },
  { name: 'Vesper', type: 'Desert World', color: '#c98f4e', glow: '#e8bd7d', radius: 40,
    sample: 'ore', bonus: 10, blurb: 'Dune seas and buried riverbeds — water was here once.' },
  { name: 'Nerida', type: 'Ice World', color: '#a8d4e6', glow: '#d8f0fa', radius: 36,
    sample: 'credits', bonus: 18, blurb: 'A frozen ocean cracked open by geysers of bright ice.' },
  { name: 'Ostrum', type: 'Jungle World', color: '#4da34d', glow: '#8ad18a', radius: 44,
    sample: 'credits', bonus: 22, blurb: 'A green canopy breathing under storm clouds.' },
  { name: 'Caldera', type: 'Barren Rock', color: '#8a8a92', glow: '#b8b8c0', radius: 32,
    sample: 'ore', bonus: 8, blurb: 'Cratered and airless, but its regolith hides rare earths.' },
  { name: 'Ivo', type: 'Storm World', color: '#7a5fd0', glow: '#b39df0', radius: 42,
    sample: 'credits', bonus: 24, blurb: 'A violet giant whose storms never stop turning.' },
];

const STATION_DEFS = [
  { name: 'Relay Halcyon', blurb: 'Survey relay — refuel, repair and sell ore here.' },
  { name: 'Depot Meridian', blurb: 'Supply depot — refuel, repair and sell ore here.' },
];

export function buildWorld(seed) {
  const rand = mulberry32(seed);

  // Eight soft nebula clouds drift behind the stars — the sector's colour.
  const nebulaColors = ['#2a3a7a', '#5a2a5a', '#1c5a4a', '#6b3a1c', '#3a2a6b', '#4a1c3a', '#7a3a6b', '#2a6b7a'];
  const nebulae = [];
  for (let i = 0; i < 8; i++) {
    nebulae.push({
      x: range(rand, 200, 2400), y: range(rand, 150, 1650),
      r: range(rand, 280, 540), color: nebulaColors[i % nebulaColors.length],
    });
  }

  // Three layers of background stars for parallax depth. A few of them
  // are bright hero stars with a cross flare; the rest are dust.
  const starColors = ['#cfe4ff', '#ffe9c4', '#ffd9d9', '#d8f0fa', '#e8d8ff'];
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 120 - layer * 20; i++) {
      const hero = layer === 0 && i % 17 === 0;
      stars.push({
        x: rand() * WORLD_W, y: rand() * WORLD_H,
        layer, size: hero ? 2.4 + rand() * 0.8 : 0.6 + rand() * (1.6 - layer * 0.4),
        bright: hero ? 1 : 0.35 + rand() * 0.65,
        color: starColors[Math.floor(rand() * starColors.length)],
        twinkle: rand() * Math.PI * 2,
        hero,
      });
    }
  }

  // Planets are hand-spread across the sector, then jittered by the seed.
  const spots = [
    [430, 380], [2150, 340], [1250, 300], [560, 1250],
    [2050, 1300], [1300, 1450], [900, 820], [1750, 900],
  ];
  const planets = PLANET_DEFS.map((def, i) => ({
    ...def,
    x: spots[i][0] + range(rand, -70, 70),
    y: spots[i][1] + range(rand, -60, 60),
    scanned: false,
    orbitPhase: rand() * Math.PI * 2,
  }));

  const stations = STATION_DEFS.map((def, i) => ({
    ...def,
    x: i === 0 ? 1300 : 700,
    y: i === 0 ? 950 : 620,
    radius: 26,
    spin: 0,
  }));

  // An asteroid belt arcs across the middle of the sector, plus strays.
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const a = range(rand, -0.5, 1.1);
    asteroids.push({
      x: 300 + a * 2000 + range(rand, -90, 90),
      y: 880 + Math.sin(a * 5.2) * 260 + range(rand, -70, 70),
      radius: range(rand, 8, 22),
      ore: Math.floor(range(rand, 4, 12)),
      spin: range(rand, -0.6, 0.6),
      phase: rand() * Math.PI * 2,
    });
  }

  // Fuel pods drift near the belt — a lifeline when the tank runs low.
  const pods = [];
  for (let i = 0; i < 6; i++) {
    pods.push({
      x: range(rand, 300, 2300), y: range(rand, 250, 1550),
      taken: false, bob: rand() * Math.PI * 2,
    });
  }

  // Anomalies are curiosities: scanning one pays a small bonus.
  const anomalies = [
    { x: 350, y: 1550, name: 'Signal Echo', found: false },
    { x: 2280, y: 900, name: 'Derelict Probe', found: false },
  ];

  return { stars, nebulae, planets, stations, asteroids, pods, anomalies, seed };
}

// The nearest unscanned planet inside scan range of a point, or null.
export function nearestScannable(world, x, y, rangePx) {
  let best = null;
  let bestD = rangePx;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(p.x - x, p.y - y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function nearestStation(world, x, y, rangePx) {
  for (const s of world.stations) {
    if (Math.hypot(s.x - x, s.y - y) < rangePx) return s;
  }
  return null;
}
