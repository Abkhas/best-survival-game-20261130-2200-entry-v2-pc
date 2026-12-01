// hud.ts — the painted HUD. Four edge clusters (night, boss plan, inventory,
// status) plus the live choice prompt. The centre of the frame stays the world.
import { SAVE, MATERIALS, PROOF_TOTALS } from "./savestate.ts";
import { BOSS_PLAN_TITLE, BOSS_PLAN_STEPS } from "./bossplan.ts";
import { RECIPES, TOTAL_RECIPES } from "./recipes.ts";
import { parchmentTexture, woodTexture } from "./textures.ts";
import type { ShotName } from "./stage.ts";

/**
 * The exact choice prompt. One oil pool, two uses that cancel each other out.
 * This string is the heart of the game and appears verbatim on the cover.
 */
export const CHOICE_PROMPT =
  "OIL 6: [L] LIGHT THE LANTERN (−2 OIL, light +3m, wolves back) vs [B] RING THE BELL (−2 OIL, reveal + stun 5s, pack −5m)";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function plaque(className: string): HTMLDivElement {
  const node = el("div", `plaque ${className}`);
  return node;
}

function dataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL("image/png");
}

function bar(label: string, value: number, max: number, oil = false): HTMLDivElement {
  const row = el("div", "bar-row");
  row.appendChild(el("span", "bar-label", label));
  const track = el("div", "bar-track");
  const fill = el("div", `bar-fill${oil ? " oil" : ""}`);
  fill.style.width = `${Math.round((value / max) * 100)}%`;
  track.appendChild(fill);
  row.appendChild(track);
  row.appendChild(el("span", "bar-value", String(value)));
  return row;
}

export interface Hud {
  root: HTMLDivElement;
  update: (time: number) => void;
}

export function buildHud(host: HTMLElement, shot: ShotName): Hud {
  const root = el("div");
  root.id = "ui";
  host.appendChild(root);

  const parchment = dataUrl(parchmentTexture());
  const wood = dataUrl(woodTexture().image as HTMLCanvasElement);

  // Cluster 1 — night, clock and the four bars.
  const nightCluster = plaque("cluster-tl");
  nightCluster.style.width = "292px";
  nightCluster.appendChild(el("div", "night-banner", `NIGHT ${SAVE.night} OF ${SAVE.nightsTotal}`));
  nightCluster.appendChild(el("div", "dawn-clock", `DAWN IN ${SAVE.dawnIn}`));
  nightCluster.appendChild(el("div", "gold-rule"));
  const bars = el("div", "bars");
  bars.appendChild(bar("HEALTH", SAVE.health, 100));
  bars.appendChild(bar("HUNGER", SAVE.hunger, 100));
  bars.appendChild(bar("WARMTH", SAVE.warmth, 100));
  bars.appendChild(bar("OIL", SAVE.oil, 10, true));
  nightCluster.appendChild(bars);
  root.appendChild(nightCluster);

  // Cluster 2 — the boss plan, numbered. The proof ledger carries the plan in
  // full and the dawn title card owns the top of the frame, so the plaque
  // only appears where it has room to itself.
  if (shot === "cover" || shot === "day") {
    const planCluster = plaque("cluster-tr");
    planCluster.style.width = "404px";
    // The plan reads as one sentence: the title is the first words of the
    // body, so it must not be repeated as a separate heading above it.
    planCluster.appendChild(el("div", "plan-full", `${BOSS_PLAN_TITLE} — ${BOSS_PLAN_STEPS.join(" → ")}`));
    root.appendChild(planCluster);
  }

  // Cluster 3 — inventory.
  const invCluster = plaque("cluster-bl");
  invCluster.appendChild(el("div", "inv-title", "STORES"));
  const grid = el("div", "inv-grid");
  for (const material of MATERIALS) {
    const chip = el("span", "inv-chip");
    const label = el("b", undefined, material.key);
    chip.append(label, document.createTextNode(` ${material.count}`));
    grid.appendChild(chip);
  }
  invCluster.appendChild(grid);
  root.appendChild(invCluster);

  // Cluster 4 — status.
  const statusCluster = plaque("cluster-br");
  statusCluster.style.minWidth = "212px";
  statusCluster.appendChild(el("div", "inv-title", "AT THE TOWER"));
  const lit = el("div", "status-line");
  lit.append(document.createTextNode("LANTERN "), el("span", "lit", "LIT"));
  statusCluster.appendChild(lit);
  statusCluster.appendChild(el("div", "status-line", `BELL ${SAVE.bellRings} RINGS`));
  statusCluster.appendChild(el("div", "status-line", "SHELTER BUILT"));
  root.appendChild(statusCluster);

  // The live choice prompt — exact string, live keybinds, in the action.
  if (shot !== "proof") {
    const choice = el("div", "choice");
    choice.appendChild(el("div", "choice-head", "THE OIL CHOICE — TWO USES, ONE RESOURCE"));
    // Two controlled lines: the exact sentence, folded where the eye expects
    // the second option so the prompt stays a compact bar at the bottom edge.
    const body = el("div", "choice-body");
    body.innerHTML =
      `<span class="line">OIL ${SAVE.oil}: <span class="key">[L]</span> LIGHT THE LANTERN ` +
      `<span class="muted">(−2 OIL, light +3m, wolves back)</span></span>` +
      `<span class="line"> <span class="vs">vs</span> <span class="key">[B]</span> RING THE BELL ` +
      `<span class="muted">(−2 OIL, reveal + stun 5s, pack −5m)</span></span>`;
    choice.appendChild(body);
    root.appendChild(choice);
  }

  // Paint the parchment and gold textures onto the plaques.
  root.querySelectorAll<HTMLElement>(".plaque").forEach((node) => {
    node.style.setProperty("--parchment-img", `url(${parchment})`);
  });
  root.querySelectorAll<HTMLElement>(".choice").forEach((node) => {
    node.style.setProperty("--wood-img", `url(${wood})`);
  });

  if (shot === "proof") {
    root.appendChild(buildLedger(parchment));
  }

  if (shot === "dawn") {
    const card = el("div", "titlecard");
    card.appendChild(el("div", "title", "BELLKEEPER — DAY 5 DAWNS"));
    card.appendChild(el("div", "tally", "NIGHTS SURVIVED 4"));
    root.appendChild(card);
  }

  return {
    root,
    update() {
      // Values are fixed by the save state on purpose: every screenshot must
      // show the same numbers, so nothing here drifts.
    },
  };
}

function buildLedger(parchment: string): HTMLDivElement {
  const card = el("div", "ledger");
  card.style.setProperty("--parchment-img", `url(${parchment})`);
  card.appendChild(el("div", "ledger-head", "THE LEDGER"));

  const banner = el("div", "ledger-banner");
  banner.innerHTML =
    `<b>NIGHTS ${PROOF_TOTALS.nightsSurvived}</b> · WOOD ${PROOF_TOTALS.wood} · STONE ${PROOF_TOTALS.stone} · ` +
    `BERRIES ${PROOF_TOTALS.berries} · OIL ${PROOF_TOTALS.oil} · ` +
    `<b>CRAFTED ${PROOF_TOTALS.crafted} OF ${TOTAL_RECIPES}</b> · ` +
    `WOLVES REPELLED ${PROOF_TOTALS.wolvesRepelled} · WISPS REVEALED ${PROOF_TOTALS.wispsRevealed} · ` +
    `BELLS RUNG ${PROOF_TOTALS.bellsRung}`;
  card.appendChild(banner);

  const cols = el("div", "ledger-cols");
  const catCol = el("div", "ledger-col");
  catCol.appendChild(el("h3", undefined, "RECIPES — 48 IN SIX CATEGORIES"));
  for (const category of RECIPES) {
    const line = el("div", "recipe-line");
    line.innerHTML = `${category.name.toUpperCase()} <b>${category.recipes.length}</b> — ${category.recipes
      .slice(0, 4)
      .map((recipe) => recipe.name)
      .join(", ")}`;
    catCol.appendChild(line);
  }
  cols.appendChild(catCol);

  const planCol = el("div", "ledger-col");
  // Same rule as the cover plaque: the title lives inside the plan sentence.
  planCol.appendChild(el("div", "recipe-line plan-note", `${BOSS_PLAN_TITLE} — ${BOSS_PLAN_STEPS.join(" → ")}`));
  planCol.appendChild(el("div", "gold-rule"));
  planCol.appendChild(el("h3", undefined, "SAVE AT THE BELL"));
  planCol.appendChild(
    el("div", "recipe-line", `NIGHT ${SAVE.night} OF ${SAVE.nightsTotal} · HEALTH ${SAVE.health} · HUNGER ${SAVE.hunger} · WARMTH ${SAVE.warmth}`),
  );
  planCol.appendChild(
    el("div", "recipe-line", `OIL ${SAVE.oil} · WOOD ${SAVE.wood} · STONE ${SAVE.stone} · BERRIES ${SAVE.berries}`),
  );
  planCol.appendChild(
    el("div", "recipe-line", `LANTERN LIT · BELL ${SAVE.bellRings} RINGS · SHELTER BUILT`),
  );
  cols.appendChild(planCol);
  card.appendChild(cols);

  card.appendChild(
    el(
      "div",
      "ledger-foot",
      `RAVENS SCARED ${PROOF_TOTALS.ravensScared} · BELLS RUNG ${PROOF_TOTALS.bellsRung} · SHELTER BUILT · NIGHT ${SAVE.night} OF ${SAVE.nightsTotal}`,
    ),
  );
  return card;
}
