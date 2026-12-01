// terrain.ts — the hill itself. The top is a flat clearing for the tower and
// the fire; beyond eleven metres the ground falls away into a dark slope.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { PALETTE } from "./palette.ts";
import { groundTexture, stoneTexture } from "./textures.ts";
import { solid, outline } from "./outline.ts";
import type { ShotName } from "./stage.ts";

/**
 * Ground height at a world position. The clearing on top of the hill is flat;
 * past eleven metres the ground FALLS AWAY, so the horizon and the sky stay
 * visible from the tower and the treeline sits below the eye line.
 */
export const CLEARING_RADIUS = 11;
const FALL_PER_METRE = 0.34;
const LOWEST_GROUND = -30;

export function hillHeight(x: number, z: number): number {
  const radius = Math.hypot(x, z);
  const ripple = Math.sin(x * 0.21) * Math.cos(z * 0.18) * 0.22;
  if (radius < CLEARING_RADIUS) return ripple * (radius / CLEARING_RADIUS);
  const fall = -(radius - CLEARING_RADIUS) * FALL_PER_METRE;
  return Math.max(LOWEST_GROUND, fall) + ripple;
}

export function buildGround(shot: ShotName): THREE.Group {
  const group = new THREE.Group();
  group.name = "ground";

  const geometry = new THREE.PlaneGeometry(240, 240, 110, 110);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    positions.setY(i, hillHeight(x, z));
  }
  geometry.computeVertexNormals();

  const day = shot === "day";
  const material = new THREE.MeshStandardMaterial({
    map: groundTexture(26),
    color: day ? PALETTE.groundDay : shot === "dawn" ? PALETTE.groundDawn : PALETTE.ground,
    roughness: 1,
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.receiveShadow = true;
  ground.name = "hill";
  group.add(ground);

  // A worn path from the tower towards the treeline.
  const pathShape = new THREE.Shape();
  pathShape.moveTo(-0.7, 3.0);
  pathShape.quadraticCurveTo(1.4, 6.5, 4.2, 10.5);
  pathShape.lineTo(6.0, 10.2);
  pathShape.quadraticCurveTo(3.0, 6.0, 0.7, 3.0);
  const path = new THREE.Mesh(
    new THREE.ShapeGeometry(pathShape),
    new THREE.MeshStandardMaterial({
      color: day ? "#6b6148" : "#2a2a22",
      roughness: 1,
      transparent: true,
      opacity: 0.8,
    }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.035;
  path.receiveShadow = true;
  group.add(path);

  // Loose stones and pine needles scattered on the clearing.
  const rockMaterial = new THREE.MeshStandardMaterial({
    map: stoneTexture(2),
    color: day ? "#8b8a80" : "#4b5054",
    roughness: 0.95,
  });
  for (let i = 0; i < 34; i++) {
    const angle = RNG.range(0, Math.PI * 2);
    const radius = RNG.range(5, 42);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.hypot(x - 3.6, z - 1.2) < 2.6) continue; // keep the fire ring clear
    const size = RNG.range(0.12, 0.5);
    const rock = solid(new THREE.DodecahedronGeometry(size, 0), rockMaterial, { thickness: 0.05 });
    rock.position.set(x, hillHeight(x, z) + size * 0.45, z);
    rock.rotation.set(RNG.range(0, 3), RNG.range(0, 3), RNG.range(0, 3));
    rock.castShadow = true;
    group.add(rock);
  }

  const needleMaterial = new THREE.MeshBasicMaterial({ color: day ? "#263824" : "#101c16" });
  for (let i = 0; i < 180; i++) {
    const angle = RNG.range(0, Math.PI * 2);
    const radius = RNG.range(3, 38);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const tuft = outline(
      new THREE.Mesh(new THREE.ConeGeometry(RNG.range(0.08, 0.2), RNG.range(0.3, 0.7), 3), needleMaterial),
      { thickness: 0.02 },
    );
    tuft.position.set(x, hillHeight(x, z) + 0.14, z);
    tuft.rotation.z = RNG.jitter(0.3);
    group.add(tuft);
  }

  return group;
}
