// labels.ts — the only text allowed near the centre of the frame: numbers
// attached to world objects (a live distance tag, a store loss) plus one
// "LUNGE!". Each label is projected from a world position every frame, so it
// tracks its creature as the camera and the creature move.
import * as THREE from "../vendor/three.min.js";
import type { Stage } from "./stage.ts";

export interface Label {
  el: HTMLDivElement;
  world: THREE.Vector3;
  offset: number;
  tone: "distance" | "danger" | "loot";
  visible: boolean;
}

export interface LabelLayer {
  root: HTMLDivElement;
  add: (text: string, world: THREE.Vector3, tone?: Label["tone"], offset?: number) => Label;
  update: (stage: Stage) => void;
}

export function createLabelLayer(host: HTMLElement): LabelLayer {
  const root = document.createElement("div");
  root.className = "label-layer";
  host.appendChild(root);
  const labels: Label[] = [];

  const projected = new THREE.Vector3();

  return {
    root,
    add(text, world, tone = "distance", offset = 0) {
      const el = document.createElement("div");
      el.className = `world-label world-label--${tone}`;
      el.textContent = text;
      root.appendChild(el);
      const label: Label = { el, world: world.clone(), offset, tone, visible: true };
      labels.push(label);
      return label;
    },
    update(stage) {
      const { camera, renderer } = stage;
      const size = renderer.getSize(new THREE.Vector2());
      for (const label of labels) {
        if (!label.visible) {
          label.el.style.display = "none";
          continue;
        }
        projected.copy(label.world).project(camera);
        if (projected.z > 1) {
          label.el.style.display = "none";
          continue;
        }
        label.el.style.display = "block";
        const x = (projected.x * 0.5 + 0.5) * size.x;
        const y = (-projected.y * 0.5 + 0.5) * size.y + label.offset;
        label.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    },
  };
}
