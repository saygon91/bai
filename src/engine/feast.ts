import { MSG2 } from '../content/messages';
import {
  FEAST_BASE_CHANCE,
  FEAST_FAIL_BEDEL,
  FEAST_FOOD_BONUS_AT,
  FEAST_SCALE_BONUS,
  FEAST_WAIT_TURNS,
  FEAST_WIN_BEDEL,
} from './balance';
import { payInHeads } from './courtship';
import { herdValue } from './herd';
import { addLog } from './log';
import { mother } from './people';
import type { Rng } from './rng';
import { computeTitle } from './titles';
import { GameError, type FeastScale, type GameState } from './types';

export const FEAST_COST: Record<FeastScale, number> = { modest: 300, grand: 600, great: 1000 };

export function canHoldFeast(state: GameState, scale?: FeastScale): { ok: boolean; reason?: string } {
  if (state.phase !== 'own') return { ok: false, reason: 'Ас даёт хозяин, а не малай' };
  if (['modest', 'grand', 'great'].some((k) => state.flags[`feast:${k}`])) return { ok: false, reason: 'Ас по матери уже дан — о нём помнит вся степь' };
  const m = mother(state);
  if (m.alive || m.deathTurn === null) return { ok: false, reason: 'Ас — поминальное угощение. Мать, слава Богу, жива' };
  if (state.turn - m.deathTurn < FEAST_WAIT_TURNS) return { ok: false, reason: 'Ас дают через год после смерти' };
  if (computeTitle(state) !== 'bai') return { ok: false, reason: 'Большой ас под силу только баю' };
  if (state.yurt < 4) return { ok: false, reason: 'Для аса нужна ақ үй — гостей принимать негде' };
  if (state.feast.lastAttemptTurn !== null && state.turn - state.feast.lastAttemptTurn < FEAST_WAIT_TURNS)
    return { ok: false, reason: 'После неудачного аса ждут год' };
  if (scale && herdValue(state.herd) < FEAST_COST[scale]) return { ok: false, reason: `Нужно ${FEAST_COST[scale]} овец` };
  return { ok: true };
}

export function feastChance(state: GameState, scale: FeastScale): number {
  const food = state.stock.food >= FEAST_FOOD_BONUS_AT ? 0.1 : 0;
  return Math.max(0.05, Math.min(0.95, FEAST_BASE_CHANCE + (state.bedel - 60) / 50 + FEAST_SCALE_BONUS[scale] + food));
}

export function holdFeast(state: GameState, scale: FeastScale, rng: Rng): GameState {
  const c = canHoldFeast(state, scale);
  if (!c.ok) throw new GameError(c.reason!);
  const chance = feastChance(state, scale);
  const paid: GameState = { ...state, herd: payInHeads(state.herd, FEAST_COST[scale], 'large') };
  if (rng.chance(chance)) {
    return addLog(
      {
        ...paid,
        bedel: Math.min(100, paid.bedel + FEAST_WIN_BEDEL[scale]),
        flags: { ...paid.flags, [`feast:${scale}`]: true },
      },
      MSG2.feastWon,
    );
  }
  return addLog(
    { ...paid, bedel: Math.max(0, paid.bedel - FEAST_FAIL_BEDEL), feast: { lastAttemptTurn: state.turn } },
    MSG2.feastFailed,
  );
}
