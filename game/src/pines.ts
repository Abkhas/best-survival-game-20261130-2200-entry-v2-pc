// pines.ts — the pines around the hill. Each tree is an inked silhouette with
// three needle tiers, and every tree sways on its own seeded phase so the
// still frames hold wind in the branches.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { PALETTE } from "./palette.ts";
import { solid, outline, SILHOUETTE_MATERIAL } from "./outline.ts";
import { woodTexture } from "./textures.ts";
import { hillHeight } from "./terrain.ts";
import { CAMERAS, SHOT_SIZE, type ShotName } from "./stage.ts";

interface SwayingTree {
  pivot: THREE.Group;
  phase: number;
  strength: number;
}

export interface PineForest {
  group: THREE.Group;
  tick: (time: number, wind: number) => void;
}

function pineTree(scale: number, day: boolean): { tree: THREE.Group; pivot: THREE.Group; phase: number; strength: number } {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const bark = new THREE.MeshStandardMaterial({
    map: woodTexture(1),
    color: "#2c2118",
    roughness: 1,
  });
  const needle = new THREE.MeshStandardMaterial({
    color: day ? PALETTE.pineDay : PALETTE.pineDark,
    roughness: 1,
    flatShading: true,
  });
  const needleLight = new THREE.MeshStandardMaterial({
    color: day ? PALETTE.pineLight : "#15251e",
    roughness: 1,
    flatShading: true,
  });

  const trunk = solid(new THREE.CylinderGeometry(0.12, 0.22, 3.2, 7), bark, { thickness: 0.035 });
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  pivot.add(trunk);

  const tiers = [
    { y: 2.0, radius: 1.55, height: 2.5, material: needle },
    { y: 3.25, radius: 1.2, height: 2.3, material: needleLight },
    { y: 4.4, radius: 0.82, height: 2.0, material: needle },
  ];
  for (const tier of tiers) {
    const cone = solid(new THREE.ConeGeometry(tier.radius, tier.height, 7), tier.material, { thickness: 0.045 });
    cone.position.y = tier.y + tier.height * 0.42;
    cone.castShadow = true;
    cone.receiveShadow = true;
    pivot.add(cone);
  }

  root.scale.setScalar(scale);
  return { tree: root, pivot, phase: RNG.range(0, Math.PI * 2), strength: RNG.range(0.012, 0.04) };
}

export function buildPines(shot: ShotName): PineForest {
  const group = new THREE.Group();
  group.name = "pines";
  const swaying: SwayingTree[] = [];
  const day = shot === "day";
  // Build the real frustum for this shot. A pine only has to be removed when
  // it stands BETWEEN the lens and the tower: those are the trees that turn
  // into flat black wedges across the frame. Trees past the tower stay, so the
  // treeline still closes the hill.
  const rig = CAMERAS[shot];
  const probe = new THREE.PerspectiveCamera(rig.fov, SHOT_SIZE.width / SHOT_SIZE.height, 0.1, 400);
  probe.position.set(...rig.position);
  probe.lookAt(new THREE.Vector3(...rig.target));
  probe.updateMatrixWorld();
  probe.updateProjectionMatrix();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(probe.projectionMatrix, probe.matrixWorldInverse),
  );
  const towerDistance = Math.hypot(rig.position[0], rig.position[2]);

  // Near trees ring the clearing; far trees mass into a dark treeline.
  for (let i = 0; i < 104; i++) {
    const angle = RNG.range(0, Math.PI * 2);
    const radius = RNG.range(13, 58);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const scale = RNG.range(0.75, 1.75) * (radius > 34 ? 1.25 : 1);
    const crown = new THREE.Sphere(
      new THREE.Vector3(x, hillHeight(x, z) + 3.2 * scale, z),
      3.6 * scale,
    );
    const cameraDistance = Math.hypot(x - probe.position.x, z - probe.position.z);
    if (cameraDistance < towerDistance && frustum.intersectsSphere(crown)) continue;
    const { tree, pivot, phase, strength } = pineTree(scale, day);
    tree.position.set(x, hillHeight(x, z) - 0.1, z);
    tree.rotation.y = RNG.range(0, Math.PI * 2);
    group.add(tree);
    swaying.push({ pivot, phase, strength });
  }

  // Flat black distant ridge silhouettes, drawn first behind everything. They
  // sit on the fallen ground far out, so they read as a treeline below the eye.
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + RNG.jitter(0.04);
    const radius = RNG.range(72, 96);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const height = RNG.range(10, 26);
    const shape = outline(
      new THREE.Mesh(new THREE.ConeGeometry(RNG.range(3, 7), height, 5), SILHOUETTE_MATERIAL),
      { thickness: 0.015 },
    );
    shape.position.set(x, hillHeight(x, z) + height * 0.5, z);
    shape.renderOrder = -3;
    group.add(shape);
  }

  return {
    group,
    tick(time, wind) {
      for (const tree of swaying) {
        const sway = Math.sin(time * 0.9 + tree.phase) * tree.strength * wind;
        tree.pivot.rotation.z = sway;
        tree.pivot.rotation.x = Math.cos(time * 0.65 + tree.phase) * tree.strength * 0.5 * wind;
      }
    },
  };
}
