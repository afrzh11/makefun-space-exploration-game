// Vela Survey — the hand-in program. It takes this directory's game/
// folder (plain static files a desktop browser loads offline: the
// canvas game and its ES modules, no library, no network request) and
// the four screenshots beside it, copies them into the output
// directory, and writes the dossier.json the judge reads, built with
// the vendored make.fun library.
//
// Try it locally first: `node serve.ts`, then http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output, so a local run looks like:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The scorer's own caps, in the same words the dossier builder uses:
// game/ at most 993 files and 48 MiB, at most 4 screenshots of 256 KiB
// each, and dossier.json at most 1.5 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const root = fileURLToPath(new URL('.', import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function handIn() {
  mkdirSync(dest, { recursive: true });
  cpSync(join(root, 'game'), join(dest, 'game'), { recursive: true });
  const shotDir = join(dest, 'screenshots');
  mkdirSync(shotDir, { recursive: true });
  if (existsSync(join(root, 'screenshots'))) {
    cpSync(join(root, 'screenshots'), shotDir, { recursive: true });
  }
  const dossier = buildDossier(dest, caps);
  const dossierPath = join(dest, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const bytes = statSync(dossierPath).size;
  const shots = readdirSync(shotDir).length;
  console.log(`wrote ${dossierPath} (${bytes} bytes, ${shots} screenshots)`);
}

try {
  handIn();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
