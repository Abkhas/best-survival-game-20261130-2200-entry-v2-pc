// ash.ts — Ash, keeper of the bell tower. A cloak, a hood, a lantern and an
// axe. One rig, three poses: at the bell rope, axe raised by day, at the fire.
import * as THREE from "../vendor/three.min.js";
import { solid } from "./outline.ts";
import { glowTexture } from "./textures.ts";

export type AshPose = "rope" | "axe" | "fire";

export interface Ash {
  group: THREE.Group;
  pose: (name: AshPose) => void;
  tick: (time: number) => void;
  position: THREE.Vector3;
}

export function buildAsh(position: THREE.Vector3): Ash {
  const group = new THREE.Group();
  group.name = "ash";

  const cloak = new THREE.MeshStandardMaterial({ color: "#5b5647", roughness: 1, flatShading: true });
  const cloakDark = new THREE.MeshStandardMaterial({ color: "#3d3f38", roughness: 1, flatShading: true });
  const skin = new THREE.MeshStandardMaterial({ color: "#c19a76", roughness: 1 });
  const leather = new THREE.MeshStandardMaterial({ color: "#5a4029", roughness: 1 });
  const steel = new THREE.MeshStandardMaterial({ color: "#b6b8b0", metalness: 0.7, roughness: 0.4 });

  // Silhouette first: a dark bell of a cloak, then the surface detail.
  const body = solid(new THREE.CylinderGeometry(0.34, 0.72, 1.55, 9), cloak, { thickness: 0.045 });
  body.position.y = 0.78;
  body.castShadow = true;
  group.add(body);

  const shoulder = solid(new THREE.SphereGeometry(0.42, 10, 8), cloakDark, { thickness: 0.05 });
  shoulder.position.y = 1.5;
  shoulder.castShadow = true;
  group.add(shoulder);

  const head = solid(new THREE.SphereGeometry(0.29, 12, 10), skin, { thickness: 0.055 });
  head.position.y = 1.92;
  head.castShadow = true;
  group.add(head);

  const hood = solid(new THREE.ConeGeometry(0.4, 0.66, 9), cloakDark, { thickness: 0.05 });
  hood.position.y = 2.08;
  hood.rotation.x = -0.2;
  hood.castShadow = true;
  group.add(hood);

  const hoodBack = solid(new THREE.SphereGeometry(0.36, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), cloakDark, { thickness: 0.05 });
  hoodBack.position.set(0, 1.92, -0.08);
  group.add(hoodBack);

  // Arms on pivots so the pose can change.
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.38, 1.5, 0);
  const leftLimb = solid(new THREE.CapsuleGeometry(0.11, 0.72, 4, 8), cloak, { thickness: 0.06 });
  leftLimb.position.y = -0.4;
  leftArm.add(leftLimb);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.38, 1.5, 0);
  const rightLimb = solid(new THREE.CapsuleGeometry(0.11, 0.72, 4, 8), cloak, { thickness: 0.06 });
  rightLimb.position.y = -0.4;
  rightArm.add(rightLimb);
  group.add(rightArm);

  // The axe, carried in the right hand.
  const axe = new THREE.Group();
  axe.position.set(0, -0.75, 0.05);
  const haft = solid(new THREE.CylinderGeometry(0.045, 0.05, 1.15, 6), leather, { thickness: 0.07 });
  axe.add(haft);
  const blade = solid(new THREE.BoxGeometry(0.42, 0.32, 0.07), steel, { thickness: 0.06 });
  blade.position.set(0.2, 0.42, 0);
  blade.rotation.z = -0.22;
  axe.add(blade);
  rightArm.add(axe);

  // Lantern in the left hand, with a small glow.
  const lanternBody = solid(new THREE.BoxGeometry(0.22, 0.3, 0.2), leather, { thickness: 0.08 });
  lanternBody.position.set(0, -0.85, 0.05);
  const lanternGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture("rgba(255,238,190,1)", "rgba(255,160,50,0)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lanternGlow.scale.setScalar(1.25);
  lanternGlow.position.set(0, -0.85, 0.12);
  leftArm.add(lanternBody, lanternGlow);

  // Boots.
  for (const x of [-0.22, 0.22] as const) {
    const boot = solid(new THREE.BoxGeometry(0.22, 0.26, 0.42), leather, { thickness: 0.07 });
    boot.position.set(x, 0.13, 0.08);
    group.add(boot);
  }

  group.position.copy(position);
  group.rotation.y = Math.PI * 0.14;

  let currentPose: AshPose = "rope";

  const pose = (name: AshPose) => {
    currentPose = name;
    if (name === "rope") {
      leftArm.rotation.set(-2.0, 0, -0.18);
      rightArm.rotation.set(-2.15, 0, 0.2);
      group.rotation.y = Math.PI * 0.05;
      axe.visible = false;
    } else if (name === "axe") {
      leftArm.rotation.set(-0.35, 0, -0.22);
      rightArm.rotation.set(-2.45, 0, 0.28);
      group.rotation.y = -0.55;
      axe.visible = true;
    } else {
      leftArm.rotation.set(-0.5, 0, -0.3);
      rightArm.rotation.set(-0.55, 0, 0.35);
      group.rotation.y = -0.7;
      axe.visible = false;
    }
  };
  pose("rope");

  return {
    group,
    pose,
    position: group.position.clone(),
    tick(time) {
      const breath = Math.sin(time * 1.6) * 0.02;
      body.scale.y = 1 + breath;
      if (currentPose === "rope") {
        leftArm.rotation.x = -2.0 + Math.sin(time * 2.4) * 0.14;
        rightArm.rotation.x = -2.15 + Math.sin(time * 2.4 + 0.4) * 0.16;
      } else if (currentPose === "axe") {
        rightArm.rotation.x = -2.45 + Math.sin(time * 2.8) * 0.1;
      }
      lanternGlow.material.opacity = 0.75 + Math.sin(time * 9) * 0.12;
    },
  };
}
