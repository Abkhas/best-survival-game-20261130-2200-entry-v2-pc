// wolves.ts — the wolf pack (they fear light) and THE PALE KING, a giant pale
// wolf at 1.8x scale with antlers like a crown and glowing eyes.
import * as THREE from "../vendor/three.min.js";
import { solid } from "./outline.ts";
import { PALETTE } from "./palette.ts";
import { glowTexture } from "./textures.ts";
import { hillHeight } from "./terrain.ts";
import { BOSS_SCALE } from "./bossplan.ts";

export interface WolfRig {
  group: THREE.Group;
  eyes: THREE.Sprite[];
  tick: (time: number) => void;
}

export interface WolfOptions {
  scale?: number;
  pale?: boolean;
  antlers?: boolean;
  glowStrength?: number;
  revealed?: boolean;
}

/** One wolf: low body, humped shoulders, a wedge head and two burning eyes. */
export function buildWolf(options: WolfOptions = {}): WolfRig {
  const scale = options.scale ?? 1;
  const pale = options.pale ?? false;
  const glowStrength = options.glowStrength ?? 1;

  const group = new THREE.Group();
  // Fur stays light enough to read as a body against the night ground: the
  // eyes are the tell, but the shape has to be legible underneath them.
  const fur = new THREE.MeshStandardMaterial({
    color: pale ? "#f7f5ee" : "#7c848f",
    emissive: pale ? "#33332c" : "#000000",
    roughness: 0.95,
    flatShading: true,
  });
  const furDark = new THREE.MeshStandardMaterial({
    color: pale ? "#dedbd1" : "#5b636d",
    emissive: pale ? "#25251f" : "#000000",
    roughness: 0.95,
    flatShading: true,
  });

  const body = solid(new THREE.CapsuleGeometry(0.38, 1.1, 5, 9), fur, { thickness: 0.035 });
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.98, 0);
  group.add(body);

  // High shoulders and a lower haunch give the sloping back of a wolf rather
  // than the level barrel of a horse.
  const shoulders = solid(new THREE.SphereGeometry(0.52, 10, 8), furDark, { thickness: 0.04 });
  shoulders.position.set(0.34, 1.08, 0);
  shoulders.scale.set(1.15, 1.12, 0.95);
  group.add(shoulders);

  const haunch = solid(new THREE.SphereGeometry(0.46, 10, 8), fur, { thickness: 0.04 });
  haunch.position.set(-0.68, 0.92, 0);
  haunch.scale.set(1.05, 0.95, 0.92);
  group.add(haunch);

  // Deep chest and brisket, hung low between the forelegs.
  const chest = solid(new THREE.SphereGeometry(0.38, 9, 7), furDark, { thickness: 0.05 });
  chest.position.set(0.5, 0.74, 0);
  chest.scale.set(1.2, 1.05, 0.95);
  group.add(chest);

  // Legs.
  for (const [x, z] of [
    [0.38, 0.3],
    [0.38, -0.3],
    [-0.66, 0.28],
    [-0.66, -0.28],
  ] as const) {
    const leg = solid(new THREE.CylinderGeometry(0.1, 0.072, 0.92, 6), furDark, { thickness: 0.07 });
    leg.position.set(x, 0.47, z);
    group.add(leg);
    const paw = solid(new THREE.SphereGeometry(0.12, 8, 6), furDark, { thickness: 0.09 });
    paw.position.set(x + 0.04, 0.06, z);
    paw.scale.set(1.05, 0.62, 1.18);
    group.add(paw);
  }

  // Neck carried low and thrust forward, with a heavy wedge head and a long
  // muzzle. This low, horizontal line is what separates a wolf from a horse
  // or an elk, whose head rides high on an upright neck.
  const neck = solid(new THREE.CylinderGeometry(0.32, 0.48, 0.82, 7), fur, { thickness: 0.05 });
  neck.position.set(1.0, 1.54, 0);
  neck.rotation.z = -0.82;
  group.add(neck);

  const head = solid(new THREE.SphereGeometry(0.34, 10, 8), fur, { thickness: 0.045 });
  head.position.set(1.44, 1.62, 0);
  head.scale.set(1.2, 0.94, 0.9);
  group.add(head);

  const snout = solid(new THREE.ConeGeometry(0.21, 0.64, 7), fur, { thickness: 0.06 });
  snout.rotation.z = -Math.PI / 2 - 0.06;
  snout.position.set(1.84, 1.53, 0);
  group.add(snout);

  // Dark nose at the tip of the muzzle, so the head has a clear front end.
  const nose = solid(new THREE.SphereGeometry(0.09, 7, 5), new THREE.MeshStandardMaterial({ color: "#241f1b", roughness: 0.7 }), { thickness: 0.08 });
  nose.position.set(2.16, 1.51, 0);
  group.add(nose);

  const jaw = solid(new THREE.ConeGeometry(0.13, 0.5, 6), fur, { thickness: 0.08 });
  jaw.rotation.z = -Math.PI / 2 - 0.3;
  jaw.position.set(1.74, 1.42, 0);
  group.add(jaw);

  // Large, erect, triangular ears: the clearest wolf tell in silhouette.
  for (const z of [-0.18, 0.18] as const) {
    const ear = solid(new THREE.ConeGeometry(0.14, 0.54, 5), fur, { thickness: 0.08 });
    ear.position.set(1.32, 1.96, z);
    ear.rotation.x = z * 1.5;
    ear.rotation.z = -0.1;
    group.add(ear);
  }

  // A low, hanging, bushy tail: overlapping tapering tufts that clear the
  // hindquarters and read as a plume below the back, never as a deer's flag.
  const tail = new THREE.Group();
  tail.position.set(-1.0, 0.96, 0);
  const tailBody = solid(new THREE.CapsuleGeometry(0.19, 0.5, 4, 7), furDark, { thickness: 0.06 });
  tailBody.rotation.z = Math.PI * 0.72;
  tailBody.position.set(-0.17, -0.2, 0);
  tail.add(tailBody);
  const tailTip = solid(new THREE.SphereGeometry(0.22, 8, 6), furDark, { thickness: 0.06 });
  tailTip.position.set(-0.39, -0.47, 0);
  tail.add(tailTip);
  group.add(tail);

  // Glowing eyes — the only thing that survives in total darkness.
  const eyeTexture = glowTexture("rgba(255,255,240,1)", pale ? "rgba(190,240,255,0)" : "rgba(255,140,30,0)");
  const eyes: THREE.Sprite[] = [];
  for (const z of [-0.17, 0.17] as const) {
    const eye = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: eyeTexture,
        color: pale ? PALETTE.kingEye : PALETTE.wolfEye,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      }),
    );
    eye.scale.setScalar(0.3 * glowStrength);
    eye.position.set(1.64, 1.62, z);
    eye.renderOrder = 12;
    group.add(eye);
    eyes.push(eye);
  }

  if (options.antlers) {
    // The King is the same wolf, only larger and crowned. His head is heavier
    // and his muzzle longer than the pack's; the antlers rise as a symmetric
    // fan of upright tines — a crown, not a pair of swept-back elk horns.
    head.scale.set(1.42, 1.1, 1.02);
    snout.scale.set(1.12, 1.22, 1.12);
    snout.position.set(1.9, 1.49, 0);
    nose.position.set(2.24, 1.47, 0);
    jaw.position.set(1.81, 1.38, 0);
    tail.scale.set(1.25, 1.15, 1.25);

    // Cheek ruffs break the round skull into a canine wedge.
    for (const z of [-1, 1] as const) {
      const ruff = solid(new THREE.ConeGeometry(0.13, 0.46, 5), fur, { thickness: 0.08 });
      ruff.position.set(1.3, 1.5, z * 0.24);
      ruff.rotation.x = z * 0.25;
      ruff.rotation.z = Math.PI / 2 + 0.22;
      group.add(ruff);
    }

    const bone = new THREE.MeshStandardMaterial({ color: "#f2eee0", roughness: 0.8, flatShading: true });
    // A circlet of bone with upright points around it: from any angle this
    // reads as a crown on a wolf's skull, not as a pair of elk antlers.
    const crown = new THREE.Group();
    crown.position.set(1.46, 1.92, 0);
    crown.rotation.z = 0.06;
    group.add(crown);

    const band = solid(new THREE.TorusGeometry(0.36, 0.045, 5, 14), bone, { thickness: 0.12 });
    band.rotation.x = Math.PI / 2;
    crown.add(band);

    const points = 6;
    for (let index = 0; index < points; index++) {
      const angle = (index / points) * Math.PI * 2 + Math.PI / 2;
      const px = Math.cos(angle) * 0.36;
      const pz = Math.sin(angle) * 0.36;
      const height = 0.52 + 0.2 * Math.abs(Math.cos(angle));

      const spike = new THREE.Group();
      spike.position.set(px, 0, pz);
      spike.rotation.z = -px * 0.32;
      spike.rotation.x = pz * 0.32;
      crown.add(spike);

      const stem = solid(new THREE.CylinderGeometry(0.038, 0.08, height, 4), bone, { thickness: 0.14 });
      stem.position.y = height / 2;
      spike.add(stem);

      const tip = solid(new THREE.ConeGeometry(0.05, 0.19, 4), bone, { thickness: 0.2 });
      tip.position.y = height + 0.09;
      spike.add(tip);
    }
  }

  group.scale.setScalar(scale);

  return {
    group,
    eyes,
    tick(time) {
      for (let i = 0; i < eyes.length; i++) {
        const pulse = 0.86 + Math.sin(time * 2.3 + i * 1.7) * 0.14;
        eyes[i].scale.setScalar(0.3 * glowStrength * pulse);
      }
    },
  };
}

export interface PackWolf {
  rig: WolfRig;
  angle: number;
  radius: number;
  /** Height offset so the wolf stands on the hill. */
  baseY: number;
}

export function placeWolfOnHill(rig: WolfRig, x: number, z: number, facing: number): void {
  rig.group.position.set(x, hillHeight(x, z) + 0.02, z);
  rig.group.rotation.y = facing;
}

/** The Pale King: a pale wolf at 1.8x, crowned with antlers. */
export function buildPaleKing(glowStrength = 1.4, scale = BOSS_SCALE): WolfRig {
  return buildWolf({ scale, pale: true, antlers: true, glowStrength });
}
