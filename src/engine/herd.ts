import {
  BASE_LOSS,
  BIRTH_RATE,
  HEADS_PER_HERDER,
  OVERGRAZE_LOSS,
  SHEEP_VALUE,
  UNDERSTAFF_LOSS,
  WOLF_LOSS,
} from './balance';
import type { Rng } from './rng';
import { GameError, SPECIES, type GameState, type Herd } from './types';

export function emptyHerd(): Herd {
  return { sheep: 0, horse: 0, camel: 0, cow: 0 };
}

export function herdValue(herd: Herd): number {
  return SPECIES.reduce((sum, s) => sum + herd[s] * SHEEP_VALUE[s], 0);
}

export function addHerd(herd: Herd, delta: Partial<Herd>): Herd {
  const next = { ...herd };
  for (const s of SPECIES) {
    const d = delta[s] ?? 0;
    if (!Number.isInteger(d)) throw new GameError(`Нецелое изменение стада: ${s} ${d}`);
    next[s] = herd[s] + d;
    if (next[s] < 0) throw new GameError('Столько скота нет');
  }
  return next;
}

/** Ожидание → целое: дробная часть выпадает с её вероятностью. */
export function stochasticRound(x: number, rng: Rng): number {
  const base = Math.floor(x);
  return base + (rng.chance(x - base) ? 1 : 0);
}

export function herdersAvailable(state: GameState): number {
  if (state.phase === 'malai') return 1;
  let n = 1 + state.hiredHerders;
  for (const p of Object.values(state.people)) {
    if (p.role === 'child' && p.alive && p.sex === 'm' && state.year - p.birthYear >= 10) n++;
  }
  return n;
}

export function herdCapacity(herders: number): number {
  return herders * HEADS_PER_HERDER;
}

export function springBirths(herd: Herd, rng: Rng, grassFactor: number): Partial<Herd> {
  const g = Math.max(0, Math.min(1, grassFactor));
  const out: Partial<Herd> = {};
  for (const s of SPECIES) {
    out[s] = stochasticRound(herd[s] * BIRTH_RATE[s] * (0.4 + 0.6 * g), rng);
  }
  return out;
}

export function seasonLosses(
  herd: Herd,
  rng: Rng,
  p: { wolves: number; understaffed: number; overgrazed: boolean },
): Partial<Herd> {
  const out: Partial<Herd> = {};
  for (const s of SPECIES) {
    const rate = Math.min(
      1,
      BASE_LOSS + WOLF_LOSS[s] * p.wolves + UNDERSTAFF_LOSS * p.understaffed + (p.overgrazed ? OVERGRAZE_LOSS : 0),
    );
    out[s] = -Math.min(herd[s], stochasticRound(herd[s] * rate, rng));
  }
  return out;
}
