// campfire.ts — the fire is painted as a real campfire, never a cone.
// Three irregular flame tongues over a bright yellow-white core, a stone ring,
// crossed logs, a warm glow pool on the ground, rising embers and smoke.
import * as THREE from "../vendor/three.min.js";
import { Seeded } from "./seeded.ts";
import { PALETTE } from "./palette.ts";
import { solid } from "./outline.ts";
import { stoneTexture, woodTexture, glowTexture, smokeTexture } from "./textures.ts";
import { hillHeight } from "./terrain.ts";

interface FlameTongue {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  height: number;
}

export interface Campfire {
  group: THREE.Group;
  light: THREE.PointLight;
  position: THREE.Vector3;
  tick: (time: number, wind: number) => void;
}

/** One flame tongue: a lathe profile warped by seeded noise, never a plain cone. */
function flameTongue(height: number, width: number, material: THREE.Material): THREE.Mesh {
  const rng = new Seeded(4242 + Math.round(height * 100));
  const profile: THREE.Vector2[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const radius = width * Math.sin(Math.PI * (1 - t) * 0.85) * (1 - t * 0.55) * rng.range(0.72, 1.28);
    profile.push(new THREE.Vector2(Math.max(0.008, radius), t * height));
  }
  const geometry = new THREE.LatheGeometry(profile, 7);
  // Lean the whole tongue over, so the flames read as three separate licks.
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    const t = y / height;
    positions.setX(i, positions.getX(i) + t * t * width * rng.range(0.4, 1.1));
    positions.setZ(i, positions.getZ(i) + t * t * width * rng.range(-0.9, 0.9));
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = false;
  return mesh;
}

export function buildCampfire(position: THREE.Vector3, intensity = 1): Campfire {
  const group = new THREE.Group();
  group.name = "campfire";
  const rng = new Seeded(9137);

  const rockMaterial = new THREE.MeshStandardMaterial({ map: stoneTexture(2), color: "#6d6a60", roughness: 1 });
  for (let i = 0; i < 13; i++) {
    const angle = (i / 13) * Math.PI * 2 + rng.jitter(0.12);
    const radius = rng.range(0.95, 1.2);
    const stone = solid(new THREE.DodecahedronGeometry(rng.range(0.2, 0.32), 0), rockMaterial, { thickness: 0.06 });
    stone.position.set(Math.cos(angle) * radius, 0.12, Math.sin(angle) * radius);
    stone.rotation.set(rng.range(0, 3), rng.range(0, 3), rng.range(0, 3));
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Crossed logs, charred at the middle.
  const logMaterial = new THREE.MeshStandardMaterial({ map: woodTexture(2), color: "#2f2317", roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI + rng.jitter(0.3);
    const log = solid(new THREE.CylinderGeometry(0.11, 0.14, 1.5, 7), logMaterial, { thickness: 0.05 });
    log.rotation.z = Math.PI / 2;
    log.rotation.y = angle;
    log.position.set(0, 0.16 + i * 0.04, 0);
    log.castShadow = true;
    group.add(log);
  }

  // Ash bed.
  const ashBed = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 18),
    new THREE.MeshStandardMaterial({ color: "#3a352d", roughness: 1 }),
  );
  ashBed.rotation.x = -Math.PI / 2;
  ashBed.position.y = 0.04;
  group.add(ashBed);

  // Glow pool on the ground — the fire's own circle of light.
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 32),
    new THREE.MeshBasicMaterial({
      map: glowTexture("rgba(255,214,140,0.95)", "rgba(255,140,40,0)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.75,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.05;
  group.add(glow);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 12),
    new THREE.MeshBasicMaterial({ color: PALETTE.fireCore, transparent: true, opacity: 0.95 }),
  );
  core.position.y = 0.34;
  group.add(core);

  const outerMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.fireOuter,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const midMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.fireMid,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.fireCore,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Exactly three irregular flame tongues: two tall, one low and licking out.
  const tongues: FlameTongue[] = [
    { mesh: flameTongue(1.55, 0.42, outerMaterial), phase: 0.0, speed: 1.05, height: 1.55 },
    { mesh: flameTongue(1.15, 0.34, midMaterial), phase: 2.1, speed: 1.35, height: 1.15 },
    { mesh: flameTongue(0.78, 0.3, innerMaterial), phase: 4.2, speed: 1.6, height: 0.78 },
  ];
  for (const tongue of tongues) {
    tongue.mesh.position.set(rng.jitter(0.12), 0.24, rng.jitter(0.12));
    group.add(tongue.mesh);
  }

  const light = new THREE.PointLight(0xffa347, 26 * intensity, 30, 1.8);
  light.position.set(0, 1.05, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(512, 512);
  light.shadow.bias = -0.0035;
  group.add(light);

  group.position.copy(position);
  group.position.y = hillHeight(position.x, position.z);

  const smokeTextureMap = smokeTexture();
  const smokePuffs: { sprite: THREE.Sprite; seed: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTextureMap,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        color: "#8f8f96",
      }),
    );
    sprite.scale.setScalar(rng.range(1.4, 2.6));
    group.add(sprite);
    smokePuffs.push({ sprite, seed: i / 16 });
  }

  const emberCount = 90;
  const emberGeometry = new THREE.BufferGeometry();
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSpeeds = new Float32Array(emberCount);
  const emberOffsets = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPositions[i * 3] = rng.jitter(0.5);
    emberPositions[i * 3 + 1] = rng.range(0.1, 1);
    emberPositions[i * 3 + 2] = rng.jitter(0.5);
    emberSpeeds[i] = rng.range(0.5, 1.6);
    emberOffsets[i] = rng.range(0, 1);
  }
  emberGeometry.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
  const embers = new THREE.Points(
    emberGeometry,
    new THREE.PointsMaterial({
      color: "#ffb457",
      size: 0.11,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(embers);

  return {
    group,
    light,
    position: group.position.clone(),
    tick(time, wind) {
      const flicker = 0.86 + Math.sin(time * 11.3) * 0.07 + Math.sin(time * 23.7) * 0.05;
      light.intensity = 26 * intensity * flicker;
      light.distance = 30;

      for (const tongue of tongues) {
        const pulse = 0.86 + Math.sin(time * tongue.speed * 4.2 + tongue.phase) * 0.16;
        tongue.mesh.scale.set(0.9 + pulse * 0.14, pulse, 0.9 + pulse * 0.12);
        tongue.mesh.rotation.y = Math.sin(time * 0.8 + tongue.phase) * 0.3;
        tongue.mesh.rotation.z = Math.sin(time * 1.6 + tongue.phase) * 0.14 - wind * 0.05;
      }
      core.scale.setScalar(0.9 + flicker * 0.2);
      glow.material.opacity = 0.6 + flicker * 0.18;

      for (const puff of smokePuffs) {
        const life = (time * 0.11 + puff.seed) % 1;
        puff.sprite.position.set(
          wind * life * 2.4 + Math.sin(time * 0.5 + puff.seed * 9) * 0.3,
          1.1 + life * 7.5,
          Math.cos(time * 0.4 + puff.seed * 7) * 0.4,
        );
        puff.sprite.scale.setScalar(1.2 + life * 4.2);
        puff.sprite.material.opacity = 0.3 * (1 - life) * life * 3.6;
      }

      const positions = emberGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        const life = (time * 0.4 * emberSpeeds[i] + emberOffsets[i]) % 1;
        positions.setX(i, emberOffsets[i] * 1.2 - 0.6 + wind * life * 1.6 + Math.sin(time * 2 + i) * 0.16);
        positions.setY(i, 0.4 + life * 4.4);
        positions.setZ(i, (emberOffsets[i] - 0.5) * 1.4 + Math.cos(time * 1.7 + i) * 0.2);
      }
      positions.needsUpdate = true;
      (embers.material as THREE.PointsMaterial).opacity = 0.55 + flicker * 0.3;
    },
  };
}
