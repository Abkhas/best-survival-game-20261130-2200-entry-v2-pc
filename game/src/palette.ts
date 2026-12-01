// palette.ts — one place for every colour in the game. Night is cold blue,
// fire is the only warm thing, and the gold accent is sampled from the fire.

export const PALETTE = {
  nightSkyTop: "#080c18",
  nightSkyMid: "#101a2e",
  nightSkyHorizon: "#1d2a3f",
  daySkyTop: "#4f6f96",
  daySkyMid: "#8fa8bd",
  daySkyHorizon: "#cfd3c4",
  dawnSkyTop: "#1a1b33",
  dawnSkyMid: "#6b4a5c",
  dawnSkyHorizon: "#e0975a",

  fogNight: "#0b1020",
  fogDay: "#a9b4b6",
  fogDawn: "#5d4a55",

  ground: "#1a1d1a",
  groundDay: "#3b4432",
  groundDawn: "#2a2620",
  rock: "#3a3d40",
  pineDark: "#0d1a16",
  pineDay: "#22382a",
  pineLight: "#2f4a35",

  wood: "#4a3524",
  woodLight: "#6b4c31",
  parchment: "#e8d9b8",
  parchmentDark: "#cbb489",

  fireCore: "#fffbe8",
  fireMid: "#ffd166",
  fireOuter: "#ff8c42",
  fireDeep: "#c1440e",
  gold: "#e0a83c",
  goldDeep: "#8a5a1e",
  goldPale: "#f5d78a",

  oil: "#c9a227",
  blood: "#8d2b2b",
  pale: "#e6e2d6",
  wisp: "#9fe8ff",
  wolfEye: "#ffb02e",
  kingEye: "#c8f0ff",
  outline: "#05070a",
  silhouette: "#070b12",
} as const;

/** Gold accent is the colour of the fire — used on every plaque. */
export const ACCENT = PALETTE.gold;
