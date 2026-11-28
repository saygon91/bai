import { Delaunay } from 'd3-delaunay';
import { MAP_H, MAP_W, SITES, type Site } from '../content/map';

export interface Region extends Site {
  polygon: [number, number][];
  neighbors: string[];
  passable: boolean;
}

export function buildRegions(sites: Site[] = SITES): Region[] {
  const delaunay = Delaunay.from(sites, (p) => p.x, (p) => p.y);
  const voronoi = delaunay.voronoi([0, 0, MAP_W, MAP_H]);
  return sites.map((site, i) => {
    const poly = voronoi.cellPolygon(i) ?? [];
    return {
      ...site,
      polygon: poly.slice(0, -1).map(([x, y]) => [x, y] as [number, number]),
      neighbors: [...voronoi.neighbors(i)].map((j) => sites[j].id),
      passable: site.terrain !== 'mountain' || !!site.pass,
    };
  });
}

export const REGIONS: Region[] = buildRegions();
const BY_ID = new Map(REGIONS.map((r) => [r.id, r]));

export function regionById(id: string): Region {
  const r = BY_ID.get(id);
  if (!r) throw new Error(`Нет области ${id}`);
  return r;
}

export function hasRegion(id: string): boolean {
  return BY_ID.has(id);
}

/** Расстояния в шагах по проходимым областям от `from`. */
export function distancesFrom(from: string, maxSteps = Infinity): Map<string, number> {
  const dist = new Map<string, number>([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    const d = dist.get(cur)!;
    if (d >= maxSteps) continue;
    for (const n of regionById(cur).neighbors) {
      if (dist.has(n) || !regionById(n).passable) continue;
      dist.set(n, d + 1);
      queue.push(n);
    }
  }
  return dist;
}

export function stepsBetween(a: string, b: string): number {
  return distancesFrom(a).get(b) ?? Infinity;
}

export function within(id: string, steps: number): string[] {
  return [...distancesFrom(id, steps).keys()].filter((x) => x !== id);
}

export function pointInPolygon([x, y]: [number, number], poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
