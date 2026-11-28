import type { OriginId } from '../content/origins';
import { LIFE_MSG } from '../content/messages';
import { addLog } from './log';
import { hero, heroAge } from './people';
import { GameError, type GameState } from './types';

export const RETIRE_AGE = 40;

export function canRetire(state: GameState): boolean {
  return state.phase === 'own' && heroAge(state) >= RETIRE_AGE && state.outcome === null;
}

export function retire(state: GameState): GameState {
  if (!canRetire(state)) throw new GameError(`Передать шаңырақ можно с ${RETIRE_AGE} лет, когда своё хозяйство`);
  return addLog({ ...state, phase: 'ended', outcome: 'retired', pending: [] }, LIFE_MSG.retired);
}

export interface LifeRecord {
  name: string;
  origin: OriginId;
  bornYear: number;
  age: number;
  milestones: string[];
  outcome: 'ruin' | 'old_age' | 'retired';
  peakValue: number;
}

export function lifeRecord(state: GameState): LifeRecord {
  const me = hero(state);
  return {
    name: me.name,
    origin: state.origin,
    bornYear: me.birthYear,
    age: heroAge(state),
    milestones: [...state.milestones],
    outcome: state.outcome ?? 'retired',
    peakValue: state.stats.peakValue,
  };
}
