// Ember Beacon — hand-in program. Copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. Node 22 standard library only, no network, and the
// output is byte-for-byte identical on every run.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Start from a clean output directory so a stale file can never leak into the hand-in.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// The whole playable game and its screenshots, copied as plain files.
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// The dossier the scorer rebuilds and compares byte for byte.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// One line of proof on stdout: where the hand-in went and how big the dossier is,
// so a local run can be checked at a glance without opening the file.
console.log(`Ember Beacon hand-in written to ${outDir} (dossier.json ${dossier.length} bytes).`);
