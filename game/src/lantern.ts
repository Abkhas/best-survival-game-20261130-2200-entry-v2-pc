// lantern.ts — the lantern and the light pool it throws on the ground.
// The pool is a real circle in the world: wolves will not cross it, and
// lighting the lantern widens it by three metres.
import * as THREE from "../vendor/three.min.js";
import { PALETTE } from "./palette.ts";
import { glowTexture } from "./textures.ts";
import { solid, outline } from "./outline.ts";
import { hillHeight } from "./terrain.ts";

export const BASE_LIGHT_RADIUS = 5.0;
export const LIGHT_BOOST = 3.0;

export interface Lantern {
  group: THREE.Group;
  light: THREE.PointLight;
  /** The visible circle of light on the ground. */
  pool: THREE.Object3D;
  position: THREE.Vector3;
  tick: (time: number) => void;
}

export function buildLantern(position: THREE.Vector3, lit: boolean, radius: number): Lantern {
  const group = new THREE.Group();
  group.name = "lantern";

  const iron = new THREE.MeshStandardMaterial({ color: "#3c3a34", metalness: 0.7, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({
    color: "#ffcf8a",
    transparent: true,
    opacity: 0.42,
    emissive: new THREE.Color(PALETTE.fireMid),
    emissiveIntensity: lit ? 1.6 : 0.05,
    roughness: 0.3,
  });

  const top = solid(new THREE.CylinderGeometry(0.3, 0.22, 0.12, 10), iron, { thickness: 0.06 });
  top.position.y = 0.62;
  group.add(top);
  const cap = solid(new THREE.ConeGeometry(0.32, 0.22, 10), iron, { thickness: 0.06 });
  cap.position.y = 0.77;
  group.add(cap);

  const body = solid(new THREE.CylinderGeometry(0.22, 0.24, 0.62, 8), glass, { thickness: 0.05 });
  body.position.y = 0.24;
  group.add(body);

  const ring = outline(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 14), iron), { thickness: 0.08 });
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.58;
  group.add(ring);

  const handle = outline(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 5, 12, Math.PI), iron), { thickness: 0.1 });
  handle.position.y = 0.84;
  group.add(handle);

  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshBasicMaterial({ color: PALETTE.fireCore }),
  );
  flame.position.y = 0.24;
  group.add(flame);

  const light = new THREE.PointLight(0xffc87a, lit ? 13 * (radius / BASE_LIGHT_RADIUS) : 0, 26, 1.6);
  light.position.y = 0.34;
  light.castShadow = false;
  group.add(light);

  // The light pool: a lit disc plus a bright rim, both lying on the hill.
  const poolGroup = new THREE.Group();
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 48),
    new THREE.MeshBasicMaterial({
      map: glowTexture("rgba(255,226,170,0.85)", "rgba(255,170,60,0)"),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: lit ? 0.6 : 0,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  poolGroup.add(pool);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.34, radius, 64),
    new THREE.MeshBasicMaterial({
      color: "#ffd79a",
      transparent: true,
      opacity: lit ? 0.72 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  rim.rotation.x = -Math.PI / 2;
  poolGroup.add(rim);

  const poolGroundY = hillHeight(position.x, position.z) + 0.07;
  poolGroup.position.set(position.x, poolGroundY, position.z);
  poolGroup.name = "lightPool";

  group.position.copy(position);
  group.position.y = hillHeight(position.x, position.z);

  return {
    group,
    light,
    pool: poolGroup,
    position: group.position.clone(),
    tick(time) {
      const flicker = 0.88 + Math.sin(time * 8.7) * 0.06 + Math.sin(time * 17.3) * 0.04;
      light.intensity = lit ? 13 * (radius / BASE_LIGHT_RADIUS) * flicker : 0;
      (pool.material as THREE.MeshBasicMaterial).opacity = lit ? 0.5 + flicker * 0.16 : 0;
      (rim.material as THREE.MeshBasicMaterial).opacity = lit ? 0.62 + flicker * 0.16 : 0;
      flame.scale.setScalar(0.9 + flicker * 0.18);
    },
  };
}
