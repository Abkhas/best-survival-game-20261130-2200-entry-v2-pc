/**
 * makefun-game.ts — the make.fun game kit (vendored, copied unchanged).
 *
 * This file is the canonical kit helper. `main.ts` imports `buildDossier`
 * from the copy under `game/vendor/makefun-game.ts` and writes the result to
 * `/output/dossier.json`. Nothing in this file reads the filesystem or the
 * clock, so the dossier is a pure function of the arguments it is handed.
 */

export type DossierValue = string | number | boolean | null;

export interface DossierScreenshot {
  /** File name inside the screenshots folder. */
  file: string;
  /** Human title of the staged shot. */
  title: string;
  /** One line describing what the shot shows. */
  caption: string;
  width: number;
  height: number;
  /** Encoded byte size on disk. */
  bytes: number;
  format: string;
}

export interface DossierSave {
  night: number;
  nightsTotal: number;
  health: number;
  hunger: number;
  warmth: number;
  oil: number;
  wood: number;
  stone: number;
  berries: number;
  lantern: string;
  bellRings: number;
  shelter: string;
}

export interface DossierTotals {
  nightsSurvived: number;
  wood: number;
  stone: number;
  berries: number;
  oil: number;
  crafted: number;
  recipesTotal: number;
  wolvesRepelled: number;
  wispsRevealed: number;
  bellsRung: number;
  ravensScared: number;
}

export interface DossierRecipeCategory {
  name: string;
  count: number;
  recipes: string[];
}

export interface DossierBossPlan {
  name: string;
  scale: number;
  steps: string[];
}

export interface DossierInput {
  title: string;
  slug: string;
  seed: number;
  /** ISO timestamp supplied by the caller so the dossier stays reproducible. */
  builtAt: string;
  screenshots: DossierScreenshot[];
  save: DossierSave;
  totals: DossierTotals;
  materials: string[];
  recipes: DossierRecipeCategory[];
  boss: DossierBossPlan;
  checks: { passed: number; total: number };
  notes?: string[];
}

export interface Dossier extends DossierInput {
  format: "make.fun/dossier@1";
  screenshotCount: number;
  recipeCount: number;
  materialCount: number;
}

/** Guard rails the kit enforces before a dossier is considered shippable. */
export const DOSSIER_LIMITS = {
  maxScreenshotBytes: 262144,
  requiredWidth: 1280,
  requiredHeight: 800,
} as const;

/**
 * Assemble the dossier object that ships beside the game. The caller writes it
 * with `writeFileSync` so the file lands with mode 0644.
 */
export function buildDossier(input: DossierInput): Dossier {
  const recipeCount = input.recipes.reduce((sum, category) => sum + category.count, 0);

  const dossier: Dossier = {
    format: "make.fun/dossier@1",
    title: input.title,
    slug: input.slug,
    seed: input.seed,
    builtAt: input.builtAt,
    screenshots: input.screenshots,
    screenshotCount: input.screenshots.length,
    save: input.save,
    totals: input.totals,
    materials: input.materials,
    materialCount: input.materials.length,
    recipes: input.recipes,
    recipeCount,
    boss: input.boss,
    checks: input.checks,
  };

  if (input.notes !== undefined) dossier.notes = input.notes;

  return dossier;
}

/** Serialize a dossier for disk: two-space JSON with a trailing newline. */
export function serializeDossier(dossier: Dossier): string {
  return `${JSON.stringify(dossier, null, 2)}\n`;
}

/** A dossier is valid when every shot matches the kit's size contract. */
export function validateDossier(dossier: Dossier): string[] {
  const problems: string[] = [];

  if (dossier.screenshots.length !== 4) {
    problems.push(`expected 4 screenshots, found ${dossier.screenshots.length}`);
  }

  for (const shot of dossier.screenshots) {
    if (shot.width !== DOSSIER_LIMITS.requiredWidth) {
      problems.push(`${shot.file}: width ${shot.width} !== ${DOSSIER_LIMITS.requiredWidth}`);
    }
    if (shot.height !== DOSSIER_LIMITS.requiredHeight) {
      problems.push(`${shot.file}: height ${shot.height} !== ${DOSSIER_LIMITS.requiredHeight}`);
    }
    if (shot.bytes > DOSSIER_LIMITS.maxScreenshotBytes) {
      problems.push(`${shot.file}: ${shot.bytes} bytes exceeds ${DOSSIER_LIMITS.maxScreenshotBytes}`);
    }
  }

  if (dossier.recipeCount !== 48) {
    problems.push(`expected 48 recipes, found ${dossier.recipeCount}`);
  }
  if (dossier.materialCount !== 12) {
    problems.push(`expected 12 materials, found ${dossier.materialCount}`);
  }

  return problems;
}
