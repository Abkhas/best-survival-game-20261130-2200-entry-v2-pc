// textures.ts — every surface texture is painted procedurally on a canvas from
// the seeded RNG, so the wood, parchment and stone grain are identical on every
// run and need no image files.
import * as THREE from "../vendor/three.min.js";
import { RNG } from "./seeded.ts";
import { PALETTE } from "./palette.ts";

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context unavailable");
  return { canvas, ctx };
}

function finish(canvas: HTMLCanvasElement, repeat: number): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Rough dark timber with visible grain and knots. */
export function woodTexture(repeat = 2): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i++) {
    const y = RNG.range(0, size);
    ctx.strokeStyle = RNG.chance(0.5) ? "rgba(20,12,6,0.35)" : "rgba(120,86,52,0.22)";
    ctx.lineWidth = RNG.range(0.5, 2.2);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) {
      ctx.lineTo(x, y + Math.sin((x + i) * 0.05) * RNG.range(0.4, 2.4));
    }
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const cx = RNG.range(0, size);
    const cy = RNG.range(0, size);
    ctx.strokeStyle = "rgba(15,9,4,0.5)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, RNG.range(3, 7), RNG.range(2, 4), RNG.range(0, 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  return finish(canvas, repeat);
}

/** Weathered stone: mottled grey with darker pits. */
export function stoneTexture(repeat = 2): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = PALETTE.rock;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const shade = RNG.int(20, 90);
    ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 8},${RNG.range(0.08, 0.3)})`;
    ctx.beginPath();
    ctx.arc(RNG.range(0, size), RNG.range(0, size), RNG.range(1, 9), 0, Math.PI * 2);
    ctx.fill();
  }
  return finish(canvas, repeat);
}

/** Deep pine-needle earth. */
export function groundTexture(repeat = 24): THREE.CanvasTexture {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const tone = RNG.chance(0.6) ? 26 : 58;
    ctx.fillStyle = `rgba(${tone},${tone + 12},${tone - 4},${RNG.range(0.15, 0.5)})`;
    ctx.fillRect(RNG.range(0, size), RNG.range(0, size), RNG.range(1, 4), RNG.range(1, 3));
  }
  return finish(canvas, repeat);
}

/** Parchment for the HUD plaques: warm paper with a burnt edge. */
export function parchmentTexture(): HTMLCanvasElement {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(${RNG.int(150, 190)},${RNG.int(128, 160)},${RNG.int(90, 120)},${RNG.range(0.03, 0.14)})`;
    ctx.beginPath();
    ctx.arc(RNG.range(0, size), RNG.range(0, size), RNG.range(1, 14), 0, Math.PI * 2);
    ctx.fill();
  }
  const edge = ctx.createRadialGradient(size / 2, size / 2, size * 0.32, size / 2, size / 2, size * 0.72);
  edge.addColorStop(0, "rgba(120,88,50,0)");
  edge.addColorStop(1, "rgba(92,64,32,0.55)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Painted gold plaque surface: brushed metal with a soft specular band. */
export function goldTexture(): HTMLCanvasElement {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size);
  const base = ctx.createLinearGradient(0, 0, 0, size);
  base.addColorStop(0, "#c98f2e");
  base.addColorStop(0.35, PALETTE.gold);
  base.addColorStop(0.62, PALETTE.goldPale);
  base.addColorStop(1, PALETTE.goldDeep);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 300; i++) {
    ctx.strokeStyle = `rgba(255,238,190,${RNG.range(0.02, 0.12)})`;
    ctx.lineWidth = RNG.range(0.4, 1.3);
    const y = RNG.range(0, size);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + RNG.jitter(3));
    ctx.stroke();
  }
  return canvas;
}

/** Radial glow used for light pools, embers and eyes. */
export function glowTexture(inner = "rgba(255,240,200,1)", outer = "rgba(255,180,80,0)"): THREE.CanvasTexture {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.45, outer.replace(/,\s*0\)$/, ",0.35)"));
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft round smoke puff. */
export function smokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(200,200,205,0.55)");
  gradient.addColorStop(0.55, "rgba(150,150,160,0.22)");
  gradient.addColorStop(1, "rgba(120,120,130,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
