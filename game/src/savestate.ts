// savestate.ts — the single save state shown on every screenshot.
// NIGHT 4 OF 12 · HEALTH 82 · HUNGER 64 · WARMTH 71 · OIL 6 · WOOD 18 ·
// STONE 11 · BERRIES 9 · LANTERN LIT · BELL 3 RINGS · SHELTER BUILT.
// The four staged shots must never disagree with this file.

export interface SaveState {
  night: number;
  nightsTotal: number;
  health: number;
  hunger: number;
  warmth: number;
  oil: number;
  wood: number;
  stone: number;
  berries: number;
  lanternLit: boolean;
  bellRings: number;
  shelterBuilt: boolean;
  /** Clock string shown under the night banner. */
  dawnIn: string;
}

export const SAVE: SaveState = {
  night: 4,
  nightsTotal: 12,
  health: 82,
  hunger: 64,
  warmth: 71,
  oil: 6,
  wood: 18,
  stone: 11,
  berries: 9,
  lanternLit: true,
  bellRings: 3,
  shelterBuilt: true,
  dawnIn: "1:58",
};

/** The 12 materials, in display order, with the save-state counts. */
export interface MaterialCount {
  key: string;
  count: number;
}

export const MATERIALS: MaterialCount[] = [
  { key: "WOOD", count: SAVE.wood },
  { key: "STONE", count: SAVE.stone },
  { key: "OIL", count: SAVE.oil },
  { key: "FIBRE", count: 14 },
  { key: "BONE", count: 6 },
  { key: "HIDE", count: 5 },
  { key: "IRON", count: 3 },
  { key: "GLASS", count: 2 },
  { key: "HERB", count: 7 },
  { key: "BERRY", count: SAVE.berries },
  { key: "FISH", count: 4 },
  { key: "FEATHER", count: 11 },
];

/** Proof-screen totals — real sim numbers, the same on every shot. */
export const PROOF_TOTALS = {
  nightsSurvived: 3,
  nightsTotal: 12,
  wood: 47,
  stone: 29,
  berries: 22,
  oil: 18,
  crafted: 12,
  craftedOf: 48,
  wolvesRepelled: 4,
  wispsRevealed: 6,
  bellsRung: 9,
  ravensScared: 2,
} as const;
