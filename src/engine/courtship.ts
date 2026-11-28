import { FEMALE_NAMES } from '../content/names';
import { RUS } from '../content/rus';
import { BRIDE_PRICE_MAX, BRIDE_PRICE_MIN, COURTSHIP_MIN_AGE, NOBLE_PRICE_MULT, SHEEP_VALUE } from './balance';
import { addHerd, herdValue } from './herd';
import { heroAge, wife } from './people';
import type { Rng } from './rng';
import { GameError, type Bride, type GameState, type Herd, type Species, type Trait } from './types';

const BRIDE_TRAITS: Trait[] = ['hardworking', 'craftswoman', 'healer', 'noble'];
/** От дешёвой головы к дорогой. */
const CHEAP_FIRST: Species[] = ['sheep', 'cow', 'horse', 'camel'];
/**
 * 'small' — обычные платежи (гости, юрта, пастух, голод): сначала овцы, верблюдов и лошадей берегут.
 * 'large' — қалың мал и ас: их по обычаю платят крупным скотом, отару с приплодом берегут.
 */
export type PayOrder = 'small' | 'large';

export function canStartCourtship(state: GameState): { ok: boolean; reason?: string } {
  if (state.phase !== 'own') return { ok: false, reason: 'Малаю не до сватовства — сначала своё хозяйство' };
  if (wife(state)) return { ok: false, reason: 'Жена уже есть' };
  if (heroAge(state) < COURTSHIP_MIN_AGE) return { ok: false, reason: `Сватают с ${COURTSHIP_MIN_AGE} лет` };
  if (state.yurt < 1) return { ok: false, reason: 'Невесту в лашық не приводят — нужна юрта' };
  return { ok: true };
}

export function courtshipCandidates(state: GameState, rng: Rng): Bride[] {
  const others = RUS.filter((r) => r.id !== state.heroRu).map((r) => r.id);
  const rus: string[] = [];
  if (rng.chance(0.5)) rus.push(state.heroRu);
  while (rus.length < 3) rus.push(others.splice(Math.floor(rng.next() * others.length), 1)[0]);
  return rus.map((ru, i) => {
    const traits: Trait[] = [rng.pick(BRIDE_TRAITS)];
    let price = rng.int(BRIDE_PRICE_MIN, BRIDE_PRICE_MAX);
    if (traits.includes('noble')) price = Math.round(price * NOBLE_PRICE_MULT);
    return { id: `b${state.turn}-${i}`, name: rng.pick(FEMALE_NAMES), ru, traits, price, allowed: ru !== state.heroRu };
  });
}

/** Списывает стоимость `price` (в овцах) целыми головами. Переплата меньше одной головы. */
export function payInHeads(herd: Herd, price: number, order: PayOrder = 'small'): Herd {
  if (herdValue(herd) < price) throw new GameError('Не хватает скота');
  let rest = price;
  const delta: Partial<Herd> = {};
  for (const s of order === 'small' ? CHEAP_FIRST : [...CHEAP_FIRST].reverse()) {
    const n = Math.min(herd[s], Math.floor(rest / SHEEP_VALUE[s]));
    delta[s] = -n;
    rest -= n * SHEEP_VALUE[s];
  }
  if (rest > 0) {
    // переплата — самой дешёвой из оставшихся голов
    const s = CHEAP_FIRST.find((sp) => herd[sp] + (delta[sp] ?? 0) > 0)!;
    delta[s] = (delta[s] ?? 0) - 1;
  }
  return addHerd(herd, delta);
}

export function marry(state: GameState, brideId: string): GameState {
  const bride = state.courtship?.find((b) => b.id === brideId);
  if (!bride) throw new GameError('Такой невесты нет');
  if (!bride.allowed) throw new GameError('жеті ата: из своего рода жену не берут');
  if (herdValue(state.herd) < bride.price) throw new GameError(`Қалың мал — ${bride.price} овец, столько скота нет`);
  const id = `p${state.nextId}`;
  return {
    ...state,
    herd: payInHeads(state.herd, bride.price, 'large'),
    nextId: state.nextId + 1,
    people: {
      ...state.people,
      [id]: {
        id,
        name: bride.name,
        sex: 'f',
        birthYear: state.year - 17,
        alive: true,
        deathTurn: null,
        ru: bride.ru,
        traits: bride.traits,
        role: 'wife',
      },
    },
    courtship: null,
  };
}
