// outline.ts — outline and silhouette first, on every object.
//
// Every visible mesh gets an inverted-hull outline: a copy of the geometry,
// rendered from the back faces, pushed slightly outward along its normals and
// filled with near-black. That gives the whole world a drawn, inked edge, and
// it means each object reads as a silhouette before any surface detail lands.
import * as THREE from "../vendor/three.min.js";
import { PALETTE } from "./palette.ts";

const outlineMaterial = new THREE.MeshBasicMaterial({
  color: PALETTE.outline,
  side: THREE.BackSide,
});

/** Dark flat material used while an object is still only a silhouette. */
const silhouetteMaterial = new THREE.MeshBasicMaterial({
  color: PALETTE.silhouette,
  side: THREE.FrontSide,
});

export interface OutlineOptions {
  /** How far the hull is pushed out, in world units. */
  thickness?: number;
  /** Draw the hull only (no fill) — used for distant treelines. */
  hullOnly?: boolean;
}

/**
 * Wrap a mesh in an inverted-hull outline. Returns the mesh for chaining.
 * The outline is parented to the mesh so it follows every transform.
 */
export function outline(mesh: THREE.Mesh, options: OutlineOptions = {}): THREE.Mesh {
  const thickness = options.thickness ?? 0.035;
  const hull = new THREE.Mesh(mesh.geometry, outlineMaterial);
  hull.scale.setScalar(1 + thickness);
  hull.renderOrder = -1;
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.name = `${mesh.name || "mesh"}-outline`;
  mesh.add(hull);
  return mesh;
}

/**
 * Build a mesh with an outline in one call. This is the default way the game
 * makes anything solid: geometry in, inked silhouette out.
 */
export function solid(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  options: OutlineOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  outline(mesh, options);
  return mesh;
}

/**
 * Silhouette-first reveal: every object starts as a flat dark shape and its
 * surface material fades up behind the inked edge. `t` runs 0 → 1.
 */
export function revealSilhouette(group: THREE.Object3D, t: number): void {
  const clamped = Math.max(0, Math.min(1, t));
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child.name.endsWith("-outline")) return;
    const material = child.material;
    if (Array.isArray(material)) return;
    if (material === silhouetteMaterial) return;
    if (!("opacity" in material)) return;
    // Leave already-transparent effect materials (fire, glow, glass) alone.
    if (material.transparent) return;
    const base = (material.userData.baseOpacity as number | undefined) ?? 1;
    material.transparent = clamped < 1;
    material.opacity = base * clamped;
  });
}

/** A flat dark shape used for far treelines and background ridges. */
export function silhouettePlane(width: number, height: number, color = PALETTE.silhouette): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  return mesh;
}

/** Reusable silhouette material for instanced distant shapes. */
export const SILHOUETTE_MATERIAL = silhouetteMaterial;
