// seeded.ts — deterministic randomness. The whole game derives from a single
// mulberry32 seed; there is no Math.random anywhere in game/.
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Small ergonomic wrapper so call sites read cleanly. */
export class Seeded {
  readonly rand: Rng;
  constructor(public readonly seed: number) {
    this.rand = mulberry32(seed);
  }

  /** Float in [min, max). */
  range(min: number, max: number): number {
    return min + (max - min) * this.rand();
  }

  /** Float in [-spread, +spread). */
  jitter(spread: number): number {
    return this.range(-spread, spread);
  }

  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.rand() * items.length)];
  }

  chance(probability: number): boolean {
    return this.rand() < probability;
  }
}

/** One shared generator so the world is reproducible end to end. */
export const WORLD_SEED = 19840217;
export const RNG = new Seeded(WORLD_SEED);
