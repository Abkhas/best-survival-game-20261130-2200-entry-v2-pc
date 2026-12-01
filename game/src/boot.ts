// boot.ts — the entry point. The page picks a shot from the URL (or free-play
// night by default), builds the hill, and runs a deterministic fixed-step loop
// before signalling the capture harness.
import { createStage, SHOT_SIZE, type ShotName } from "./stage.ts";
import { buildWorld } from "./world.ts";
import { revealSilhouette } from "./outline.ts";

/** How long the world runs before a still is taken, in seconds. */
const STILL_TIME = 4.0;
const STEP = 1 / 60;

function shotFromQuery(params: URLSearchParams): ShotName {
  const shot = params.get("shot");
  if (shot === "cover" || shot === "day" || shot === "proof" || shot === "dawn") return shot;
  return "cover";
}

const params = new URLSearchParams(window.location.search);
const staged = params.get("play") !== "1";
const shot = shotFromQuery(params);

const stageHost = document.getElementById("stage");
if (!stageHost) throw new Error("#stage missing");

const canvas = document.createElement("canvas");
canvas.width = SHOT_SIZE.width;
canvas.height = SHOT_SIZE.height;
stageHost.appendChild(canvas);

const stage = createStage(canvas);
const world = buildWorld(stage, document.body, shot);

let time = 0;

/** Advance the seeded world one fixed step and paint it. */
function step(): void {
  world.tick(time, STEP);
  time += STEP;
  stage.renderer.render(stage.scene, stage.camera);
}

/** Tell the harness the frame is settled and the serif has been painted. */
async function finish(): Promise<void> {
  await Promise.race([
    document.fonts.ready.then(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
  const api = {
    shot,
    time,
    seed: 19840217,
    size: SHOT_SIZE,
    ready: true,
  };
  (window as unknown as Record<string, unknown>).__BELLKEEPER = api;
  window.dispatchEvent(new Event("bellkeeper-ready"));
}

if (staged) {
  // Stills: settle the same 240 steps every time, reveal the surfaces over the
  // inked silhouettes, then render once. No wall-clock dependence at all.
  const steps = Math.round(STILL_TIME / STEP);
  for (let index = 0; index < steps; index += 1) {
    world.tick(time, STEP);
    time += STEP;
  }
  revealSilhouette(world.group, 1);
  stage.renderer.render(stage.scene, stage.camera);
  void finish();
} else {
  // Free-play: wind in the pines, fire and weather keep moving in real time.
  const revealDuration = 1.1;
  function frame(): void {
    step();
    revealSilhouette(world.group, Math.min(1, time / revealDuration));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  void finish();
}
