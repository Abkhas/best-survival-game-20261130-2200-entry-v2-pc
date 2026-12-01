// soundring.ts — the bell's sound ring. A visible circle on the ground that
// expands out from the tower; anything it passes inside is revealed (wisps show
// as glowing eyes) and stunned for five seconds.
//
// Two circles, two systems, one resource: this is the sound circle, and
// lantern.ts holds the light circle.
import * as THREE from "../vendor/three.min.js";
import { hillHeight } from "./terrain.ts";

export const RING_MAX_RADIUS = 22;
export const RING_TRAVEL_SECONDS = 1.35;
export const STUN_SECONDS = 5;

export interface SoundRing {
  group: THREE.Group;
  origin: THREE.Vector3;
  /** 0 → 1 across the life of one ring. */
  progress: number;
  radius: number;
  /** Number of rings currently travelling. */
  active: number;
  ring: (count?: number) => void;
  tick: (dt: number) => void;
}

export function buildSoundRing(origin: THREE.Vector3): SoundRing {
  const group = new THREE.Group();
  group.name = "soundRing";

  const groundY = hillHeight(origin.x, origin.z) + 0.09;

  function ringMesh(): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.988, 1, 96),
      new THREE.MeshBasicMaterial({
        color: "#bfe9ff",
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, groundY, origin.z);
    group.add(mesh);
    return mesh;
  }

  // Three concentric bands so the ring reads as sound, not a drawn circle.
  const bands = [ringMesh(), ringMesh(), ringMesh()];

  // A faint disc inside the leading edge, so the lit area reads as a region.
  const wash = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({
      color: "#8fd4ff",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  wash.rotation.x = -Math.PI / 2;
  wash.position.set(origin.x, groundY - 0.005, origin.z);
  group.add(wash);

  const state = {
    progress: 0.82,
    radius: RING_MAX_RADIUS * 0.82,
    active: 1,
  } as SoundRing;

  state.group = group;
  state.origin = origin.clone();
  state.ring = (count = 1) => {
    state.progress = 0;
    state.active = count;
  };
  state.tick = (dt) => {
    if (state.active > 0) {
      state.progress = Math.min(1, state.progress + dt / RING_TRAVEL_SECONDS);
      if (state.progress >= 1) {
        state.active = Math.max(0, state.active - 1);
      }
    }
    state.radius = RING_MAX_RADIUS * state.progress;
    const fade = Math.pow(1 - state.progress, 0.65);

    bands.forEach((band, index) => {
      const lag = index * 0.075;
      const bandProgress = Math.max(0, state.progress - lag);
      const radius = Math.max(0.001, RING_MAX_RADIUS * bandProgress);
      band.scale.setScalar(radius);
      const material = band.material as THREE.MeshBasicMaterial;
      material.opacity = state.active > 0 ? fade * (0.85 - index * 0.2) : 0;
    });

    wash.scale.setScalar(Math.max(0.001, state.radius));
    (wash.material as THREE.MeshBasicMaterial).opacity = state.active > 0 ? 0.1 * fade : 0;
  };

  // Start the cover with the ring already sweeping the pack.
  state.tick(0);
  return state;
}

/** Is a world position inside the moving band of the current ring? */
export function insideRing(ring: SoundRing, x: number, z: number, tolerance = 2.6): boolean {
  const distance = Math.hypot(x - ring.origin.x, z - ring.origin.z);
  return Math.abs(distance - ring.radius) < tolerance;
}

/** Has the ring already swept past this position? (used for the stun timer) */
export function sweptBy(ring: SoundRing, x: number, z: number): boolean {
  const distance = Math.hypot(x - ring.origin.x, z - ring.origin.z);
  return ring.active > 0 && distance <= ring.radius;
}
