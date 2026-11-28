/** Сид-генератор mulberry32. Состояние — одно uint32, его можно сохранить и продолжить. */
export interface Rng {
  /** Число в [0, 1). */
  next(): number;
  /** Целое в [min, max] включительно. */
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly { item: T; weight: number }[]): T;
  readonly state: number;
}

export function seedFrom(n: number): number {
  return (Math.floor(Math.abs(n)) % 4294967296) >>> 0;
}

export function createRng(state: number): Rng {
  let s = seedFrom(state);
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    chance(p) {
      return next() < p;
    },
    pick(items) {
      if (items.length === 0) throw new Error('pick из пустого списка');
      return items[Math.floor(next() * items.length)];
    },
    weighted(items) {
      const total = items.reduce((sum, x) => sum + Math.max(0, x.weight), 0);
      if (total <= 0) throw new Error('weighted без положительных весов');
      let roll = next() * total;
      for (const x of items) {
        const w = Math.max(0, x.weight);
        if (w === 0) continue;
        if (roll < w) return x.item;
        roll -= w;
      }
      return items.filter((x) => x.weight > 0).at(-1)!.item;
    },
    get state() {
      return s;
    },
  };
}
