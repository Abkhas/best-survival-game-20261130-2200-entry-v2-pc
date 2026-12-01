// stage.ts — the renderer, the scene, the camera and the four framings.
// The centre of every frame is the world; the HUD lives only at the edges.
import * as THREE from "../vendor/three.min.js";
import { PALETTE } from "./palette.ts";

export type ShotName = "cover" | "day" | "proof" | "dawn";

export const SHOT_SIZE = { width: 1280, height: 800 } as const;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(SHOT_SIZE.width, SHOT_SIZE.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(40, SHOT_SIZE.width / SHOT_SIZE.height, 0.1, 400);

  return { renderer, scene, camera };
}

interface CameraRig {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

/**
 * Camera placements. The cover pushes in low and close so the Pale King is
 * big in frame and the bell tower still reads behind Ash; dawn pulls back and
 * lifts so the retreating King and the cracked beam both land in shot.
 */
export const CAMERAS: Record<ShotName, CameraRig> = {
  cover: {
    position: [12.5, 7.6, 15.5],
    target: [0.0, 2.5, 0.2],
    fov: 42,
  },
  day: {
    position: [15.6, 10.6, 18.2],
    target: [0.0, 2.0, 0.4],
    fov: 44,
  },
  proof: {
    position: [12.4, 7.6, 15.4],
    target: [0.0, 2.4, 0.0],
    fov: 42,
  },
  dawn: {
    position: [16.0, 9.0, 19.0],
    target: [-1.2, 3.0, -2.0],
    fov: 45,
  },
};

export function placeCamera(camera: THREE.PerspectiveCamera, shot: ShotName): void {
  const rig = CAMERAS[shot];
  camera.position.set(...rig.position);
  camera.fov = rig.fov;
  camera.lookAt(new THREE.Vector3(...rig.target));
  camera.updateProjectionMatrix();
}

export interface SkySettings {
  fogColor: string;
  fogDensity: number;
  ambient: number;
  ambientColor: string;
  keyIntensity: number;
  keyColor: string;
  keyPosition: [number, number, number];
  exposure: number;
}

export const SKY_BY_SHOT: Record<ShotName, SkySettings> = {
  cover: {
    fogColor: PALETTE.fogNight,
    fogDensity: 0.017,
    ambient: 0.95,
    ambientColor: "#435a7d",
    keyIntensity: 1.35,
    keyColor: "#a8c2e6",
    keyPosition: [-14, 22, 10],
    exposure: 1.34,
  },
  day: {
    fogColor: PALETTE.fogDay,
    fogDensity: 0.013,
    ambient: 1.0,
    ambientColor: "#cfd8d2",
    keyIntensity: 2.1,
    keyColor: "#fff2d8",
    keyPosition: [-12, 20, 8],
    exposure: 1.0,
  },
  proof: {
    fogColor: "#070a12",
    fogDensity: 0.019,
    ambient: 0.7,
    ambientColor: "#354964",
    keyIntensity: 0.95,
    keyColor: "#9ab6dd",
    keyPosition: [-14, 22, 10],
    exposure: 1.08,
  },
  dawn: {
    fogColor: PALETTE.fogDawn,
    fogDensity: 0.016,
    ambient: 1.05,
    ambientColor: "#b48a86",
    keyIntensity: 1.85,
    keyColor: "#ffc48a",
    keyPosition: [-20, 9, -16],
    exposure: 1.3,
  },
};
