import { FEMALE_NAMES, MALE_NAMES } from '../content/names';
import { BIRTH_CHANCE, MOTHER_DEATH_BY, MOTHER_DEATH_FROM, WIFE_MAX_AGE } from './balance';
import type { Rng } from './rng';
import type { GameState, Person } from './types';
import { YURT_LEVELS } from './yurt';

export function age(state: GameState, p: Person): number {
  return state.year - p.birthYear;
}

function byRole(state: GameState, role: Person['role']): Person | undefined {
  return Object.values(state.people).find((p) => p.role === role);
}

export function hero(state: GameState): Person {
  return byRole(state, 'hero')!;
}

export function heroAge(state: GameState): number {
  return age(state, hero(state));
}

export function mother(state: GameState): Person {
  return byRole(state, 'mother')!;
}

export function wife(state: GameState): Person | null {
  const w = byRole(state, 'wife');
  return w && w.alive ? w : null;
}

export function children(state: GameState): Person[] {
  return Object.values(state.people).filter((p) => p.role === 'child');
}

export function livingFamily(state: GameState): Person[] {
  return Object.values(state.people).filter((p) => p.alive);
}

export function motherDiesThisYear(state: GameState, rng: Rng): boolean {
  if (!mother(state).alive) return false;
  if (state.year < MOTHER_DEATH_FROM) return false;
  if (state.year >= MOTHER_DEATH_BY) return true;
  return rng.chance((state.year - MOTHER_DEATH_FROM + 1) / (MOTHER_DEATH_BY - MOTHER_DEATH_FROM + 2));
}

export function rollBirth(state: GameState, rng: Rng): Person | null {
  const w = wife(state);
  if (!w || age(state, w) >= WIFE_MAX_AGE) return null;
  if (livingFamily(state).length >= YURT_LEVELS[state.yurt].maxFamily) return null;
  if (!rng.chance(BIRTH_CHANCE)) return null;
  const sex = rng.chance(0.5) ? 'm' : 'f';
  return {
    id: `p${state.nextId}`,
    name: rng.pick(sex === 'm' ? MALE_NAMES : FEMALE_NAMES),
    sex,
    birthYear: state.year,
    alive: true,
    deathTurn: null,
    ru: state.heroRu,
    traits: [],
    role: 'child',
  };
}
