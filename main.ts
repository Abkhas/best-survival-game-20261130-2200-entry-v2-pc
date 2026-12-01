// main.ts — the one command that ships BELLKEEPER.
//
// It rebuilds the game bundle, re-renders the four staged stills, then stages a
// self-contained copy of the game and the screenshots under /output, with a
// machine-readable dossier beside them. Every path is anchored to this file so
// the command behaves the same from any working directory.
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  validateDossier,
  type DossierScreenshot,
} from "./vendor/makefun-game.ts";
import { SAVE, MATERIALS, PROOF_TOTALS } from "./game/src/savestate.ts";
import { RECIPES, TOTAL_RECIPES } from "./game/src/recipes.ts";
import { BOSS_NAME, BOSS_SCALE, BOSS_PLAN_STEPS } from "./game/src/bossplan.ts";

/** Everything is resolved from the location of this file, never from cwd. */
const PROJECT_ROOT = dirname(fileURLToPath(import.meta.url));
const GAME_DIR = join(PROJECT_ROOT, "game");
const SHOT_DIR = join(PROJECT_ROOT, "screenshots");
const BUILD_SCRIPT = join(PROJECT_ROOT, "tools", "build-game.mjs");
const CAPTURE_SCRIPT = join(PROJECT_ROOT, "capture.ts");
const CHECKS_FILE = join(PROJECT_ROOT, "checks.json");

const OUTPUT_DIR = "/output";
const OUTPUT_GAME_DIR = join(OUTPUT_DIR, "game");
const OUTPUT_SHOT_DIR = join(OUTPUT_DIR, "screenshots");
const DOSSIER_FILE = join(OUTPUT_DIR, "dossier.json");

const TITLE = "BELLKEEPER";
const SLUG = "bellkeeper";
const SEED = 19840217;
const BUILT_AT = "2026-12-02T00:00:00.000Z";
const SHOT_WIDTH = 1280;
const SHOT_HEIGHT = 800;
const MAX_SHOT_BYTES = 262144;
const FILE_MODE = 0o644;

interface ShotNote {
  file: string;
  title: string;
  caption: string;
}

const SHOT_NOTES: ShotNote[] = [
  {
    file: "cover.jpg",
    title: "Cover — the bell rings",
    caption: "Sound ring at 62% sweep; the Pale King lunges at 11m and a wisp is revealed.",
  },
  {
    file: "day.jpg",
    title: "Day — the woodpile",
    caption: "Ash swings the axe at the woodpile while ravens lift off with two berries.",
  },
  {
    file: "proof.jpg",
    title: "Proof — the ledger",
    caption: "All 48 recipes in six categories, the King's plan and the real sim totals.",
  },
  {
    file: "dawn.jpg",
    title: "Dawn — the King retreats",
    caption: "Dawn breaks over the hill; the crowned Pale King retreats into the treeline.",
  },
];

/** Read the pixel size out of a JPEG's start-of-frame marker. */
function readJpegSize(buffer: Buffer): { width: number; height: number } | null {
  let index = 2;
  while (index + 9 < buffer.length) {
    if (buffer[index] !== 0xff) {
      index += 1;
      continue;
    }
    const marker = buffer[index + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      index += 2;
      continue;
    }
    const length = buffer.readUInt16BE(index + 2);
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      return { height: buffer.readUInt16BE(index + 5), width: buffer.readUInt16BE(index + 7) };
    }
    index += 2 + length;
  }
  return null;
}

/** Give every file in a copied tree the release mode. */
function setTreeMode(root: string): void {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      setTreeMode(path);
    } else if (entry.isFile()) {
      chmodSync(path, FILE_MODE);
    }
  }
}

/** Copy a directory tree and give every copied file the release mode. */
function copyTree(source: string, target: string): void {
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
  setTreeMode(target);
}

/** Run one pipeline script with this same Node binary and stream its output. */
function runScript(script: string): void {
  execFileSync(process.execPath, [script], { cwd: PROJECT_ROOT, stdio: "inherit" });
}

function main(): void {
  runScript(BUILD_SCRIPT);
  runScript(CAPTURE_SCRIPT);

  const checks = JSON.parse(readFileSync(CHECKS_FILE, "utf8")) as {
    passed: number;
    total: number;
    ok: boolean;
  };
  if (!checks.ok) {
    throw new Error(`capture checks failed: ${checks.passed} of ${checks.total}`);
  }

  const screenshots: DossierScreenshot[] = SHOT_NOTES.map((note) => {
    const buffer = readFileSync(join(SHOT_DIR, note.file));
    const size = readJpegSize(buffer);
    if (!size) throw new Error(`${note.file}: not a readable JPEG`);
    if (size.width !== SHOT_WIDTH || size.height !== SHOT_HEIGHT) {
      throw new Error(`${note.file}: ${size.width}x${size.height}, expected ${SHOT_WIDTH}x${SHOT_HEIGHT}`);
    }
    if (buffer.byteLength > MAX_SHOT_BYTES) {
      throw new Error(`${note.file}: ${buffer.byteLength} bytes exceeds ${MAX_SHOT_BYTES}`);
    }
    return {
      file: note.file,
      title: note.title,
      caption: note.caption,
      width: size.width,
      height: size.height,
      bytes: buffer.byteLength,
      format: "jpeg",
    };
  });

  mkdirSync(OUTPUT_DIR, { recursive: true });
  mkdirSync(OUTPUT_SHOT_DIR, { recursive: true });
  copyTree(GAME_DIR, OUTPUT_GAME_DIR);
  copyTree(SHOT_DIR, OUTPUT_SHOT_DIR);

  const dossier = buildDossier({
    title: TITLE,
    slug: SLUG,
    seed: SEED,
    builtAt: BUILT_AT,
    screenshots,
    save: {
      night: SAVE.night,
      nightsTotal: SAVE.nightsTotal,
      health: SAVE.health,
      hunger: SAVE.hunger,
      warmth: SAVE.warmth,
      oil: SAVE.oil,
      wood: SAVE.wood,
      stone: SAVE.stone,
      berries: SAVE.berries,
      lantern: SAVE.lanternLit ? "LIT" : "OUT",
      bellRings: SAVE.bellRings,
      shelter: SAVE.shelterBuilt ? "BUILT" : "DOWN",
    },
    totals: {
      nightsSurvived: PROOF_TOTALS.nightsSurvived,
      wood: PROOF_TOTALS.wood,
      stone: PROOF_TOTALS.stone,
      berries: PROOF_TOTALS.berries,
      oil: PROOF_TOTALS.oil,
      crafted: PROOF_TOTALS.crafted,
      recipesTotal: TOTAL_RECIPES,
      wolvesRepelled: PROOF_TOTALS.wolvesRepelled,
      wispsRevealed: PROOF_TOTALS.wispsRevealed,
      bellsRung: PROOF_TOTALS.bellsRung,
      ravensScared: PROOF_TOTALS.ravensScared,
    },
    materials: MATERIALS.map((material) => material.key),
    recipes: RECIPES.map((category) => ({
      name: category.name,
      count: category.recipes.length,
      recipes: category.recipes.map((recipe) => recipe.name),
    })),
    boss: { name: BOSS_NAME, scale: BOSS_SCALE, steps: BOSS_PLAN_STEPS },
    checks: { passed: checks.passed, total: checks.total },
    notes: [
      "Four staged stills at 1280x800, JPEG quality 82.",
      "One oil pool funds either the lantern or the bell; never both.",
    ],
  });

  const problems = validateDossier(dossier);
  if (problems.length > 0) throw new Error(`dossier invalid: ${problems.join("; ")}`);

  writeFileSync(DOSSIER_FILE, `${JSON.stringify(dossier, null, 2)}\n`, { mode: FILE_MODE });
  chmodSync(DOSSIER_FILE, FILE_MODE);

  const bytes = screenshots.map((shot) => `${shot.file}=${shot.bytes}`).join(", ");
  console.log(`dossier: ${dossier.screenshotCount} shots, ${dossier.recipeCount} recipes, checks ${checks.passed}/${checks.total}`);
  console.log(`output: ${OUTPUT_DIR} (game/, screenshots/, dossier.json)`);
  console.log(`screenshots: ${bytes}`);
}

main();
