// Vela Survey — scanning. Hold a steady course inside a planet's scan
// range and the survey fills in; a finished scan writes itself into the
// discovery log, pays survey data, and hands over the planet's sample.
// Anomalies pay a smaller bonus the same way.
import { SCAN_RANGE, SCAN_TIME, SURVEY_PER_PLANET } from './config.js';

export function newScanState() {
  return { target: null, progress: 0, kind: 'planet' };
}

// Aim the scanner at a planet (or null to put it away).
export function aimScan(scan, target, kind) {
  if (scan.target !== target) {
    scan.target = target;
    scan.kind = kind || 'planet';
    scan.progress = 0;
  }
}

export function updateScan(scan, ship, world, dt, log, onDiscovery) {
  if (!scan.target) return null;
  const t = scan.target;
  const d = Math.hypot(t.x - ship.x, t.y - ship.y) - (t.radius || 0);
  if (d > SCAN_RANGE || ship.fuel <= 0) {
    // Drifted out of range: the scan fades, it does not snap off.
    scan.progress = Math.max(0, scan.progress - dt / SCAN_TIME);
    if (scan.progress === 0 && d > SCAN_RANGE) scan.target = null;
    return null;
  }
  scan.progress += dt / SCAN_TIME;
  if (scan.progress < 1) return 'scanning';
  scan.progress = 0;
  scan.target = null;

  if (scan.kind === 'anomaly') {
    t.found = true;
    ship.survey += 40;
    ship.credits += 10;
    log(`Anomaly charted — ${t.name}: +40 survey, +10 credits.`);
    onDiscovery('anomaly', t.name);
    return 'discovery';
  }

  t.scanned = true;
  ship.surveyed += 1;
  ship.survey += SURVEY_PER_PLANET;
  if (t.sample === 'ore') {
    ship.ore = Math.min(40, ship.ore + t.bonus);
    log(`Scanned ${t.name} (${t.type}): +${SURVEY_PER_PLANET} survey, +${t.bonus} ore samples. ${t.blurb}`);
  } else {
    ship.credits += t.bonus;
    log(`Scanned ${t.name} (${t.type}): +${SURVEY_PER_PLANET} survey, +${t.bonus} credits in samples. ${t.blurb}`);
  }
  onDiscovery('planet', t.name);
  return 'discovery';
}
