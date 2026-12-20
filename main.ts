// SLINGSPAN contest packager (Node 22 stdlib only, erasable TypeScript).
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyDirectory(srcDir: string, dstDir: string): void {
  if (!existsSync(srcDir)) throw new Error(`Missing required directory: ${srcDir}`);
  if (resolve(srcDir) === resolve(dstDir)) return;
  rmSync(dstDir, { recursive: true, force: true });
  cpSync(srcDir, dstDir, { recursive: true });
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyDirectory(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
copyDirectory(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

const dossierBytes = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
console.log(`SLINGSPAN packaged to ${OUTPUT_DIR} (dossier.json: ${dossierBytes.length} bytes)`);
