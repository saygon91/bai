import { PASTURES, type Pasture } from '../content/pastures';
import type { Rng } from './rng';
import type { GameState, Season } from './types';

export const QYSTAU_ID = 'qystau';

export function pastureById(id: string): Pasture | undefined {
  return PASTURES.find((p) => p.id === id);
}

export function pastureOptions(season: Season, rng: Rng): string[] {
  if (season === 'winter') return [QYSTAU_ID];
  const inSeason = PASTURES.filter((p) => p.season === season);
  const near = inSeason.filter((p) => p.distance === 1);
  // одно ближнее урочище есть всегда: без верблюда и лошадей юрту далеко не увезти
  const out: string[] = [rng.pick(near).id];
  const pool = inSeason.map((p) => p.id).filter((id) => id !== out[0]);
  while (out.length < 3 && pool.length > 0) out.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return out.sort((a, b) => inSeason.findIndex((p) => p.id === a) - inSeason.findIndex((p) => p.id === b));
}

export function grassFactor(pasture: Pasture, value: number): number {
  if (value <= 0) return 1;
  return Math.min(1, pasture.grass / value);
}

export function canMigrate(state: GameState, pasture: Pasture): { ok: boolean; reason?: string } {
  if (pasture.distance < 2 || state.yurt === 0) return { ok: true };
  if (state.herd.camel >= 1 || state.herd.horse >= 2) return { ok: true };
  return { ok: false, reason: 'Далеко: чтобы перевезти юрту, нужен верблюд или две лошади' };
}
