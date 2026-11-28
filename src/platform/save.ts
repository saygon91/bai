import { EVENTS } from '../content/events';
import { hasRegion, regionById, REGIONS } from '../engine/map';
import { generateWorld } from '../engine/world';
import { SIGNS } from '../content/signs';
import { ORIGINS } from '../content/origins';
import { SEASONS, SPECIES, type GameState } from '../engine/types';

export const SAVE_VERSION = 2;

/** savedAt — когда записано (мс); по нему выбирается более свежее из localStorage и облака. */
export function serialize(state: GameState, savedAt = Date.now()): string {
  return JSON.stringify({ v: SAVE_VERSION, savedAt, state });
}

export function savedAtOf(raw: string | null): number {
  if (!raw) return -1;
  try {
    const t = Number(JSON.parse(raw)?.savedAt);
    return Number.isFinite(t) ? t : 0;
  } catch {
    return -1;
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function looksLikeState(s: unknown): s is GameState {
  if (!isObj(s)) return false;
  if (s.version !== 2 || typeof s.rng !== 'number' || typeof s.turn !== 'number' || typeof s.year !== 'number') return false;
  if (!isObj(s.herd) || !SPECIES.every((sp) => Number.isInteger((s.herd as Record<string, unknown>)[sp]))) return false;
  if (!isObj(s.people) || !isObj(s.stock) || !Array.isArray(s.pending) || !Array.isArray(s.log)) return false;
  if (!SEASONS.includes(s.season as never) || !['malai', 'own', 'ended'].includes(s.phase as string)) return false;
  if (!['hay', 'food', 'wool', 'felt'].every((k) => Number.isFinite((s.stock as Record<string, unknown>)[k]))) return false;
  const roles = Object.values(s.people).map((p) => (isObj(p) ? p.role : null));
  if (!roles.includes('hero') || !roles.includes('mother')) return false;
  if (typeof s.regionId !== 'string' || !Array.isArray(s.revealed) || !Array.isArray(s.scouted) || !isObj(s.world) || !isObj(s.flags) || !isObj(s.cardCooldown) || !isObj(s.stats)) return false;
  return true;
}

/** Выбрасывает id, которых больше нет в контенте (после правки текстов или карты), чтобы игра не застряла. */
function sanitize(s: GameState): GameState {
  const pending = s.pending.filter((p) => EVENTS.some((c) => c.id === p.cardId));
  const fallback = 'arys';
  const ok = (id: string | null) => id !== null && hasRegion(id) && regionById(id).passable;
  const regionId = ok(s.regionId) ? s.regionId : fallback;
  const masterRegion = ok(s.masterRegion) ? s.masterRegion : regionId;
  const qystauRegion = ok(s.qystauRegion) ? s.qystauRegion : null;
  const revealed = [...new Set([...s.revealed.filter(hasRegion), regionId, ...regionById(regionId).neighbors])];
  const scouted = s.scouted.filter(hasRegion);
  const arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
  const signIds = new Set(SIGNS.map((x) => x.id));
  // мир: недостающие области достраиваются из того же сида, неизвестные признаки отбрасываются
  const fresh = generateWorld(s.seed);
  const regions = { ...fresh.regions };
  const signs = { ...fresh.signs };
  for (const r of REGIONS) {
    const h = isObj(s.world?.regions) ? (s.world.regions as Record<string, unknown>)[r.id] : undefined;
    if (isObj(h) && isObj(h.grass) && typeof h.groundwater === 'number') regions[r.id] = h as unknown as GameState['world']['regions'][string];
    const sg = isObj(s.world?.signs) ? (s.world.signs as Record<string, unknown>)[r.id] : undefined;
    if (Array.isArray(sg)) signs[r.id] = sg.filter((id): id is string => typeof id === 'string' && signIds.has(id));
  }
  const wolves = arr(s.wolves).filter((w) => isObj(w) && typeof w.regionId === 'string' && ok(w.regionId) && typeof w.hunger === 'number');
  const saiga = isObj(s.saiga) && ok((s.saiga as { regionId: string }).regionId) ? s.saiga : null;
  const origin = ORIGINS.some((o) => o.id === s.origin) ? s.origin : 'orphan';
  return {
    ...s,
    pending,
    regionId,
    masterRegion,
    qystauRegion,
    revealed,
    scouted,
    world: { regions, signs },
    wolves,
    saiga,
    origin,
    milestones: arr(s.milestones).filter((m) => typeof m === 'string'),
    knowledge: arr(s.knowledge).filter((k) => signIds.has(k)),
    wells: arr(s.wells).filter((id) => ok(id)),
    zhutRegions: arr(s.zhutRegions).filter((id) => ok(id)),
    dogs: ([0, 1, 2, 3] as const).includes(s.dogs) ? s.dogs : 0,
    berkutchi: s.berkutchi === true,
    lastReport: isObj(s.lastReport) ? s.lastReport : null,
  };
}

/** null — нет сохранения, оно битое или старой версии. */
export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObj(data) || data.v !== SAVE_VERSION || !looksLikeState(data.state)) return null;
    return sanitize(data.state);
  } catch {
    return null;
  }
}

/** Telegram CloudStorage хранит не больше 4096 символов на ключ. */
export function chunk(raw: string, size = 4000): string[] {
  if (raw.length === 0) return [''];
  const parts: string[] = [];
  for (let i = 0; i < raw.length; i += size) parts.push(raw.slice(i, i + size));
  return parts;
}

export function unchunk(parts: string[]): string {
  return parts.join('');
}
