import { LIFE_MSG, MSG } from '../content/messages';
import {
  DECOR_BEDEL,
  DECOR_BEDEL_CRAFT,
  DECOR_FELT,
  DECOR_WOOL,
  FELT_PER_ACTION,
  GUEST_COST,
  HAY_PER_WORKER,
  HERDER_WAGE,
  MALAI_LEAVE_HERD,
  MALAI_MAX_SEASONS,
  QYSTAU_COST,
  RUIN_PER_PERSON,
  SHEEP_VALUE,
  TRADE_LOSS,
} from './balance';
import { canStartCourtship, courtshipCandidates, payInHeads } from './courtship';
import { berkutchiReason, buyDogs, dogsReason, hireBerkutchi, hunt, huntReason } from './animals';
import { askElder, digReason, digWell, elderReason, scout, scoutReason } from './scouting';
import { addHerd, herdValue } from './herd';
import { addLog } from './log';
import { age, livingFamily, wife } from './people';
import type { Rng } from './rng';
import {
  GameError,
  type ActionId,
  type GameState,
  type Phase,
  type Season,
  type SogymParams,
  type TradeParams,
  type YurtLevel,
  type ScoutParams,
  type ElderParams,
} from './types';
import { nextYurtCost, YURT_LEVELS } from './yurt';

export interface ActionView {
  id: ActionId;
  available: boolean;
  reason?: string;
  seasons: Season[];
}

const ALL: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WARM: Season[] = ['spring', 'summer', 'autumn'];
const SEASON_RU: Record<Season, string> = { spring: 'весной', summer: 'летом', autumn: 'осенью', winter: 'зимой' };

interface ActionDef {
  id: ActionId;
  phase: Exclude<Phase, 'ended'> | 'both';
  seasons: Season[];
  /** null — можно; строка — почему нельзя. Без params проверяется только принципиальная возможность. */
  check(state: GameState, params?: unknown): string | null;
  apply(state: GameState, params: unknown, rng: Rng): GameState;
}

/** Рабочие руки: герой, жена, мать, дети от 10 лет, наёмные. */
export function workers(state: GameState): number {
  return (
    livingFamily(state).filter((p) => p.role !== 'child' || age(state, p) >= 10).length + state.hiredHerders
  );
}

function hasWoman(state: GameState): boolean {
  return livingFamily(state).some((p) => p.sex === 'f' && (p.role !== 'child' || age(state, p) >= 12));
}

function craftswoman(state: GameState): boolean {
  return wife(state)?.traits.includes('craftswoman') ?? false;
}

function tradeResult(p: TradeParams): number {
  return Math.floor((p.count * SHEEP_VALUE[p.give] * (1 - TRADE_LOSS)) / SHEEP_VALUE[p.get]);
}

function guestsCost(state: GameState): number {
  return YURT_LEVELS[state.yurt].guests * GUEST_COST;
}

const DEFS: ActionDef[] = [
  {
    id: 'trade',
    phase: 'own',
    seasons: ALL,
    check(state, params) {
      if (herdValue(state.herd) === 0) return 'Нечего менять';
      if (!params) return null;
      const p = params as TradeParams;
      if (!Number.isInteger(p.count) || p.count <= 0) return 'Сколько голов?';
      if (p.give === p.get) return 'Меняют разный скот';
      if (state.herd[p.give] < p.count) return 'Столько скота нет';
      if (tradeResult(p) <= 0) return 'За это и одной головы не дадут';
      return null;
    },
    apply(state, params) {
      const p = params as TradeParams;
      return { ...state, herd: addHerd(state.herd, { [p.give]: -p.count, [p.get]: tradeResult(p) }) };
    },
  },
  {
    id: 'makeHay',
    phase: 'own',
    seasons: ['summer', 'autumn'],
    check: () => null,
    apply(state) {
      return { ...state, stock: { ...state.stock, hay: state.stock.hay + HAY_PER_WORKER * workers(state) } };
    },
  },
  {
    id: 'makeFelt',
    phase: 'own',
    seasons: ['summer', 'autumn', 'winter'],
    check: (state) => (state.stock.wool < 1 ? 'Нет шерсти' : null),
    apply(state) {
      let n = FELT_PER_ACTION * (craftswoman(state) ? 2 : 1);
      if (!hasWoman(state)) n = Math.floor(n / 2);
      n = Math.min(state.stock.wool, Math.max(1, n));
      return { ...state, stock: { ...state.stock, wool: state.stock.wool - n, felt: state.stock.felt + n } };
    },
  },
  {
    id: 'sogym',
    phase: 'own',
    seasons: ['autumn'],
    check(state, params) {
      if (state.herd.sheep + state.herd.horse + state.herd.cow === 0) return 'Нечего забить на соғым';
      if (!params) return null;
      const p = params as SogymParams;
      if (!Number.isInteger(p.count) || p.count <= 0) return 'Сколько голов?';
      if (state.herd[p.species] < p.count) return 'Столько скота нет';
      return null;
    },
    apply(state, params) {
      const p = params as SogymParams;
      return {
        ...state,
        herd: addHerd(state.herd, { [p.species]: -p.count }),
        stock: { ...state.stock, food: state.stock.food + p.count * SHEEP_VALUE[p.species] },
      };
    },
  },
  {
    id: 'buildYurt',
    phase: 'own',
    seasons: WARM,
    check(state) {
      const cost = nextYurtCost(state.yurt);
      if (!cost) return 'Лучше ақ үй жилья не бывает';
      if (state.stock.felt < cost.felt) return `Нужно ${cost.felt} войлока`;
      if (herdValue(state.herd) < cost.sheep) return `Нужно ${cost.sheep} овец на дерево и мастеров`;
      return null;
    },
    apply(state) {
      const cost = nextYurtCost(state.yurt)!;
      const yurt = (state.yurt + 1) as YurtLevel;
      return addLog(
        {
          ...state,
          yurt,
          herd: cost.sheep > 0 ? payInHeads(state.herd, cost.sheep) : state.herd,
          stock: { ...state.stock, felt: state.stock.felt - cost.felt },
        },
        MSG.yurtBuilt(YURT_LEVELS[yurt].name),
      );
    },
  },
  {
    id: 'improveQystau',
    phase: 'own',
    seasons: WARM,
    check(state) {
      if (state.qystau >= 3) return 'Зимовье и так лучшее';
      const cost = QYSTAU_COST[state.qystau + 1];
      if (herdValue(state.herd) < cost) return `Нужно ${cost} овец`;
      return null;
    },
    apply(state) {
      const level = (state.qystau + 1) as 1 | 2 | 3;
      return addLog({ ...state, qystau: level, herd: payInHeads(state.herd, QYSTAU_COST[level]) }, MSG.qystau);
    },
  },
  {
    id: 'hireHerder',
    phase: 'own',
    seasons: ALL,
    check: (state) => (herdValue(state.herd) < HERDER_WAGE * (state.hiredHerders + 1) ? 'Нечем платить пастуху' : null),
    apply: (state) => addLog({ ...state, hiredHerders: state.hiredHerders + 1 }, MSG.hired),
  },
  {
    id: 'startCourtship',
    phase: 'own',
    seasons: ALL,
    check(state) {
      if (state.courtship) return 'Сваты уже вернулись — выбирайте невесту';
      const c = canStartCourtship(state);
      return c.ok ? null : c.reason!;
    },
    apply: (state, _p, rng) => addLog({ ...state, courtship: courtshipCandidates(state, rng) }, MSG.courtship),
  },
  {
    id: 'hostGuests',
    phase: 'own',
    seasons: ALL,
    check: (state) => (herdValue(state.herd) < guestsCost(state) ? `Нужно ${guestsCost(state)} овец на угощение` : null),
    apply(state) {
      return addLog(
        {
          ...state,
          herd: payInHeads(state.herd, guestsCost(state)),
          bedel: Math.min(100, state.bedel + 2 + state.yurt * 2),
        },
        MSG.guests,
      );
    },
  },
  {
    id: 'decorate',
    phase: 'own',
    seasons: ALL,
    check(state) {
      if (!wife(state)) return 'Убранство делает хозяйка — нужна жена';
      if (state.decor >= state.yurt + 1) return 'В юрте больше нет места — нужна юрта побольше';
      if (state.stock.felt < DECOR_FELT || state.stock.wool < DECOR_WOOL) return `Нужно ${DECOR_FELT} войлока и ${DECOR_WOOL} шерсти`;
      return null;
    },
    apply(state) {
      return addLog(
        {
          ...state,
          decor: state.decor + 1,
          stock: { ...state.stock, felt: state.stock.felt - DECOR_FELT, wool: state.stock.wool - DECOR_WOOL },
          bedel: Math.min(100, state.bedel + (craftswoman(state) ? DECOR_BEDEL_CRAFT : DECOR_BEDEL)),
        },
        MSG.decor,
      );
    },
  },
  // — разведка и колодцы —
  {
    id: 'scout',
    phase: 'both',
    seasons: ALL,
    check: (state, params) => (params ? scoutReason(state, (params as ScoutParams).regionId) : null),
    apply: (state, params) => scout(state, (params as ScoutParams).regionId),
  },
  {
    id: 'askElder',
    phase: 'own',
    seasons: ALL,
    check: (state, params) => (params ? elderReason(state, (params as ElderParams).signId) : null),
    apply: (state, params, rng) => askElder(state, (params as ElderParams).signId, rng),
  },
  {
    id: 'digWell',
    phase: 'own',
    seasons: WARM,
    check: (state) => digReason(state),
    apply: (state, _p, rng) => digWell(state, rng),
  },
  // — звери —
  { id: 'buyDogs', phase: 'own', seasons: ALL, check: dogsReason, apply: (state) => buyDogs(state) },
  { id: 'hireBerkutchi', phase: 'own', seasons: ALL, check: berkutchiReason, apply: (state) => hireBerkutchi(state) },
  { id: 'hunt', phase: 'own', seasons: ['autumn', 'winter'], check: (state) => huntReason(state), apply: (state, _p, rng) => hunt(state, rng) },
  // — малаи —
  {
    id: 'workHard',
    phase: 'malai',
    seasons: ALL,
    check: () => null,
    apply: (state) => ({ ...state, malai: { ...state.malai!, favor: state.malai!.favor + 1 } }),
  },
  {
    id: 'askWage',
    phase: 'malai',
    seasons: ALL,
    check: () => null,
    apply(state, _p, rng) {
      const m = state.malai!;
      if (rng.chance(Math.min(0.9, 0.3 + 0.1 * m.favor))) {
        const n = rng.int(1, 3);
        return addLog({ ...state, herd: addHerd(state.herd, { sheep: n }) }, MSG.wageYes(n));
      }
      return addLog({ ...state, malai: { ...m, favor: Math.max(0, m.favor - 1) } }, MSG.wageNo);
    },
  },
  {
    id: 'sideJob',
    phase: 'malai',
    seasons: ALL,
    check: () => null,
    apply(state, _p, rng) {
      const n = rng.int(0, 2);
      return addLog({ ...state, herd: addHerd(state.herd, { sheep: n }) }, MSG.sideJob(n));
    },
  },
  {
    id: 'leaveMaster',
    phase: 'malai',
    seasons: ALL,
    check(state) {
      if (herdValue(state.herd) >= MALAI_LEAVE_HERD || state.malai!.seasonsServed >= MALAI_MAX_SEASONS) return null;
      return `Своё хозяйство — от ${MALAI_LEAVE_HERD} овец (или после ${MALAI_MAX_SEASONS} сезонов службы)`;
    },
    apply: (state) => addLog({ ...state, phase: 'own', malai: null }, MSG.leftMaster),
  },
];

function reasonFor(state: GameState, def: ActionDef, params?: unknown): string | null {
  if (state.actionsLeft <= 0) return 'Дела этого сезона закончены';
  if (!def.seasons.includes(state.season)) return `Только ${def.seasons.map((s) => SEASON_RU[s]).join(', ')}`;
  return def.check(state, params);
}

export function listActions(state: GameState): ActionView[] {
  return DEFS.filter((d) => d.phase === state.phase || (d.phase === 'both' && state.phase !== 'ended')).map((d) => {
    const reason = reasonFor(state, d);
    return { id: d.id, available: reason === null, ...(reason ? { reason } : {}), seasons: d.seasons };
  });
}

export function applyAction(state: GameState, id: ActionId, params: unknown, rng: Rng): GameState {
  const def = DEFS.find((d) => d.id === id && (d.phase === state.phase || (d.phase === 'both' && state.phase !== 'ended')));
  if (!def) throw new GameError('Сейчас это не сделать');
  const reason = reasonFor(state, def, params);
  if (reason) throw new GameError(reason);
  if ((id === 'trade' || id === 'sogym' || id === 'scout' || id === 'askElder') && !params) throw new GameError('Не указано, что именно');
  const next = def.apply(state, params, rng);
  return { ...next, actionsLeft: next.actionsLeft - 1 };
}

export function checkRuin(state: GameState): GameState {
  if (state.phase !== 'own') return state;
  if (herdValue(state.herd) >= RUIN_PER_PERSON * livingFamily(state).length) return state;
  if (state.stats.ruins >= 1) {
    return addLog({ ...state, phase: 'ended', outcome: 'ruin', pending: [], stats: { ...state.stats, ruins: state.stats.ruins + 1 } }, LIFE_MSG.ruinEnd);
  }
  return addLog(
    {
      ...state,
      phase: 'malai',
      malai: { seasonsServed: 0, favor: 0 },
      hiredHerders: 0,
      stats: { ...state.stats, ruins: state.stats.ruins + 1 },
    },
    MSG.ruin,
  );
}
