// tower.ts — the bell tower. Stone footing, four timber posts, a crossbeam,
// a bronze bell, and the rope Ash holds. After night three one beam is split.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { solid, outline } from "./outline.ts";
import { woodTexture, stoneTexture } from "./textures.ts";

export interface BellTower {
  group: THREE.Group;
  bell: THREE.Object3D;
  ropeBottom: THREE.Vector3;
  /** World position of the bell, used to stage the sound ring. */
  bellWorld: THREE.Vector3;
}

export function buildTower(options: { crackedBeam: boolean; day: boolean }): BellTower {
  const group = new THREE.Group();
  group.name = "bellTower";

  const timber = new THREE.MeshStandardMaterial({ map: woodTexture(1), color: "#3a2a1c", roughness: 1 });
  const darkTimber = new THREE.MeshStandardMaterial({ map: woodTexture(3), color: "#241a12", roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({
    map: stoneTexture(2),
    color: options.day ? "#8d897c" : "#4e5257",
    roughness: 1,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: options.day ? "#c8a054" : "#9c7c33",
    roughness: 0.42,
    metalness: 0.85,
  });

  // Stone footing.
  const base = solid(new THREE.CylinderGeometry(2.5, 2.9, 0.9, 9), stone, { thickness: 0.02 });
  base.position.y = 0.45;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  for (let i = 0; i < 14; i++) {
    const angle = RNG.range(0, Math.PI * 2);
    const rock = solid(new THREE.DodecahedronGeometry(RNG.range(0.22, 0.46), 0), stone, { thickness: 0.04 });
    rock.position.set(Math.cos(angle) * 2.72, RNG.range(0.2, 0.8), Math.sin(angle) * 2.72);
    rock.rotation.set(RNG.range(0, 3), RNG.range(0, 3), RNG.range(0, 3));
    rock.castShadow = true;
    group.add(rock);
  }

  // Four posts, a ladder frame and the head beam.
  const postHeight = 7.0;
  for (const [x, z] of [
    [-1.9, -1.9],
    [1.9, -1.9],
    [-1.9, 1.9],
    [1.9, 1.9],
  ] as const) {
    const post = solid(new THREE.BoxGeometry(0.42, postHeight, 0.42), timber, { thickness: 0.03 });
    post.position.set(x, postHeight / 2, z);
    post.castShadow = true;
    group.add(post);
  }

  for (const y of [2.4, 4.6] as const) {
    for (const z of [-1.9, 1.9] as const) {
      const brace = solid(new THREE.BoxGeometry(4.3, 0.24, 0.24), darkTimber, { thickness: 0.03 });
      brace.position.set(0, y, z);
      brace.castShadow = true;
      group.add(brace);
    }
    for (const x of [-1.9, 1.9] as const) {
      const brace = solid(new THREE.BoxGeometry(0.24, 0.24, 4.3), darkTimber, { thickness: 0.03 });
      brace.position.set(x, y, 0);
      brace.castShadow = true;
      group.add(brace);
    }
  }

  // The head beam the bell hangs from, with an optional split through it.
  const beam = solid(new THREE.BoxGeometry(5.0, 0.48, 0.48), darkTimber, { thickness: 0.03 });
  beam.position.set(0, postHeight, 0);
  beam.castShadow = true;
  group.add(beam);

  if (options.crackedBeam) {
    const crackMaterial = new THREE.MeshBasicMaterial({ color: "#0a0705" });
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.52), crackMaterial);
    crack.position.set(1.25, postHeight, 0.02);
    crack.rotation.z = 0.16;
    group.add(crack);
    const splinter = solid(new THREE.ConeGeometry(0.14, 0.8, 3), darkTimber, { thickness: 0.05 });
    splinter.position.set(1.0, postHeight - 0.32, 0.06);
    splinter.rotation.z = 1.1;
    group.add(splinter);
  }

  // Head frame and shingled cap.
  const cap = solid(new THREE.ConeGeometry(3.0, 1.7, 4), darkTimber, { thickness: 0.025 });
  cap.position.y = postHeight + 1.5;
  cap.rotation.y = Math.PI / 4;
  cap.castShadow = true;
  group.add(cap);

  // The bell: a lathed bronze profile with a heavy lip.
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.04, 1.15),
    new THREE.Vector2(0.28, 1.02),
    new THREE.Vector2(0.4, 0.72),
    new THREE.Vector2(0.52, 0.34),
    new THREE.Vector2(0.66, 0.02),
    new THREE.Vector2(0.7, -0.06),
    new THREE.Vector2(0.6, -0.12),
    new THREE.Vector2(0.5, -0.02),
  ];
  const bellMesh = solid(new THREE.LatheGeometry(profile, 20), bronze, { thickness: 0.028 });
  bellMesh.castShadow = true;
  const bell = new THREE.Group();
  bell.position.set(0, postHeight - 1.35, 0);
  bell.add(bellMesh);

  const yoke = solid(new THREE.TorusGeometry(0.42, 0.06, 8, 18), bronze, { thickness: 0.05 });
  yoke.rotation.y = Math.PI / 2;
  yoke.position.y = 1.2;
  bell.add(yoke);

  const clapper = solid(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: "#6b5320", metalness: 0.8, roughness: 0.5 }), { thickness: 0.06 });
  clapper.position.y = -1.0;
  bell.add(clapper);
  group.add(bell);

  // Bell rope: a slack line from the bell down to Ash's hands.
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: "#7f6335", roughness: 1 });
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, postHeight - 2.5, 0.1),
    new THREE.Vector3(0.4, postHeight - 3.6, 1.4),
    new THREE.Vector3(1.05, 3.1, 2.4),
    new THREE.Vector3(1.0, 1.75, 2.62),
  ]);
  const rope = outline(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 26, 0.055, 6, false), ropeMaterial), { thickness: 0.09 });
  group.add(rope);

  // A wooden ladder up the south face, for the silhouette.
  for (let i = 0; i < 9; i++) {
    const rung = solid(new THREE.BoxGeometry(1.1, 0.1, 0.1), darkTimber, { thickness: 0.04 });
    rung.position.set(0, 1.0 + i * 0.72, 1.95);
    group.add(rung);
  }
  for (const x of [-0.55, 0.55] as const) {
    const rail = solid(new THREE.BoxGeometry(0.12, 6.6, 0.12), darkTimber, { thickness: 0.04 });
    rail.position.set(x, 3.9, 1.95);
    group.add(rail);
  }

  return {
    group,
    bell,
    ropeBottom: new THREE.Vector3(1.0, 1.75, 2.62),
    bellWorld: new THREE.Vector3(0, postHeight - 1.35, 0),
  };
}
