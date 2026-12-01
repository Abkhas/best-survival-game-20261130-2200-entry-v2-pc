// wisps.ts — shadow creatures that are invisible until a bell ring sweeps over
// them. After reveal they are blue ghostly bodies with two bright eyes and a
// five-second stun pulse.
import * as THREE from "../vendor/three.min.js";
import { solid } from "./outline.ts";
import { PALETTE } from "./palette.ts";
import { glowTexture } from "./textures.ts";
import { hillHeight } from "./terrain.ts";
import type { SoundRing } from "./soundring.ts";
import { sweptBy } from "./soundring.ts";

export interface Wisp {
  group: THREE.Group;
  position: THREE.Vector3;
  revealed: boolean;
  stunnedUntil: number;
  tick: (time: number, elapsed: number, ring: SoundRing) => void;
}

export function buildWisp(position: THREE.Vector3, phase: number): Wisp {
  const group = new THREE.Group();
  group.name = "wisp";
  group.position.set(position.x, hillHeight(position.x, position.z) + 0.8, position.z);

  const bodyMaterial = new THREE.MeshBasicMaterial({
    color: PALETTE.wisp,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const body = solid(new THREE.SphereGeometry(0.45, 10, 8), bodyMaterial, { thickness: 0.08 });
  body.scale.set(0.65, 1.4, 0.45);
  group.add(body);

  const tail = solid(new THREE.ConeGeometry(0.42, 1.25, 7), bodyMaterial, { thickness: 0.07 });
  tail.position.y = -0.75;
  group.add(tail);

  const eyeMap = glowTexture("rgba(230,255,255,1)", "rgba(100,220,255,0)");
  const eyes: THREE.Sprite[] = [];
  for (const x of [-0.14, 0.14] as const) {
    const eye = new THREE.Sprite(new THREE.SpriteMaterial({
      map: eyeMap,
      color: "#c7f7ff",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }));
    eye.scale.setScalar(0.6);
    eye.position.set(x, 0.15, 0.42);
    eye.renderOrder = 15;
    group.add(eye);
    eyes.push(eye);
  }

  let revealed = false;
  let stunnedUntil = 0;
  return {
    group,
    position: group.position,
    get revealed() { return revealed; },
    set revealed(value: boolean) { revealed = value; },
    get stunnedUntil() { return stunnedUntil; },
    set stunnedUntil(value: number) { stunnedUntil = value; },
    tick(time, elapsed, ring) {
      if (sweptBy(ring, position.x, position.z)) {
        revealed = true;
        stunnedUntil = Math.max(stunnedUntil, elapsed + 5);
      }
      const active = revealed ? 1 : 0;
      bodyMaterial.opacity = active * (0.3 + Math.sin(time * 2 + phase) * 0.08);
      eyes.forEach((eye, index) => {
        eye.material.opacity = active * (0.78 + Math.sin(time * 4 + index) * 0.15);
      });
      const stunned = elapsed < stunnedUntil;
      group.position.y = hillHeight(position.x, position.z) + 0.8 + Math.sin(time * 1.4 + phase) * 0.25;
      group.rotation.y = Math.sin(time * 0.7 + phase) * 0.55;
      group.scale.setScalar(stunned ? 0.92 + Math.sin(time * 15) * 0.08 : 1);
      group.visible = revealed;
    },
  };
}
