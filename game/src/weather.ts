// weather.ts — the world stays alive in the still: rain falls in slanted
// seeded streaks, embers drift up from the fire, and mist bands crawl over the
// hill. Fog itself is set per shot on the scene.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { glowTexture, smokeTexture } from "./textures.ts";

export interface Weather {
  group: THREE.Group;
  tick: (time: number) => void;
}

/**
 * Rain streaks. `keepClear` is the lens position: drops close to the camera
 * would project as enormous lines across the whole frame, so the field is
 * recessed around it and the rain reads as weather, not as scratches.
 */
export function buildRain(count = 620, area = 42, keepClear = new THREE.Vector3(0, 0, 0)): Weather {
  const group = new THREE.Group();
  group.name = "rain";
  const positions = new Float32Array(count * 6);
  const tops = new Float32Array(count);
  let i = 0;
  while (i < count) {
    const x = RNG.range(-area, area);
    const y = RNG.range(0, 26);
    const z = RNG.range(-area, area);
    if (Math.hypot(x - keepClear.x, z - keepClear.z) < 11) continue;
    const length = RNG.range(0.35, 0.95);
    positions[i * 6] = x;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = z;
    positions[i * 6 + 3] = x + 0.16;
    positions[i * 6 + 4] = y - length;
    positions[i * 6 + 5] = z;
    tops[i] = y;
    i += 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.LineBasicMaterial({
    color: "#9fb6d4",
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geometry, material);
  group.add(lines);

  return {
    group,
    tick(time) {
      const attribute = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const fall = (tops[i] - time * 11 * (0.6 + (i % 7) * 0.08)) % 26;
        const y = fall < 0 ? fall + 26 : fall;
        const length = 0.35 + (i % 5) * 0.12;
        // Vertex indices, not float offsets: `base` is drop i's first vertex,
        // `base + 1` its second. Using the float offset here would move the
        // end of one streak onto a vertex 30 drops away and draw a net across
        // the sky instead of rain.
        const base = i * 2;
        const x = attribute.getX(base);
        attribute.setY(base, y);
        attribute.setX(base + 1, x + 0.16 - Math.sin(time * 0.6) * 0.05);
        attribute.setY(base + 1, y - length);
      }
      attribute.needsUpdate = true;
    },
  };
}

export function buildAirEmbers(count = 160): Weather {
  const group = new THREE.Group();
  group.name = "airEmbers";
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = RNG.range(-16, 16);
    positions[i * 3 + 1] = RNG.range(0.2, 9);
    positions[i * 3 + 2] = RNG.range(-16, 16);
    seeds[i] = RNG.range(0, 1);
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: glowTexture("rgba(255,220,150,1)", "rgba(255,120,30,0)"),
      color: "#ffb45e",
      size: 0.24,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(points);
  return {
    group,
    tick(time) {
      const attribute = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const seed = seeds[i];
        const life = (time * 0.07 * (0.6 + seed) + seed) % 1;
        attribute.setX(i, Math.sin(time * 0.4 + seed * 12) * 4 + (seed - 0.5) * 12);
        attribute.setY(i, 0.4 + life * 11);
        attribute.setZ(i, Math.cos(time * 0.33 + seed * 9) * 4 + (seed - 0.5) * 12);
      }
      attribute.needsUpdate = true;
    },
  };
}

/** Low mist bands that crawl across the slope. */
export function buildMist(count = 18, color = "#7d8ea8"): Weather {
  const group = new THREE.Group();
  group.name = "mist";
  const map = smokeTexture();
  const puffs: Array<{ sprite: THREE.Sprite; phase: number; radius: number; height: number }> = [];
  for (let i = 0; i < count; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0.11, depthWrite: false }),
    );
    sprite.scale.setScalar(RNG.range(12, 26));
    group.add(sprite);
    puffs.push({
      sprite,
      phase: RNG.range(0, Math.PI * 2),
      radius: RNG.range(10, 34),
      height: RNG.range(0.6, 2.4),
    });
  }
  return {
    group,
    tick(time) {
      for (const puff of puffs) {
        const drift = time * 0.06 + puff.phase;
        puff.sprite.position.set(
          Math.cos(drift) * puff.radius,
          puff.height + Math.sin(time * 0.4 + puff.phase) * 0.35,
          Math.sin(drift * 0.8) * puff.radius,
        );
      }
    },
  };
}
