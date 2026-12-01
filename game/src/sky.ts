// sky.ts — a painted sky dome per shot: night with stars and a moon, a flat
// grey day, and a dawn with a low sun burning through the treeline.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { PALETTE } from "./palette.ts";
import type { ShotName } from "./stage.ts";

interface SkyPalette {
  top: string;
  mid: string;
  horizon: string;
  stars: boolean;
  moon: boolean;
  sun: boolean;
  sunColor: string;
}

const SKIES: Record<ShotName, SkyPalette> = {
  cover: { top: PALETTE.nightSkyTop, mid: PALETTE.nightSkyMid, horizon: PALETTE.nightSkyHorizon, stars: true, moon: true, sun: false, sunColor: "#ffffff" },
  day: { top: PALETTE.daySkyTop, mid: PALETTE.daySkyMid, horizon: PALETTE.daySkyHorizon, stars: false, moon: false, sun: false, sunColor: "#ffffff" },
  proof: { top: "#05070d", mid: "#0a0f1b", horizon: "#141d2c", stars: true, moon: false, sun: false, sunColor: "#ffffff" },
  dawn: { top: PALETTE.dawnSkyTop, mid: PALETTE.dawnSkyMid, horizon: PALETTE.dawnSkyHorizon, stars: false, moon: false, sun: true, sunColor: "#ffd39a" },
};

function skyDome(palette: SkyPalette): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(190, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(palette.top) },
      midColor: { value: new THREE.Color(palette.mid) },
      horizonColor: { value: new THREE.Color(palette.horizon) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorld;
      void main() {
        float h = clamp(vWorld.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 lower = mix(horizonColor, midColor, smoothstep(0.30, 0.52, h));
        vec3 color = mix(lower, topColor, smoothstep(0.50, 0.95, h));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geometry, material);
}

function starField(): THREE.Points {
  const count = 900;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = RNG.range(0, Math.PI * 2);
    const phi = Math.acos(RNG.range(0.02, 0.95));
    const radius = 165;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.cos(phi) * radius * 0.9 + 12;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: "#dfe8ff",
    size: 0.62,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  return new THREE.Points(geometry, material);
}

function moon(): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({ color: "#e9f1ff", fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4.2, 24, 18), material);
  mesh.position.set(-58, 46, -96);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(7.4, 24, 18),
    new THREE.MeshBasicMaterial({ color: "#9fb6e8", transparent: true, opacity: 0.16, depthWrite: false, fog: false }),
  );
  mesh.add(halo);
  return mesh;
}

function sun(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 24, 18),
    new THREE.MeshBasicMaterial({ color: "#ffe6b4", fog: false }),
  );
  mesh.position.set(-58, 6, -102);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(15, 24, 18),
    new THREE.MeshBasicMaterial({ color: "#ffb066", transparent: true, opacity: 0.3, depthWrite: false, fog: false }),
  );
  mesh.add(halo);
  return mesh;
}

export function buildSky(shot: ShotName): THREE.Group {
  const palette = SKIES[shot];
  const group = new THREE.Group();
  group.name = "sky";
  group.add(skyDome(palette));
  if (palette.stars) group.add(starField());
  if (palette.moon) group.add(moon());
  if (palette.sun) group.add(sun());
  return group;
}
