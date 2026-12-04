// Stellar Drift entrypoint (Node 22, standard library only): copy this
// repository's game/ and screenshots/ to /output and write
// /output/dossier.json with the vendored make.fun library, exactly as the
// gate rebuilds it. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: two runs write byte-identical output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; game/ over 993 entries or 48 MiB, or a path over 1000
// bytes; game/ counts beside /output's own 1000-entry cap).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(here, name);
  const dst = join(out, name);
  if (!existsSync(src)) {
    throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
  }
  // The gate holds plain files and directories only: refuse a symlink
  // here, with its path, instead of handing one to the scorer.
  assertNoSymlinks(src);
  cpSync(src, dst, { recursive: true });
}

/** Walk a tree and throw on the first symbolic link or special file. */
function assertNoSymlinks(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const st = lstatSync(path);
    if (st.isSymbolicLink() || (!st.isFile() && !st.isDirectory())) {
      throw new Error(`main.ts: ${path} is not a plain file or directory`);
    }
    if (st.isDirectory()) assertNoSymlinks(path);
  }
}

function countEntries(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countEntries(path);
      files += sub.files + 1;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

mkdirSync(out, { recursive: true });
copyTree('game');
mkdirSync(join(out, 'screenshots'), { recursive: true });
copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const game = countEntries(join(out, 'game'));
  const shots = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'))
    : [];
  console.error(
    [
      'main.ts: no dossier.json written: buildDossier refuses this entry.',
      `  game/: ${game.files} files, ${game.bytes} bytes`,
      `  screenshots/: ${shots.length} files (${shots.join(', ') || 'none'})`,
      `  (buildDossier stopped at: ${err.message})`,
    ].join('\n'),
  );
  process.exitCode = 1;
}
