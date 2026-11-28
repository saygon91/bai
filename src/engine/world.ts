import { RIVERS } from '../content/map';
import { SIGNS } from '../content/signs';
import { GRASS_BASE, GRASS_SPREAD, GROUNDWATER_BASE, OLD_WELL_CHANCE, SPRING_CHANCE, WOLF_DENS } from './balance';
import { pointInPolygon, REGIONS } from './map';
import { createRng, type Rng } from './rng';
import { SEASONS, type HiddenRegion, type World } from './types';

/** Области, через которые течёт река (по точкам вдоль русла через каждые ~10 единиц). */
const RIVER_REGIONS: Set<string> = (() => {
  const set = new Set<string>();
  for (const river of RIVERS) {
    for (let i = 0; i < river.points.length - 1; i++) {
      const [x1, y1] = river.points[i];
      const [x2, y2] = river.points[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 10));
      for (let k = 0; k <= n; k++) {
        const p: [number, number] = [x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n];
        const r = REGIONS.find((reg) => pointInPolygon(p, reg.polygon));
        if (r) set.add(r.id);
      }
    }
  }
  return set;
})();

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function hidden(regionId: string, rng: Rng): HiddenRegion {
  const r = REGIONS.find((x) => x.id === regionId)!;
  const mult = 1 + (rng.next() * 2 - 1) * GRASS_SPREAD;
  const grass = Object.fromEntries(
    SEASONS.map((s) => [s, Math.round(GRASS_BASE[r.terrain][s] * mult * (0.9 + rng.next() * 0.2))]),
  ) as HiddenRegion['grass'];
  const groundwater = clamp(GROUNDWATER_BASE[r.terrain] + (rng.next() * 2 - 1) * 0.25, 0.05, 0.95);
  let water: HiddenRegion['water'] = 'none';
  if (RIVER_REGIONS.has(regionId) && r.passable) water = 'river';
  else if (rng.chance(SPRING_CHANCE[r.terrain])) water = 'spring';
  else if (rng.chance(OLD_WELL_CHANCE[r.terrain])) water = 'well';
  return { grass, water, groundwater: Math.round(groundwater * 100) / 100, wolfDen: false };
}

export function generateWorld(seed: number): World {
  const rng = createRng(seed ^ 0x5bd1e995);
  const regions: Record<string, HiddenRegion> = {};
  for (const r of REGIONS) regions[r.id] = hidden(r.id, rng);

  const denCandidates = REGIONS.filter((r) => r.passable && r.terrain !== 'saltflat' && !r.city);
  const dens = rng.int(WOLF_DENS[0], WOLF_DENS[1]);
  const pool = [...denCandidates];
  for (let i = 0; i < dens && pool.length; i++) {
    const pick = rng.weighted(pool.map((r) => ({ item: r, weight: r.terrain === 'foothill' || r.terrain === 'mountain' ? 3 : 1 })));
    regions[pick.id].wolfDen = true;
    pool.splice(pool.indexOf(pick), 1);
  }

  const signs: Record<string, string[]> = {};
  for (const r of REGIONS) {
    if (!r.passable) {
      signs[r.id] = [];
      continue;
    }
    const h = regions[r.id];
    const denNear = r.neighbors.some((n) => regions[n].wolfDen);
    const rolled = SIGNS.map((s) => ({ id: s.id, p: s.when(h, r.terrain, { denNear }) }));
    let got = rolled.filter((x) => rng.chance(x.p));
    if (got.length === 0) got = [rolled.reduce((a, b) => (b.p > a.p ? b : a))];
    while (got.length > 3) got.splice(Math.floor(rng.next() * got.length), 1);
    signs[r.id] = got.map((x) => x.id);
  }
  return { regions, signs };
}
