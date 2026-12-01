// ravens.ts — black ravens around the cabin and tower. Their sign is a clear
// world-object tag: RAVEN TOOK 2.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { solid } from "./outline.ts";
import { hillHeight } from "./terrain.ts";

export interface Ravens {
  group: THREE.Group;
  tick: (time: number) => void;
}

function raven(): THREE.Group {
  const group = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: "#070a0e", roughness: 0.86, flatShading: true });
  const sheen = new THREE.MeshStandardMaterial({ color: "#252c35", roughness: 0.6, metalness: 0.1, flatShading: true });
  const body = solid(new THREE.SphereGeometry(0.23, 8, 6), black, { thickness: 0.08 });
  body.scale.set(1.35, 0.85, 0.8);
  group.add(body);
  const head = solid(new THREE.SphereGeometry(0.16, 8, 6), sheen, { thickness: 0.08 });
  head.position.set(0.18, 0.12, 0);
  group.add(head);
  const beakMaterial = new THREE.MeshStandardMaterial({ color: "#6d5c44", roughness: 0.8 });
  const beak = solid(new THREE.ConeGeometry(0.06, 0.25, 5), beakMaterial, { thickness: 0.12 });
  beak.position.set(0.38, 0.1, 0);
  beak.rotation.z = -Math.PI / 2;
  group.add(beak);
  for (const z of [-0.22, 0.22] as const) {
    const wing = solid(new THREE.ConeGeometry(0.16, 0.55, 5), sheen, { thickness: 0.08 });
    wing.position.set(-0.05, 0, z);
    wing.rotation.x = z < 0 ? 0.5 : -0.5;
    wing.rotation.z = -0.35;
    group.add(wing);
  }
  return group;
}

export function buildRavens(position: THREE.Vector3): Ravens {
  const group = new THREE.Group();
  group.name = "ravens";
  const birds: Array<{ group: THREE.Group; phase: number; baseY: number }> = [];
  for (let i = 0; i < 4; i++) {
    const bird = raven();
    const x = position.x + RNG.jitter(2.5);
    const z = position.z + RNG.jitter(2.5);
    const y = hillHeight(x, z) + 5 + RNG.range(0, 4);
    bird.position.set(x, y, z);
    bird.rotation.y = RNG.range(0, Math.PI * 2);
    bird.scale.setScalar(RNG.range(0.7, 1.1));
    group.add(bird);
    birds.push({ group: bird, phase: RNG.range(0, Math.PI * 2), baseY: y });
  }
  return {
    group,
    tick(time) {
      birds.forEach((bird) => {
        bird.group.position.y = bird.baseY + Math.sin(time * 0.8 + bird.phase) * 0.35;
        bird.group.rotation.z = Math.sin(time * 1.2 + bird.phase) * 0.2;
        bird.group.rotation.x = Math.cos(time * 1.6 + bird.phase) * 0.08;
      });
    },
  };
}
