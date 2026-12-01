// world.ts — assembles the hill for a given shot: sky, ground, pines, tower,
// fire, lantern, shelter, cabin, Ash, the pack, the Pale King, the wisps, the
// ravens, the weather, the sound ring and the HUD. Everything is staged from
// the same save state so the four shots never disagree.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { buildSky } from "./sky.ts";
import { buildGround, hillHeight } from "./terrain.ts";
import { buildPines } from "./pines.ts";
import { buildTower } from "./tower.ts";
import { buildCampfire } from "./campfire.ts";
import { LIGHT_BOOST, buildLantern } from "./lantern.ts";
import { buildShelter, buildRuinedCabin } from "./shelter.ts";
import { buildAsh } from "./ash.ts";
import { buildWolf, buildPaleKing, placeWolfOnHill } from "./wolves.ts";
import { buildWisp } from "./wisps.ts";
import { buildRavens } from "./ravens.ts";
import { buildRain, buildAirEmbers, buildMist } from "./weather.ts";
import { buildSoundRing, type SoundRing } from "./soundring.ts";
import { buildHud } from "./hud.ts";
import { createLabelLayer, type Label } from "./labels.ts";
import { SAVE } from "./savestate.ts";
import { SKY_BY_SHOT, placeCamera, type ShotName, type Stage } from "./stage.ts";

/** The lantern's lit radius: base 5m, plus 3m when the choice lights it. */
export const LIT_POOL_RADIUS = 5.0 + LIGHT_BOOST;

/** Everything the stills need to tick, tag and pose. */
export interface World {
  stage: Stage;
  group: THREE.Group;
  ring: SoundRing;
  labels: Label[];
  tick: (time: number, dt: number) => void;
}

const TOWER = new THREE.Vector3(0, 0, 0);
const FIRE = new THREE.Vector3(3.7, 0, 1.3);
const LANTERN = new THREE.Vector3(-2.9, 1.65, 3.1);
const SHELTER = new THREE.Vector3(-4.9, 0, 2.4);
const CABIN = new THREE.Vector3(-10.5, 0, -7.2);
const ASH_AT_ROPE = new THREE.Vector3(1.05, 0, 3.05);
const ASH_AT_WORK = new THREE.Vector3(2.6, 0, 4.1);
const ASH_AT_FIRE = new THREE.Vector3(2.35, 0, 2.55);

export function buildWorld(stage: Stage, host: HTMLElement, shot: ShotName): World {
  const { scene, camera, renderer } = stage;
  const settings = SKY_BY_SHOT[shot];
  const group = new THREE.Group();
  group.name = "world";

  scene.fog = new THREE.FogExp2(settings.fogColor, settings.fogDensity);
  scene.background = null;
  renderer.toneMappingExposure = settings.exposure;

  placeCamera(camera, shot);

  // Lights: a cold ambient wash plus one directional key.
  const ambient = new THREE.HemisphereLight(settings.ambientColor, "#0a0c0a", settings.ambient);
  group.add(ambient);
  const key = new THREE.DirectionalLight(settings.keyColor, settings.keyIntensity);
  key.position.set(...settings.keyPosition);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 70;
  key.shadow.camera.left = -22;
  key.shadow.camera.right = 22;
  key.shadow.camera.top = 22;
  key.shadow.camera.bottom = -22;
  key.shadow.bias = -0.0016;
  group.add(key);

  group.add(buildSky(shot));
  group.add(buildGround(shot));

  const day = shot === "day";
  const pines = buildPines(shot);
  group.add(pines.group);

  const tower = buildTower({ crackedBeam: shot === "dawn" || shot === "proof", day });
  group.add(tower.group);

  const fire = buildCampfire(FIRE, shot === "cover" ? 1 : day ? 0.7 : 0.85);
  group.add(fire.group);

  const lantern = buildLantern(LANTERN, SAVE.lanternLit, LIT_POOL_RADIUS);
  group.add(lantern.group);
  group.add(lantern.pool);

  group.add(buildShelter(SHELTER, day));
  group.add(buildRuinedCabin(CABIN, day, RNG));

  // Ash, in the pose this shot calls for.
  const ash = buildAsh(shot === "day" ? ASH_AT_WORK : shot === "dawn" ? ASH_AT_FIRE : ASH_AT_ROPE);
  ash.group.position.y = hillHeight(ash.group.position.x, ash.group.position.z);
  ash.pose(shot === "day" ? "axe" : shot === "dawn" ? "fire" : "rope");
  group.add(ash.group);

  // The bell's sound ring, sweeping out from the tower.
  const ring = buildSoundRing(new THREE.Vector3(TOWER.x, 0, TOWER.z));
  ring.group.renderOrder = 2;
  group.add(ring.group);

  const labelLayer = createLabelLayer(host);
  const labels: Label[] = [];

  // The pack: four wolves, all inside the sound ring and all fearing the light.
  const packPositions: Array<[number, number]> = shot === "day" || shot === "dawn"
    ? []
    : [
        [5.6, 6.2],
        [8.4, 3.1],
        [2.6, 9.0],
        [9.6, 7.0],
      ];
  const pack = packPositions.map(([x, z], index) => {
    const rig = buildWolf({ scale: 1, glowStrength: shot === "cover" ? 1.05 : 0.8 });
    placeWolfOnHill(rig, x, z, Math.atan2(-x, -z) + 0.35);
    rig.group.position.y += shot === "cover" ? 0.16 : 0.05;
    rig.group.rotation.z = shot === "cover" ? -0.06 : 0;
    group.add(rig.group);
    if (shot === "cover" && index < 2) {
      labels.push(
        labelLayer.add(`${Math.round(Math.hypot(x, z))}m`, new THREE.Vector3(x, hillHeight(x, z) + 1.9, z), "distance", 0),
      );
    }
    return rig;
  });

  // THE PALE KING at eleven metres, lunging as the bell sound fades.
  let king: ReturnType<typeof buildPaleKing> | null = null;
  if (shot === "cover" || shot === "proof") {
    king = buildPaleKing(1.5);
    const kx = 6.4;
    const kz = 9.0; // 11.04m from the tower: the number on the tag.
    const distance = Math.hypot(kx, kz);
    placeWolfOnHill(king, kx, kz, Math.atan2(-kx, -kz) + 0.12);
    king.group.position.y += 1.05;
    king.group.rotation.z = 0.3;
    group.add(king.group);
    labels.push(
      labelLayer.add("LUNGE!", new THREE.Vector3(kx, hillHeight(kx, kz) + 5.6, kz), "danger", -14),
    );
    labels.push(
      labelLayer.add(`${distance.toFixed(0)}m`, new THREE.Vector3(kx, hillHeight(kx, kz) + 4.2, kz), "distance", 18),
    );
  }

  // The retreating King at dawn, in profile and heading back into the
  // treeline. He is pushed closer and scaled up so the wolf and its crown
  // still read at thumbnail size.
  let retreating: ReturnType<typeof buildPaleKing> | null = null;
  if (shot === "dawn") {
    const rx = -6.1;
    const rz = 7.0;
    retreating = buildPaleKing(1.0, 2.1);
    // Faces screen-left, away from the tower: -135 degrees on the model, so
    // the low head, long muzzle and hanging tail all read in profile.
    placeWolfOnHill(retreating, rx, rz, -Math.PI * 0.75);
    retreating.group.position.y += 0.16;
    retreating.group.rotation.z = -0.04;
    group.add(retreating.group);
    labels.push(
      labelLayer.add("RETREATING", new THREE.Vector3(rx, hillHeight(rx, rz) + 6.4, rz), "distance", 0),
    );
  }

  // Wisps: invisible until the ring sweeps them, then glowing eyes.
  const wisps = shot === "proof"
    ? []
    : shot === "day"
      ? [buildWisp(new THREE.Vector3(-6.2, 0, -5.6), 0.4)]
      : [
          buildWisp(new THREE.Vector3(-3.4, 0, -5.6), 0.4),
          buildWisp(new THREE.Vector3(6.4, 0, -4.2), 2.1),
          buildWisp(new THREE.Vector3(-7.4, 0, 2.2), 3.7),
        ];
  for (const wisp of wisps) group.add(wisp.group);

  const ravens = buildRavens(shot === "day" ? new THREE.Vector3(2.1, 0, 4.6) : new THREE.Vector3(-1.5, 0, -2.0));
  group.add(ravens.group);
  if (shot === "day") {
    labels.push(labelLayer.add("RAVEN TOOK 2", new THREE.Vector3(2.1, 9.6, 4.6), "loot", 0));
  }

  // Weather: wind in the pines, rain, embers, mist.
  const rain = shot === "day" ? null : buildRain(shot === "cover" ? 460 : 440, 42, camera.position);
  const embers = buildAirEmbers(shot === "day" ? 70 : 150);
  const mist = buildMist(shot === "dawn" ? 22 : 14, shot === "day" ? "#cdd6d0" : shot === "dawn" ? "#b98f7a" : "#7d8ea8");
  if (rain) group.add(rain.group);
  group.add(embers.group, mist.group);

  scene.add(group);

  // The HUD is DOM: four edge clusters plus the live choice prompt.
  buildHud(host, shot);

  // Cover: the bell has just been rung and the sound is still travelling.
  if (shot === "cover") {
    ring.progress = 0.62;
    ring.active = 1;
  } else if (shot === "proof") {
    ring.active = 0;
    ring.progress = 0;
  } else {
    ring.active = 0;
    ring.progress = 0;
  }

  const wind = shot === "cover" ? 1.15 : 0.85;

  return {
    stage,
    group,
    ring,
    labels,
    tick(time, dt) {
      fire.tick(time * 1.0, wind);
      lantern.tick(time);
      pines.tick(time, wind);
      ash.tick(time);
      ravens.tick(time);
      embers.tick(time);
      mist.tick(time);
      if (rain) rain.tick(time);
      for (const wolf of pack) wolf.tick(time);
      if (king) king.tick(time);
      if (retreating) retreating.tick(time);
      for (const wisp of wisps) wisp.tick(time, time, ring);
      ring.tick(dt);
      labelLayer.update(stage);
      camera.updateMatrixWorld();
    },
  };
}
