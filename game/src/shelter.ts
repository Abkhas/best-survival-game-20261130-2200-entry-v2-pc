// shelter.ts — Ash's shelter (a lean-to of hide and poles) and the ruined
// cabin further down the hill, its roof long collapsed.
import * as THREE from "../vendor/three.min.js";
import { solid } from "./outline.ts";
import { woodTexture, stoneTexture } from "./textures.ts";
import { hillHeight } from "./terrain.ts";

export function buildShelter(position: THREE.Vector3, day: boolean): THREE.Group {
  const group = new THREE.Group();
  group.name = "shelter";
  const timber = new THREE.MeshStandardMaterial({ map: woodTexture(1), color: "#4b3724", roughness: 1 });
  const hide = new THREE.MeshStandardMaterial({
    color: day ? "#8a7458" : "#4a4034",
    roughness: 1,
    side: THREE.DoubleSide,
  });

  // Two uprights and a ridge pole.
  for (const x of [-1.5, 1.5] as const) {
    const post = solid(new THREE.CylinderGeometry(0.1, 0.14, 2.5, 6), timber, { thickness: 0.05 });
    post.position.set(x, 1.25, -1.2);
    post.rotation.z = x * 0.06;
    group.add(post);
  }
  const ridge = solid(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 6), timber, { thickness: 0.05 });
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 2.45, -1.2);
  group.add(ridge);

  // Hide sheeting draped from the ridge down to the ground.
  const sheetGeometry = new THREE.PlaneGeometry(3.2, 2.9, 6, 6);
  const sheetPositions = sheetGeometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sheetPositions.count; i++) {
    const x = sheetPositions.getX(i);
    const y = sheetPositions.getY(i);
    sheetPositions.setZ(i, Math.sin(x * 2.1 + y) * 0.11);
  }
  sheetGeometry.computeVertexNormals();
  const sheet = solid(sheetGeometry, hide, { thickness: 0.02 });
  sheet.position.set(0, 1.42, -0.62);
  sheet.rotation.x = -0.62;
  group.add(sheet);

  // Bedding and a stack of firewood under the lean-to.
  const bedding = solid(new THREE.BoxGeometry(1.9, 0.2, 1.1), hide, { thickness: 0.04 });
  bedding.position.set(0.1, 0.12, -0.5);
  group.add(bedding);

  const logMaterial = new THREE.MeshStandardMaterial({ map: woodTexture(2), color: "#5a4229", roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const log = solid(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 6), logMaterial, { thickness: 0.06 });
    log.rotation.z = Math.PI / 2;
    log.position.set(-1.9 + (i % 2) * 0.2, 0.12 + Math.floor(i / 2) * 0.2, -1.4);
    group.add(log);
  }

  group.position.set(position.x, hillHeight(position.x, position.z), position.z);
  group.rotation.y = 0.32;
  return group;
}

export function buildRuinedCabin(position: THREE.Vector3, day: boolean, rng: { range: (a: number, b: number) => number; jitter: (a: number) => number; chance: (p: number) => boolean }): THREE.Group {
  const group = new THREE.Group();
  group.name = "ruinedCabin";

  const timber = new THREE.MeshStandardMaterial({
    map: woodTexture(2),
    color: day ? "#4e4030" : "#2b241c",
    roughness: 1,
  });
  const stone = new THREE.MeshStandardMaterial({
    map: stoneTexture(2),
    color: day ? "#7c7768" : "#3f4348",
    roughness: 1,
  });

  const width = 4.4;
  const depth = 3.6;
  const height = 2.2;

  // Standing back wall and two side walls of broken planks.
  const back = solid(new THREE.BoxGeometry(width, height, 0.18), timber, { thickness: 0.03 });
  back.position.set(0, height / 2, -depth / 2);
  group.add(back);

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 5; i++) {
      const plankHeight = height * (i === 4 ? 0.35 : 1);
      const plank = solid(new THREE.BoxGeometry(0.16, plankHeight, depth / 5 - 0.05), timber, { thickness: 0.03 });
      plank.position.set(side * (width / 2), plankHeight / 2, -depth / 2 + 0.4 + i * (depth / 5));
      plank.rotation.x = rng.jitter(0.06);
      group.add(plank);
    }
  }

  // Front wall is mostly gone: two short stubs and a dangling plank.
  for (const side of [-1, 1] as const) {
    const stub = solid(new THREE.BoxGeometry(0.9, 1.1, 0.16), timber, { thickness: 0.03 });
    stub.position.set(side * (width / 2 - 0.5), 0.55, depth / 2);
    group.add(stub);
  }
  const dangling = solid(new THREE.BoxGeometry(0.18, 1.4, 0.14), timber, { thickness: 0.03 });
  dangling.position.set(-0.6, 1.7, depth / 2);
  dangling.rotation.z = 0.34;
  group.add(dangling);

  // Collapsed roof beams resting on the side walls.
  for (let i = 0; i < 4; i++) {
    const beam = solid(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 5), timber, { thickness: 0.04 });
    beam.rotation.z = Math.PI / 2;
    beam.rotation.y = rng.range(-0.3, 0.3);
    beam.position.set(rng.jitter(0.5), height - 0.2 + i * 0.12, rng.range(-1.2, 1.0));
    group.add(beam);
  }

  // A collapsed stone chimney.
  for (let i = 0; i < 12; i++) {
    const brick = solid(new THREE.BoxGeometry(0.42, 0.24, 0.42), stone, { thickness: 0.06 });
    brick.position.set(
      width / 2 - 0.6 + rng.jitter(0.3),
      0.14 + Math.floor(i / 3) * 0.26 + (i > 7 ? rng.jitter(0.5) : 0),
      -depth / 2 + 0.5 + rng.jitter(0.6),
    );
    brick.rotation.set(rng.jitter(0.2), rng.jitter(0.4), rng.jitter(0.2));
    group.add(brick);
  }

  // Fallen roof shingles scattered around the base.
  for (let i = 0; i < 16; i++) {
    const shingle = solid(new THREE.BoxGeometry(0.4, 0.06, 0.26), timber, { thickness: 0.08 });
    shingle.position.set(rng.range(-3, 3), 0.06, rng.range(-2.4, 2.8));
    shingle.rotation.set(rng.jitter(0.2), rng.range(0, 3), rng.jitter(0.2));
    group.add(shingle);
  }

  group.position.set(position.x, hillHeight(position.x, position.z) - 0.2, position.z);
  group.rotation.y = -0.42;
  return group;
}
