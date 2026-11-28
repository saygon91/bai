import { ANIMAL_MSG } from '../content/messages';
import { BERKUTCHI_COST, DOG_COST, DOG_PROTECTION, HUNT_FOOD, WOLF_NEAR_PRESSURE } from './balance';
import { payInHeads } from './courtship';
import { addHerd, herdValue } from './herd';
import { addLog } from './log';
import { distancesFrom, regionById, REGIONS, stepsBetween } from './map';
import type { Rng } from './rng';
import type { GameState, Season, WolfPack } from './types';

export function spawnAnimals(state: GameState, rng: Rng): GameState {
  const wolves: WolfPack[] = Object.entries(state.world.regions)
    .filter(([, h]) => h.wolfDen)
    .map(([regionId], i) => ({ id: `w${i}`, regionId, hunger: 0.3 }));
  const sands = REGIONS.filter((r) => r.passable && r.terrain === 'sand');
  return { ...state, wolves, saiga: { regionId: rng.pick(sands).id, size: rng.int(200, 600) } };
}

const passableNeighbors = (id: string) => regionById(id).neighbors.filter((n) => regionById(n).passable);

function stepToward(from: string, target: string): string {
  const d = distancesFrom(target);
  return passableNeighbors(from).reduce((best, n) => ((d.get(n) ?? Infinity) < (d.get(best) ?? Infinity) ? n : best), from);
}

const SAIGA_PREF: Record<Season, (y: number, t: string) => boolean> = {
  spring: (y, t) => y < 500 && (t === 'steppe' || t === 'sand'),
  summer: (y, t) => y < 350 && (t === 'steppe' || t === 'saltflat'),
  autumn: (y, t) => y > 400 && (t === 'steppe' || t === 'sand'),
  winter: (_y, t) => t === 'sand',
};

export function moveAnimals(state: GameState, rng: Rng): GameState {
  const herdHere = herdValue(state.herd) > 0;
  const wolves = state.wolves.map((w) => {
    const winter = state.season === 'winter';
    const hunger = Math.max(0, Math.min(1, w.hunger + (winter ? 0.2 : -0.1)));
    const d = stepsBetween(w.regionId, state.regionId);
    let regionId = w.regionId;
    if (herdHere && d <= 4 && rng.chance(0.55 + 0.3 * hunger)) regionId = stepToward(w.regionId, state.regionId);
    else if (rng.chance(0.5)) {
      const ns = passableNeighbors(w.regionId);
      if (ns.length) regionId = rng.pick(ns);
    }
    const nearSaiga = state.saiga && stepsBetween(regionId, state.saiga.regionId) <= 1;
    return { ...w, regionId, hunger: nearSaiga ? Math.max(0, hunger - 0.3) : hunger };
  });
  let saiga = state.saiga;
  if (saiga) {
    const pref = SAIGA_PREF[state.season];
    const d = distancesFrom(saiga.regionId);
    const targets = REGIONS.filter((r) => r.passable && pref(r.y, r.terrain)).sort((a, b) => (d.get(a.id) ?? Infinity) - (d.get(b.id) ?? Infinity));
    let at = saiga.regionId;
    if (targets.length && targets[0].id !== at) for (let i = 0; i < 2; i++) at = stepToward(at, targets[0].id);
    saiga = { ...saiga, regionId: at, size: Math.min(800, saiga.size + (state.season === 'spring' ? 60 : 0)) };
  }
  return { ...state, wolves, saiga };
}

export function wolfPressure(state: GameState, regionId: string): number {
  let p = 0;
  for (const w of state.wolves) {
    if (w.regionId === regionId) p = Math.max(p, 1);
    else if (regionById(regionId).neighbors.includes(w.regionId)) p = Math.max(p, WOLF_NEAR_PRESSURE);
  }
  return p * (1 - DOG_PROTECTION * state.dogs);
}

export function wolfTracks(state: GameState): string[] {
  return [...new Set(state.wolves.flatMap((w) => [w.regionId, ...passableNeighbors(w.regionId)]))];
}

/** Стаи, которые видит игрок: рядом с аулом всегда, в радиусе 3 — с беркутчи. */
export function visibleWolves(state: GameState): string[] {
  const radius = state.berkutchi ? 3 : 1;
  return [...new Set(state.wolves.map((w) => w.regionId).filter((id) => stepsBetween(state.regionId, id) <= radius))];
}

export function dogsReason(state: GameState): string | null {
  if (state.dogs >= 3) return 'Собак и так целая свора';
  const cost = DOG_COST[state.dogs + 1];
  return herdValue(state.herd) < cost ? `Щенки төбета стоят ${cost} овец` : null;
}

export function buyDogs(state: GameState): GameState {
  const cost = DOG_COST[state.dogs + 1];
  return addLog({ ...state, dogs: (state.dogs + 1) as 1 | 2 | 3, herd: payInHeads(state.herd, cost) }, ANIMAL_MSG.dogs);
}

export function berkutchiReason(state: GameState): string | null {
  if (state.berkutchi) return 'Беркутчи уже живёт в ауле';
  return herdValue(state.herd) < BERKUTCHI_COST ? `Беркутчи придёт за ${BERKUTCHI_COST} овец` : null;
}

export function hireBerkutchi(state: GameState): GameState {
  return addLog({ ...state, berkutchi: true, herd: payInHeads(state.herd, BERKUTCHI_COST) }, ANIMAL_MSG.berkutchi);
}

export function huntReason(state: GameState): string | null {
  if (!state.saiga || stepsBetween(state.regionId, state.saiga.regionId) > 1) return 'Сайгаков поблизости нет';
  return null;
}

export function hunt(state: GameState, rng: Rng): GameState {
  let food = rng.int(HUNT_FOOD[0], HUNT_FOOD[1]);
  if (state.berkutchi) food = Math.round(food * 1.5);
  let s: GameState = {
    ...state,
    stock: { ...state.stock, food: state.stock.food + food },
    saiga: state.saiga ? { ...state.saiga, size: Math.max(0, state.saiga.size - 20) } : null,
  };
  s = addLog(s, ANIMAL_MSG.hunt(food));
  if (s.herd.horse > 0 && rng.chance(0.1)) s = addLog({ ...s, herd: addHerd(s.herd, { horse: -1 }) }, ANIMAL_MSG.huntHorse);
  return s;
}

/** Что игрок знает о волках в области: видимая стая рядом, логово (если разведано) или спокойно. */
export function regionWolfInfo(state: GameState, regionId: string): 'pack' | 'den' | 'calm' {
  const seen = visibleWolves(state);
  if (seen.some((id) => id === regionId || regionById(regionId).neighbors.includes(id))) return 'pack';
  if (state.scouted.includes(regionId) && state.world.regions[regionId]?.wolfDen) return 'den';
  return 'calm';
}
