import { SPECIES, type GameState } from '../engine/types';

export const SAVE_VERSION = 1;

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
  if (s.version !== 1 || typeof s.rng !== 'number' || typeof s.turn !== 'number' || typeof s.year !== 'number') return false;
  if (!isObj(s.herd) || !SPECIES.every((sp) => Number.isInteger((s.herd as Record<string, unknown>)[sp]))) return false;
  if (!isObj(s.people) || !isObj(s.stock) || !Array.isArray(s.pending) || !Array.isArray(s.log)) return false;
  return true;
}

/** null — нет сохранения, оно битое или старой версии. */
export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObj(data) || data.v !== SAVE_VERSION || !looksLikeState(data.state)) return null;
    return data.state;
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
