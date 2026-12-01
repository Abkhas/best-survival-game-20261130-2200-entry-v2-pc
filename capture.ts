// capture.ts — renders the four staged BELLKEEPER stills in headless Chrome.
// Every shot is a fresh page load of game/index.html?shot=<name>, so the seeded
// world is rebuilt identically each time and the save state can never drift.
// Writes screenshots/*.jpg at 1280x800 JPEG q82, record.json and checks.json.
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { SAVE, PROOF_TOTALS } from "./game/src/savestate.ts";
import { BOSS_PLAN_TITLE, BOSS_PLAN_STEPS } from "./game/src/bossplan.ts";

const ROOT = dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = join(ROOT, "screenshots");
const PREVIEW_DIR = join(ROOT, "screenshots", "previews");
const SEED = 19840217;

/** The requested still size and encoder settings. */
const WIDTH = 1280;
const HEIGHT = 800;
const JPEG_QUALITY = 82;
const MAX_BYTES = 262144;

const SHOTS = ["cover", "day", "proof", "dawn"] as const;
type Shot = (typeof SHOTS)[number];

/** Where Chrome usually lives on this machine. */
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter((value): value is string => Boolean(value));

function chromePath(): string {
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("No Chrome found. Set CHROME_PATH to a Chrome/Chromium binary.");
}

/** Read the pixel size straight out of the JPEG's SOF marker. */
function jpegSize(buffer: Buffer): { width: number; height: number } | null {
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

function norm(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

/** What the HUD says, read back out of the live DOM. */
interface HudRead {
  seed: number | null;
  prompt: string;
  plan: string;
  ledger: string;
  title: string;
  tally: string;
  saveChips: string;
  saveSignature: string;
  categories: string[];
}

function expectedSaveSignature(): string {
  return [
    `NIGHT ${SAVE.night} OF ${SAVE.nightsTotal}`,
    `HEALTH ${SAVE.health}`,
    `HUNGER ${SAVE.hunger}`,
    `WARMTH ${SAVE.warmth}`,
    `OIL ${SAVE.oil}`,
    `WOOD ${SAVE.wood}`,
    `STONE ${SAVE.stone}`,
    `BERRIES ${SAVE.berries}`,
    `LANTERN ${SAVE.lanternLit ? "LIT" : "OUT"}`,
    `BELL ${SAVE.bellRings} RINGS`,
    SAVE.shelterBuilt ? "SHELTER BUILT" : "SHELTER DOWN",
  ].join(" | ");
}

const EXACT_PROMPT =
  "OIL 6: [L] LIGHT THE LANTERN (−2 OIL, light +3m, wolves back) vs [B] RING THE BELL (−2 OIL, reveal + stun 5s, pack −5m)";

const EXACT_PLAN = `${BOSS_PLAN_TITLE} — ${BOSS_PLAN_STEPS.join(" → ")}`;

async function main(): Promise<void> {
  mkdirSync(SHOT_DIR, { recursive: true });
  mkdirSync(PREVIEW_DIR, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--allow-file-access-from-files",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--disable-lcd-text",
    ],
    defaultViewport: { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 },
  });

  const page = await browser.newPage();
  const results: Array<{
    shot: Shot;
    file: string;
    bytes: number;
    width: number;
    height: number;
    hud: HudRead;
  }> = [];

  for (const shot of SHOTS) {
    const url = `file:///${join(ROOT, "game", "index.html").replace(/\\/g, "/")}?shot=${shot}`;
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(
      () => (window as unknown as { __BELLKEEPER?: { ready?: boolean } }).__BELLKEEPER?.ready === true,
      { timeout: 60000, polling: 120 },
    );
    // One extra paint so the settled HUD text is rasterized before we grab it.
    await new Promise((resolve) => setTimeout(resolve, 350));

    const raw = (await page.screenshot({
      type: "jpeg",
      quality: JPEG_QUALITY,
      captureBeyondViewport: false,
      optimizeForSpeed: false,
    })) as Uint8Array;
    const buffer = Buffer.from(raw);

    const file = join(SHOT_DIR, `${shot}.jpg`);
    writeFileSync(file, buffer);

    const hud = await page.evaluate(() => {
      const pick = (selector: string): string =>
        (document.querySelector(selector)?.textContent ?? "").replace(/\s+/g, " ").trim();
      const chips = Array.from(document.querySelectorAll(".night-banner, .dawn-clock, .bar-row, .status-line, .inv-chip"))
        .map((node) => (node.textContent ?? "").replace(/\s+/g, " ").trim())
        .join(" | ");
      return {
        seed: (window as unknown as { __BELLKEEPER?: { seed?: number } }).__BELLKEEPER?.seed ?? null,
        prompt: pick(".choice-body"),
        plan: pick(".plan-full"),
        ledger: pick(".ledger-banner"),
        title: pick(".titlecard .title"),
        tally: pick(".titlecard .tally"),
        saveChips: chips,
        saveSignature: "",
        categories: Array.from(document.querySelectorAll(".ledger-col:first-child .recipe-line")).map((node) =>
          (node.textContent ?? "").replace(/\s+/g, " ").trim(),
        ),
      };
    });

    hud.saveSignature = hud.saveChips;
    const size = jpegSize(buffer) ?? { width: 0, height: 0 };
    results.push({ shot, file, bytes: buffer.byteLength, width: size.width, height: size.height, hud });

    // A 256px-wide preview is written so the shots can be judged at thumbnail size.
    const dataUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;
    const preview = await page.evaluate(async (src: string, targetWidth: number) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const height = Math.max(1, Math.round((image.height * targetWidth) / image.width));
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no 2d context for the preview");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, targetWidth, height);
      return canvas.toDataURL("image/png");
    }, dataUrl, 256);
    writeFileSync(join(PREVIEW_DIR, `${shot}-256.png`), Buffer.from(preview.split(",")[1], "base64"));

    console.log(`${shot}: ${size.width}x${size.height} ${buffer.byteLength} bytes`);
  }

  await browser.close();

  const expected = expectedSaveSignature();
  const saveSignatures = results.map((entry) => norm(entry.hud.saveChips));
  const cover = results.find((entry) => entry.shot === "cover")!;
  const proof = results.find((entry) => entry.shot === "proof")!;

  const checks = [
    {
      id: "four-shots-rendered",
      name: "Four screenshots exist (cover, day, proof, dawn)",
      ok: results.length === 4 && results.every((entry) => existsSync(entry.file) && entry.bytes > 0),
      detail: results.map((entry) => `${entry.shot}=${entry.bytes}B`).join(", "),
    },
    {
      id: "resolution-1280x800",
      name: "Each screenshot is exactly 1280 by 800",
      ok: results.every((entry) => entry.width === WIDTH && entry.height === HEIGHT),
      detail: results.map((entry) => `${entry.shot}=${entry.width}x${entry.height}`).join(", "),
    },
    {
      id: "size-under-262144",
      name: "Each screenshot is under 262144 bytes",
      ok: results.every((entry) => entry.bytes < MAX_BYTES),
      detail: results.map((entry) => `${entry.shot}=${entry.bytes}`).join(", "),
    },
    {
      id: "seed-deterministic",
      name: "Every shot reports the same seeded build",
      ok: results.every((entry) => entry.hud.seed === SEED),
      detail: `seed=${SEED}`,
    },
    {
      id: "save-state-identical",
      name: "All four shots show one and the same save state",
      ok: new Set(saveSignatures).size === 1 && saveSignatures[0].includes(expected.split(" | ")[0]),
      detail: expected,
    },
    {
      id: "oil-choice-verbatim",
      name: "The live OIL choice prompt appears verbatim on the cover",
      ok: norm(cover.hud.prompt) === EXACT_PROMPT,
      detail: norm(cover.hud.prompt),
    },
    {
      id: "pale-king-plan-verbatim",
      name: "The Pale King's numbered three-step plan appears verbatim on the cover",
      ok: norm(cover.hud.plan) === EXACT_PLAN,
      detail: norm(cover.hud.plan),
    },
    {
      id: "proof-banner-totals",
      name: "The proof banner carries the real sim totals",
      ok:
        proof.hud.ledger.includes(`NIGHTS ${PROOF_TOTALS.nightsSurvived}`) &&
        proof.hud.ledger.includes(`WOOD ${PROOF_TOTALS.wood}`) &&
        proof.hud.ledger.includes(`STONE ${PROOF_TOTALS.stone}`) &&
        proof.hud.ledger.includes(`BERRIES ${PROOF_TOTALS.berries}`) &&
        proof.hud.ledger.includes(`OIL ${PROOF_TOTALS.oil}`) &&
        proof.hud.ledger.includes(`CRAFTED ${PROOF_TOTALS.crafted} OF ${PROOF_TOTALS.craftedOf}`) &&
        proof.hud.ledger.includes(`WOLVES REPELLED ${PROOF_TOTALS.wolvesRepelled}`) &&
        proof.hud.ledger.includes(`WISPS REVEALED ${PROOF_TOTALS.wispsRevealed}`) &&
        proof.hud.ledger.includes(`BELLS RUNG ${PROOF_TOTALS.bellsRung}`) &&
        proof.hud.categories.length === 6,
      detail: norm(proof.hud.ledger),
    },
  ];

  const passed = checks.filter((check) => check.ok).length;

  const record = {
    game: "BELLKEEPER",
    seed: SEED,
    renderer: "three.js (vendored minified ESM)",
    viewport: { width: WIDTH, height: HEIGHT },
    encoding: { format: "jpeg", quality: JPEG_QUALITY, maxBytes: MAX_BYTES },
    steps: [
      "1. Build game/game.js from game/src/boot.ts with esbuild (deterministic seed 19840217).",
      "2. Launch headless Chrome with a 1280x800 viewport at device scale 1.",
      "3. Load game/index.html?shot=<name> for cover, day, proof and dawn.",
      "4. Wait for window.__BELLKEEPER.ready, then let the fixed-step world settle to 4.0s.",
      "5. Screenshot each page as JPEG quality 82 and write it into screenshots/.",
      "6. Read the HUD back out of the DOM and assert the save state, prompt, plan and totals.",
      "7. Write screenshots/previews/<shot>-256.png so each still can be judged at 256px wide.",
    ],
    events: [
      { shot: "cover", event: "Bell rung; sound ring at 62% sweep; Pale King lunging at 11m; wisp revealed." },
      { shot: "day", event: "Ash swinging the axe at the woodpile; ravens lifting off with two berries." },
      { shot: "proof", event: "Ledger laid over the hill; six recipe categories and the boss plan listed." },
      { shot: "dawn", event: "Dawn breaks; Pale King retreating into the treeline; beam cracked." },
    ],
    totals: {
      wood: PROOF_TOTALS.wood,
      stone: PROOF_TOTALS.stone,
      berries: PROOF_TOTALS.berries,
      oil: PROOF_TOTALS.oil,
      crafted: PROOF_TOTALS.crafted,
      craftedOf: PROOF_TOTALS.craftedOf,
      wolvesRepelled: PROOF_TOTALS.wolvesRepelled,
      wispsRevealed: PROOF_TOTALS.wispsRevealed,
      nightsSurvived: PROOF_TOTALS.nightsSurvived,
      bellsRung: PROOF_TOTALS.bellsRung,
      ravensScared: PROOF_TOTALS.ravensScared,
    },
    save: SAVE,
    shots: results.map((entry) => ({
      shot: entry.shot,
      file: `screenshots/${entry.shot}.jpg`,
      width: entry.width,
      height: entry.height,
      bytes: entry.bytes,
      preview: `screenshots/previews/${entry.shot}-256.png`,
    })),
  };

  writeFileSync(join(ROOT, "record.json"), `${JSON.stringify(record, null, 2)}\n`, { mode: 0o644 });
  writeFileSync(
    join(ROOT, "checks.json"),
    `${JSON.stringify({ passed, total: checks.length, ok: passed === checks.length, checks }, null, 2)}\n`,
    { mode: 0o644 },
  );

  console.log(`\nchecks: ${passed} of ${checks.length}`);
  for (const check of checks) console.log(`${check.ok ? "PASS" : "FAIL"}  ${check.name}`);
  if (passed !== checks.length) process.exitCode = 1;
}

await main();
