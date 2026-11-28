import type { OriginId } from '../content/origins';
import { ORIGINS } from '../content/origins';
import { lifeRecord, type LifeRecord } from '../engine/life';
import type { GameState } from '../engine/types';
import { createStore, type CloudStorageLike } from './storage';
import { SIGNS } from '../content/signs';
import { getTelegram } from './telegram';

/** Наследие между жизнями: знания, открытые старты, шежіре. Хранится отдельно от партии. */
export interface Legacy {
  version: 1;
  knowledge: string[];
  unlockedOrigins: OriginId[];
  shezhire: LifeRecord[];
}

export const EMPTY_LEGACY: Legacy = { version: 1, knowledge: [], unlockedOrigins: ['orphan'], shezhire: [] };

const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');

function isLifeRecord(x: unknown): x is LifeRecord {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.name === 'string' &&
    ORIGINS.some((o) => o.id === r.origin) &&
    typeof r.age === 'number' &&
    typeof r.bornYear === 'number' &&
    isStrArr(r.milestones) &&
    (r.outcome === 'ruin' || r.outcome === 'old_age' || r.outcome === 'retired') &&
    typeof r.peakValue === 'number'
  );
}

const lifeKey = (r: LifeRecord) => `${r.name}|${r.origin}|${r.bornYear}|${r.age}|${r.outcome}|${r.peakValue}`;

/** Слияние двух копий наследия (например, локальной и облачной): ничего не теряется. */
export function mergeLegacy(a: Legacy, b: Legacy): Legacy {
  const seen = new Set<string>();
  const shezhire = [...a.shezhire, ...b.shezhire].filter((r) => (seen.has(lifeKey(r)) ? false : (seen.add(lifeKey(r)), true)));
  return {
    version: 1,
    knowledge: [...new Set([...a.knowledge, ...b.knowledge])],
    unlockedOrigins: [...new Set<OriginId>([...a.unlockedOrigins, ...b.unlockedOrigins])],
    shezhire,
  };
}

export function parseLegacy(raw: string | null): Legacy {
  if (!raw) return EMPTY_LEGACY;
  try {
    const d = JSON.parse(raw);
    if (!d || d.version !== 1 || !isStrArr(d.knowledge) || !isStrArr(d.unlockedOrigins) || !Array.isArray(d.shezhire)) return EMPTY_LEGACY;
    const origins = d.unlockedOrigins.filter((o: string) => ORIGINS.some((x) => x.id === o)) as OriginId[];
    const knowledge = d.knowledge.filter((k: string) => SIGNS.some((s) => s.id === k));
    const shezhire = (d.shezhire as unknown[]).filter(isLifeRecord);
    return { version: 1, knowledge, unlockedOrigins: [...new Set<OriginId>(['orphan', ...origins])], shezhire };
  } catch {
    return EMPTY_LEGACY;
  }
}

const cloudOrNull = (): CloudStorageLike | null => getTelegram()?.CloudStorage ?? null;

export async function loadLegacy(cloud: CloudStorageLike | null = cloudOrNull()): Promise<Legacy> {
  return parseLegacy(await createStore(cloud, 'legacy').load());
}

export async function saveLegacy(legacy: Legacy, cloud: CloudStorageLike | null = cloudOrNull()): Promise<void> {
  await createStore(cloud, 'legacy').save(JSON.stringify({ ...legacy, savedAt: Date.now() }));
}

export function recordLife(legacy: Legacy, state: GameState): Legacy {
  const unlocked = ORIGINS.filter((o) => o.unlockedBy && state.milestones.includes(o.unlockedBy)).map((o) => o.id);
  return {
    version: 1,
    knowledge: [...new Set([...legacy.knowledge, ...state.knowledge])],
    unlockedOrigins: [...new Set<OriginId>([...legacy.unlockedOrigins, ...unlocked])],
    shezhire: [...legacy.shezhire, lifeRecord(state)],
  };
}
