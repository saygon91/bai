/** Простой разумный бот: для тестов баланса и симуляции. Не используется в игре. */
import { EVENTS } from '../content/events';
import { listActions, workers } from './actions';
import { FOOD_PER_PERSON, HORSE_RATIO } from './balance';
import { canHoldFeast } from './feast';
import { dispatch, newGame } from './game';
import { herdCapacity, herdersAvailable, herdValue } from './herd';
import { pathTo, reachable, setQystauReason } from './migration';
import { grassNow } from './climate';
import { wolfPressure } from './animals';
import { ACTIONS_OWN } from './balance';
import { livingFamily } from './people';
import { SPECIES, type ActionId, type Command, type GameState, type SogymParams, type TradeParams } from './types';
import { hayNeeded } from './weather';

function pickCommand(s: GameState): Command {
  if (s.pending.length) {
    const card = EVENTS.find((c) => c.id === s.pending[0].cardId)!;
    return { type: 'resolveEvent', choiceIndex: Math.max(0, card.choices.findIndex((c) => !c.cost)) };
  }
  if (s.phase === 'own' && s.courtship) {
    const bride = s.courtship.find((b) => b.allowed && b.price <= herdValue(s.herd) * 0.5);
    if (bride) return { type: 'marry', brideId: bride.id };
  }
  if (s.phase === 'own' && s.actionsLeft > 0 && s.season !== 'winter') {
    if (s.season === 'autumn' && setQystauReason(s) === null && !s.qystauRegion) return { type: 'setQystau' };
    const canGo = new Set(reachable(s));
    if (s.season === 'autumn' && s.qystauRegion && s.regionId !== s.qystauRegion) {
      const path = pathTo(s, s.qystauRegion);
      const step = path?.slice(1).reverse().find((id) => canGo.has(id));
      if (step) return { type: 'migrate', regionId: step };
    }
    if (s.actionsLeft === ACTIONS_OWN && s.season !== 'autumn') {
      const score = (id: string) => grassNow(s, id) * (1 - 0.5 * wolfPressure(s, id));
      const best = [...canGo].reduce<string | null>((a, id) => (a === null || score(id) > score(a) ? id : a), null);
      if (best && score(best) > score(s.regionId) * 1.2) return { type: 'migrate', regionId: best };
    }
  }
  if (s.actionsLeft > 0 && s.season !== 'winter') {
    for (const scale of ['grand', 'modest'] as const) if (canHoldFeast(s, scale).ok) return { type: 'holdFeast', scale };
  }
  const avail = new Set(listActions(s).filter((a) => a.available).map((a) => a.id));
  const act = (action: ActionId, params?: TradeParams | SogymParams): Command => ({ type: 'action', action, params });
  if (s.actionsLeft > 0) {
    if (s.phase === 'malai') {
      if (avail.has('leaveMaster')) return act('leaveMaster');
      return s.malai!.favor < 2 ? act('workHard') : act('askWage');
    }
    const value = herdValue(s.herd);
    if (avail.has('makeHay') && s.stock.hay < hayNeeded(s.herd) * 1.15) return act('makeHay');
    const need = FOOD_PER_PERSON * livingFamily(s).length;
    if (avail.has('sogym') && s.stock.food < need && s.herd.sheep > 0)
      return act('sogym', { species: 'sheep', count: Math.min(s.herd.sheep, need - s.stock.food) });
    const horseDeficit = Math.ceil(s.herd.sheep * HORSE_RATIO * 1.1) - s.herd.horse;
    if (avail.has('trade') && s.herd.sheep > 30 && horseDeficit > 0) {
      const give = Math.min(Math.floor(s.herd.sheep * 0.3), Math.ceil((horseDeficit * 6) / 0.9));
      if (give >= 7) return act('trade', { give: 'sheep', count: give, get: 'horse' });
    }
    const horseSurplus = s.herd.horse - Math.ceil(s.herd.sheep * HORSE_RATIO * 1.5) - 2;
    if (avail.has('trade') && horseSurplus >= 2) return act('trade', { give: 'horse', count: horseSurplus, get: 'sheep' });
    if (avail.has('startCourtship') && value >= 100) return act('startCourtship');
    const yurtCost = [0, 10, 40, 150, 400][s.yurt + 1] ?? Infinity;
    if (avail.has('buildYurt') && value >= yurtCost * 3 && (s.yurt < 3 || value >= 2000)) return act('buildYurt');
    if (avail.has('improveQystau') && value >= [0, 80, 300, 900][s.qystau + 1]) return act('improveQystau');
    if (avail.has('hireHerder') && herdCapacity(herdersAvailable(s)) * 1.2 < value) return act('hireHerder');
    if (avail.has('makeFelt') && s.stock.wool >= 5) return act('makeFelt');
    if (avail.has('decorate')) return act('decorate');
    if (avail.has('hostGuests') && value >= 400 && s.bedel < 75) return act('hostGuests');
    if (avail.has('makeHay') && s.season === 'autumn' && workers(s) > 0 && s.stock.hay < hayNeeded(s.herd) * 1.5) return act('makeHay');
  }
  return { type: 'endSeason' };
}

export function botStep(s: GameState): GameState {
  if (s.outcome) return s;
  try {
    return dispatch(s, pickCommand(s));
  } catch {
    return dispatch(s, { type: 'endSeason' });
  }
}

export interface SimResult {
  runs: number;
  winRate: number;
  oldAgeRate: number;
  medianTurnsToWin: number;
  p10TurnsToWin: number;
  p90TurnsToWin: number;
  medianMalaiSeasons: number;
  avgZhut: number;
  ruinRate: number;
  invariantViolations: string[];
}

function invariants(s: GameState): string | null {
  for (const sp of SPECIES) if (!Number.isInteger(s.herd[sp]) || s.herd[sp] < 0) return `herd.${sp}=${s.herd[sp]}`;
  for (const [k, v] of Object.entries(s.stock)) if (!Number.isFinite(v) || v < 0) return `stock.${k}=${v}`;
  if (!(s.bedel >= 0 && s.bedel <= 100)) return `bedel=${s.bedel}`;
  return null;
}

const quantile = (xs: number[], q: number) => {
  if (xs.length === 0) return NaN;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
};

/** Готовое состояние бая перед асом — для проверки финала в интерфейсе. */
export function playUntilFeastReady(seed: number): GameState | null {
  let s = newGame({ seed, heroName: 'Асан', heroRu: 'argyn' });
  for (let i = 0; i < 20000 && !s.outcome; i++) {
    if (!s.pending.length && canHoldFeast(s, 'modest').ok && s.season !== 'winter') return s;
    s = botStep(s);
  }
  return null;
}

export function runSimulation(p: { runs: number; seed: number }): SimResult {
  const wins: number[] = [];
  const malai: number[] = [];
  let oldAge = 0;
  let zhut = 0;
  let ruined = 0;
  const violations: string[] = [];
  for (let r = 0; r < p.runs; r++) {
    let s = newGame({ seed: p.seed * 100003 + r, heroName: 'Бот', heroRu: 'argyn' });
    for (let i = 0; i < 20000 && !s.outcome; i++) {
      s = botStep(s);
      const bad = invariants(s);
      if (bad && violations.length < 10) violations.push(`run ${r} turn ${s.turn}: ${bad}`);
    }
    if (s.milestones.includes('as')) wins.push(s.turn);
    if (s.outcome === 'old_age') oldAge++;
    malai.push(s.stats.malaiSeasons);
    zhut += s.stats.zhutCount;
    if (s.stats.ruins > 0) ruined++;
  }
  return {
    runs: p.runs,
    winRate: wins.length / p.runs,
    oldAgeRate: oldAge / p.runs,
    medianTurnsToWin: quantile(wins, 0.5),
    p10TurnsToWin: quantile(wins, 0.1),
    p90TurnsToWin: quantile(wins, 0.9),
    medianMalaiSeasons: quantile(malai, 0.5),
    avgZhut: zhut / p.runs,
    ruinRate: ruined / p.runs,
    invariantViolations: violations,
  };
}
