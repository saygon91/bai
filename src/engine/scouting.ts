import { SIGNS } from '../content/signs';
import { DIG_COST, ELDER_BEDEL, ELDER_CHANCE, SCOUT_RANGE } from './balance';
import { payInHeads } from './courtship';
import { herdValue } from './herd';
import { addLog } from './log';
import { hasRegion, regionById, stepsBetween, within } from './map';
import type { Rng } from './rng';
import { GameError, type GameState, type HiddenRegion } from './types';
import { SCOUT_MSG } from '../content/messages';
import { originById } from '../content/origins';

const uniq = (xs: string[]) => [...new Set(xs)];

export function revealAround(state: GameState, regionId: string, radius = 1): GameState {
  const ids = [regionId, ...regionById(regionId).neighbors, ...within(regionId, radius)];
  return { ...state, revealed: uniq([...state.revealed, ...ids]) };
}

export function visibleInfo(
  state: GameState,
  regionId: string,
): { revealed: boolean; scouted: boolean; signs: string[]; hidden?: HiddenRegion } {
  const revealed = state.revealed.includes(regionId);
  const scouted = state.scouted.includes(regionId);
  return {
    revealed,
    scouted,
    signs: revealed ? state.world.signs[regionId] ?? [] : [],
    ...(scouted ? { hidden: state.world.regions[regionId] } : {}),
  };
}

export function scoutReason(state: GameState, regionId: string): string | null {
  if (!hasRegion(regionId)) return 'Такой области нет';
  if (!regionById(regionId).passable) return 'В горы джигит не пройдёт';
  if (state.scouted.includes(regionId)) return 'Здесь уже всё известно';
  if (stepsBetween(state.regionId, regionId) > SCOUT_RANGE) return `Джигит доедет не дальше ${SCOUT_RANGE} переходов`;
  return null;
}

export function scout(state: GameState, regionId: string): GameState {
  const reason = scoutReason(state, regionId);
  if (reason) throw new GameError(reason);
  const s = revealAround({ ...state, scouted: uniq([...state.scouted, regionId]) }, regionId);
  return addLog(s, SCOUT_MSG.scouted(regionById(regionId).name));
}

export function elderReason(state: GameState, signId: string): string | null {
  if (!SIGNS.some((s) => s.id === signId)) return 'Такого признака нет';
  if (state.knowledge.includes(signId)) return 'Это вы уже знаете';
  if (state.bedel < ELDER_BEDEL) return 'Аксакал не станет говорить с тем, кого не уважают';
  return null;
}

export function askElder(state: GameState, signId: string, rng: Rng): GameState {
  const reason = elderReason(state, signId);
  if (reason) throw new GameError(reason);
  const s = { ...state, bedel: state.bedel - ELDER_BEDEL };
  const sign = SIGNS.find((x) => x.id === signId)!;
  if (rng.chance(ELDER_CHANCE)) return addLog({ ...s, knowledge: [...s.knowledge, signId] }, SCOUT_MSG.elderYes(sign.text, sign.meaning));
  return addLog(s, SCOUT_MSG.elderNo(sign.text));
}

export function digReason(state: GameState): string | null {
  if (state.phase !== 'own') return 'Колодец копают для своего хозяйства';
  const h = state.world.regions[state.regionId];
  if (state.wells.includes(state.regionId) || h.water !== 'none') return 'Вода здесь уже есть';
  if (herdValue(state.herd) < DIG_COST) return `Работа копателей стоит ${DIG_COST} овец`;
  return null;
}

export function digWell(state: GameState, rng: Rng): GameState {
  const reason = digReason(state);
  if (reason) throw new GameError(reason);
  const id = state.regionId;
  const paid: GameState = { ...state, herd: payInHeads(state.herd, DIG_COST) };
  const chance = Math.min(0.95, state.world.regions[id].groundwater + (originById(state.origin).start.wellBonus ?? 0));
  if (!rng.chance(chance)) return addLog(paid, SCOUT_MSG.wellDry);
  return addLog(
    {
      ...paid,
      wells: [...paid.wells, id],
      world: { ...paid.world, regions: { ...paid.world.regions, [id]: { ...paid.world.regions[id], water: 'well' } } },
    },
    SCOUT_MSG.wellYes,
  );
}
