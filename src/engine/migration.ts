import { MIGRATION_MSG } from '../content/messages';
import { grassNow } from './climate';
import { addLog } from './log';
import { distancesFrom, regionById, within } from './map';
import type { Rng } from './rng';
import { revealAround } from './scouting';
import { GameError, type GameState } from './types';
import { hayNeeded } from './weather';

/** Сколько переходов за одну кочёвку: лашық несут на себе, юрту везут верблюды и лошади. */
export function maxSteps(state: GameState): number {
  if (state.yurt === 0) return 2;
  let n = 1;
  if (state.herd.camel >= 1 || state.herd.horse >= 2) n++;
  if (state.herd.camel >= state.yurt) n++;
  return n;
}

export function reachable(state: GameState): string[] {
  return [...distancesFrom(state.regionId, maxSteps(state)).keys()].filter(
    (id) => id !== state.regionId && state.revealed.includes(id),
  );
}

export function pathTo(state: GameState, target: string): string[] | null {
  const prev = new Map<string, string | null>([[state.regionId, null]]);
  const queue = [state.regionId];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === target) break;
    for (const n of regionById(cur).neighbors) {
      if (prev.has(n) || !regionById(n).passable || !state.revealed.includes(n)) continue;
      prev.set(n, cur);
      queue.push(n);
    }
  }
  if (!prev.has(target)) return null;
  const path: string[] = [];
  for (let at: string | null = target; at; at = prev.get(at) ?? null) path.unshift(at);
  return path;
}

export function migrateReason(state: GameState, target: string): string | null {
  if (state.phase !== 'own') return 'Стоянку выбирает бай Есім';
  if (state.actionsLeft <= 0) return 'Дела этого сезона закончены';
  if (target === state.regionId) return 'Вы и так здесь';
  if (!state.revealed.includes(target)) return 'Туда ещё никто не ездил — сначала разведать';
  if (!regionById(target).passable) return 'Через горы с юртой не пройти';
  if (!reachable(state).includes(target)) return `За одну кочёвку — не дальше ${maxSteps(state)} переходов`;
  return null;
}

export function migrate(state: GameState, target: string): GameState {
  const reason = migrateReason(state, target);
  if (reason) throw new GameError(reason);
  const s = revealAround({ ...state, regionId: target, scouted: [...new Set([...state.scouted, target])] }, target);
  return addLog(s, MIGRATION_MSG.moved(regionById(target).name));
}

export function setQystauReason(state: GameState): string | null {
  if (state.phase !== 'own') return 'Своё зимовье — когда будет своё хозяйство';
  if (state.season !== 'summer' && state.season !== 'autumn') return 'Зимовье ставят летом или осенью';
  if (state.actionsLeft <= 0) return 'Дела этого сезона закончены';
  if (state.qystauRegion === state.regionId) return 'Здесь и так ваш қыстау';
  return null;
}

export function setQystau(state: GameState): GameState {
  const reason = setQystauReason(state);
  if (reason) throw new GameError(reason);
  const moved = state.qystauRegion !== null;
  const s: GameState = { ...state, qystauRegion: state.regionId, qystau: moved ? 0 : state.qystau, actionsLeft: state.actionsLeft - 1 };
  return addLog(s, moved ? MIGRATION_MSG.qystauMoved(regionById(state.regionId).name) : MIGRATION_MSG.qystauSet(regionById(state.regionId).name));
}

/** Чем зимовать: сено лежит на қыстау, қора тоже там. Малай зимует при байском. */
export function winterSetup(state: GameState): { hay: number; qystau: 0 | 1 | 2 | 3 } {
  if (state.phase === 'malai') return { hay: hayNeeded(state.herd), qystau: 2 };
  if (state.qystauRegion === null) return { hay: state.stock.hay, qystau: 0 };
  if (state.regionId === state.qystauRegion) return { hay: state.stock.hay, qystau: state.qystau };
  return { hay: 0, qystau: 0 };
}

/** Аул бая Есіма кочует за травой; малай — вместе с ним. */
export function masterMove(state: GameState, rng: Rng): GameState {
  const options = [state.masterRegion, ...within(state.masterRegion, 2)];
  const best = options
    .map((id) => ({ id, score: grassNow(state, id) * (0.8 + 0.4 * rng.next()) }))
    .reduce((a, b) => (b.score > a.score ? b : a)).id;
  if (state.phase !== 'malai') return { ...state, masterRegion: best };
  return revealAround({ ...state, masterRegion: best, regionId: best, scouted: [...new Set([...state.scouted, best])] }, best);
}
