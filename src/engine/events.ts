import { EVENTS } from '../content/events';
import type { Terrain } from '../content/map';
import { wolfPressure } from './animals';
import { regionById } from './map';
import { addHerd, herdValue } from './herd';
import { addLog } from './log';
import { heroAge, mother, wife } from './people';
import type { Rng } from './rng';
import { computeTitle } from './titles';
import { GameError, SPECIES, type GameState, type Herd, type Phase, type Season, type Species, type Stock, type Title } from './types';

export interface Condition {
  seasons?: Season[];
  phases?: Phase[];
  titles?: Title[];
  minValue?: number;
  maxValue?: number;
  minHeroAge?: number;
  maxHeroAge?: number;
  married?: boolean;
  motherAlive?: boolean;
  flags?: string[];
  notFlags?: string[];
  /** стая волков в области аула или по соседству */
  nearWolves?: boolean;
  /** аул стоит у реки */
  atRiver?: boolean;
  terrain?: Terrain[];
}

export type Effect =
  | { type: 'herd'; species: Species; delta: number }
  /** −0.2 = минус 20 %; потери округляются вниз до целого */
  | { type: 'herdPct'; species: Species; pct: number }
  | { type: 'stock'; key: keyof Stock; delta: number }
  | { type: 'bedel'; delta: number }
  /** только в малаях */
  | { type: 'favor'; delta: number }
  | { type: 'flag'; key: string }
  | { type: 'chance'; p: number; then: Effect[]; else: Effect[] };

export interface Choice {
  label: string;
  result: string;
  cost?: Partial<Herd>;
  effects: Effect[];
}

export interface EventCard {
  id: string;
  title: string;
  text: string;
  when: Condition;
  weight: number;
  once?: boolean;
  /** ходов, по умолчанию 12 */
  cooldown?: number;
  choices: Choice[];
}

export const DEFAULT_COOLDOWN = 12;
const SECOND_CARD_CHANCE = 0.4;

function matches(state: GameState, c: Condition): boolean {
  if (c.seasons && !c.seasons.includes(state.season)) return false;
  if (c.phases && !c.phases.includes(state.phase)) return false;
  if (c.titles && !c.titles.includes(computeTitle(state))) return false;
  const v = herdValue(state.herd);
  if (c.minValue !== undefined && v < c.minValue) return false;
  if (c.maxValue !== undefined && v > c.maxValue) return false;
  const a = heroAge(state);
  if (c.minHeroAge !== undefined && a < c.minHeroAge) return false;
  if (c.maxHeroAge !== undefined && a > c.maxHeroAge) return false;
  if (c.married !== undefined && (wife(state) !== null) !== c.married) return false;
  if (c.motherAlive !== undefined && mother(state).alive !== c.motherAlive) return false;
  if (c.flags && !c.flags.every((f) => state.flags[f])) return false;
  if (c.notFlags && c.notFlags.some((f) => state.flags[f])) return false;
  if (c.nearWolves !== undefined && (wolfPressure({ ...state, dogs: 0 }, state.regionId) > 0) !== c.nearWolves) return false;
  if (c.atRiver !== undefined && (state.world.regions[state.regionId]?.water === 'river') !== c.atRiver) return false;
  if (c.terrain && !c.terrain.includes(regionById(state.regionId).terrain)) return false;
  return true;
}

export function eligibleCards(state: GameState, cards: EventCard[] = EVENTS): EventCard[] {
  return cards.filter(
    (card) =>
      !(card.once && state.flags[`seen:${card.id}`]) &&
      (state.cardCooldown[card.id] ?? -1) < state.turn &&
      !state.pending.some((p) => p.cardId === card.id) &&
      matches(state, card.when),
  );
}

function take(state: GameState, card: EventCard): GameState {
  return {
    ...state,
    pending: [...state.pending, { cardId: card.id }],
    cardCooldown: { ...state.cardCooldown, [card.id]: state.turn + (card.cooldown ?? DEFAULT_COOLDOWN) - 1 },
    flags: card.once ? { ...state.flags, [`seen:${card.id}`]: true } : state.flags,
  };
}

export function drawEvents(state: GameState, rng: Rng, cards: EventCard[] = EVENTS): GameState {
  let s = state;
  const count = rng.chance(SECOND_CARD_CHANCE) ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const pool = eligibleCards(s, cards);
    if (pool.length === 0) break;
    s = take(s, rng.weighted(pool.map((c) => ({ item: c, weight: c.weight }))));
  }
  return s;
}

export function choiceAffordable(state: GameState, choice: Choice): boolean {
  if (!choice.cost) return true;
  return SPECIES.every((s) => state.herd[s] >= (choice.cost![s] ?? 0));
}

function clampHerd(herd: Herd, species: Species, delta: number): Herd {
  return addHerd(herd, { [species]: Math.max(-herd[species], Math.trunc(delta)) });
}

function applyEffect(state: GameState, e: Effect, rng: Rng): GameState {
  switch (e.type) {
    case 'herd':
      return { ...state, herd: clampHerd(state.herd, e.species, e.delta) };
    case 'herdPct': {
      const n = state.herd[e.species] * e.pct;
      return { ...state, herd: clampHerd(state.herd, e.species, e.pct < 0 ? -Math.floor(-n) : Math.floor(n)) };
    }
    case 'stock':
      return { ...state, stock: { ...state.stock, [e.key]: Math.max(0, state.stock[e.key] + e.delta) } };
    case 'bedel':
      return { ...state, bedel: Math.max(0, Math.min(100, state.bedel + e.delta)) };
    case 'favor':
      return state.malai ? { ...state, malai: { ...state.malai, favor: Math.max(0, state.malai.favor + e.delta) } } : state;
    case 'flag':
      return { ...state, flags: { ...state.flags, [e.key]: true } };
    case 'chance':
      return (rng.chance(e.p) ? e.then : e.else).reduce((s, x) => applyEffect(s, x, rng), state);
  }
}

export function resolveEvent(state: GameState, choiceIndex: number, rng: Rng, cards: EventCard[] = EVENTS): GameState {
  const first = state.pending[0];
  if (!first) throw new GameError('Нет события');
  const card = cards.find((c) => c.id === first.cardId);
  if (!card) throw new GameError('Неизвестное событие');
  const choice = card.choices[choiceIndex];
  if (!choice) throw new GameError('Нет такого варианта');
  if (!choiceAffordable(state, choice)) throw new GameError('Не по карману');
  let s: GameState = { ...state, pending: state.pending.slice(1) };
  if (choice.cost) s = { ...s, herd: addHerd(s.herd, Object.fromEntries(Object.entries(choice.cost).map(([k, v]) => [k, -(v ?? 0)]))) };
  s = choice.effects.reduce((acc, e) => applyEffect(acc, e, rng), s);
  return addLog(s, choice.result);
}
