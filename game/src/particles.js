// Vela Survey — the moving air of the game: the engine trail streaming
// off the Kestrel's tail, the gold sparks the mining laser throws off
// a rock face, and the big discovery banners. One store, ticked once a
// frame, painted in two layers: the trail under the ship, the sparks
// and the banner over it. Nothing here touches the world or the ship;
// it only remembers puffs, sparks and one banner at a time.
export function createParticles() {
  const puffs = [];
  const embers = [];
  let banner = null;

  // A frozen trail for staged screenshots: fourteen puffs laid out
  // behind the ship along its heading, the oldest one faintest, so a
  // still frame still reads as a ship in motion.
  function seedTrail(ship) {
    puffs.length = 0;
    for (let i = 1; i <= 14; i++) {
      puffs.push({
        x: ship.x - Math.cos(ship.angle) * 20 * i,
        y: ship.y - Math.sin(ship.angle) * 20 * i,
        life: 0.6 - i * 0.04,
      });
    }
  }

  // One puff at the tail while the engine burns, capped so a long burn
  // does not grow the list without bound.
  function emitTrail(ship) {
    puffs.push({
      x: ship.x - Math.cos(ship.angle) * 20,
      y: ship.y - Math.sin(ship.angle) * 20,
      life: 0.6,
    });
    if (puffs.length > 42) puffs.shift();
  }

  // Three embers off the ship's nose, flung in random directions, each
  // living half a second.
  function emitSparks(ship) {
    for (let i = 0; i < 3; i++) {
      embers.push({
        x: ship.x + Math.cos(ship.angle) * 20,
        y: ship.y + Math.sin(ship.angle) * 20,
        vx: (Math.random() - 0.5) * 220,
        vy: (Math.random() - 0.5) * 220,
        life: 0.5,
      });
    }
  }

  // A discovery lands as a banner, not just a log line: the world's
  // name in big letters and what it earned, held for three seconds.
  function showBanner(kind, name) {
    if (kind === 'planet') {
      banner = { text: `${name.toUpperCase()} CHARTED`, sub: '+100 survey — the sector map grows.', t: 3 };
    } else {
      banner = { text: 'ANOMALY CHARTED', sub: '+40 survey, +10 credits.', t: 3 };
    }
  }

  function clear() {
    puffs.length = 0;
    embers.length = 0;
    banner = null;
  }

  // Fade everything out; dead puffs and embers leave the lists.
  function tick(dt) {
    for (const p of puffs) p.life -= dt * 1.6;
    for (let i = puffs.length - 1; i >= 0; i--) {
      if (puffs[i].life <= 0) puffs.splice(i, 1);
    }
    for (const s of embers) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt * 2;
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      if (embers[i].life <= 0) embers.splice(i, 1);
    }
    if (banner) {
      banner.t -= dt;
      if (banner.t <= 0) banner = null;
    }
  }

  // The trail, drawn before the ship so the puffs sit behind the hull.
  function paintUnder(ctx, cam) {
    for (const p of puffs) {
      ctx.globalAlpha = Math.max(0, p.life) * 0.55;
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, 1 + p.life * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sparks streak away from the rock face; the banner crosses the
  // middle of the screen and fades with its remaining time.
  function paintOver(ctx, cam) {
    for (const s of embers) {
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.strokeStyle = '#ffc46b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - cam.x, s.y - cam.y);
      ctx.lineTo(s.x - cam.x - s.vx * 0.05, s.y - cam.y - s.vy * 0.05);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!banner || banner.t <= 0) return;
    ctx.globalAlpha = Math.min(1, banner.t);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ad18a';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(banner.text, 640, 300);
    if (banner.sub) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(banner.sub, 640, 332);
    }
    ctx.globalAlpha = 1;
  }

  return { seedTrail, emitTrail, emitSparks, showBanner, clear, tick, paintUnder, paintOver };
}
