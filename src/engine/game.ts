import { MSG, MSG2, HIGHLIGHTS } from '../content/messages';
import { originById, type OriginId } from '../content/origins';
import { retire } from './life';
import { checkMilestones } from './milestones';
import { RUS } from '../content/rus';
import { applyAction, listActions } from './actions';
import { marry } from './courtship';
import { drawEvents, resolveEvent } from './events';
import { holdFeast } from './feast';
import { herdValue } from './herd';
import { addLog } from './log';
import { migrate, setQystau } from './migration';
import { children, hero, wife } from './people';
import { createRng, seedFrom } from './rng';
import { beginSeason, endSeason } from './season';
import { computeTitle } from './titles';
import { GameError, type Command, type FeastScale, type GameState, type Herd, type Outcome, type Title } from './types';
import { rollYearWeather } from './weather';
import { generateWorld } from './world';
import { revealAround } from './scouting';
import { spawnAnimals } from './animals';
import { REGIONS } from './map';
import { FEMALE_NAMES } from '../content/names';
import { HERO_START_AGE } from './balance';

export const availableActions = listActions;

/** Где бай Есім стоит в начале партии. */
const START_REGIONS = REGIONS.filter((r) => r.passable && !r.city && r.terrain !== 'mountain' && r.terrain !== 'saltflat').map((r) => r.id);

export function newGame(p: { seed: number; heroName: string; heroRu: string; origin?: OriginId; knowledge?: string[] }): GameState {
  const origin = originById(p.origin ?? 'orphan');
  const seed = seedFrom(p.seed);
  const rng = createRng(seed);
  const motherRu = rng.pick(RUS.filter((r) => r.id !== p.heroRu)).id;
  let s: GameState = {
    version: 2,
    seed,
    rng: 0,
    turn: 0,
    year: 0,
    season: 'spring',
    phase: origin.start.phase,
    heroRu: p.heroRu,
    people: {
      p1: { id: 'p1', name: p.heroName, sex: 'm', birthYear: -HERO_START_AGE, alive: true, deathTurn: null, ru: p.heroRu, traits: [], role: 'hero' },
      p2: { id: 'p2', name: rng.pick(FEMALE_NAMES), sex: 'f', birthYear: -55, alive: true, deathTurn: null, ru: motherRu, traits: [], role: 'mother' },
    },
    nextId: 3,
    herd: { ...origin.start.herd },
    stock: { hay: 0, food: 0, wool: 0, felt: 0 },
    bedel: origin.start.bedel,
    yurt: 0,
    qystau: 0,
    decor: 0,
    hiredHerders: 0,
    actionsLeft: 0,
    // в первый год жұта не бывает: игрок ещё ничего не успел
    weather: rollYearWeather(rng, 'zhut'),
    malai: origin.start.phase === 'malai' ? { seasonsServed: 0, favor: 0 } : null,
    courtship: null,
    pending: [],
    cardCooldown: {},
    flags: {},
    feast: { lastAttemptTurn: null },
    stats: { peakValue: 1, zhutCount: 0, startedAtTurn: 0, malaiSeasons: 0, ruins: 0 },
    log: [],
    outcome: null,
    world: generateWorld(seed),
    regionId: '',
    qystauRegion: null,
    masterRegion: '',
    revealed: [],
    scouted: [],
    knowledge: [...new Set([...(p.knowledge ?? []), ...(origin.start.knowledge ?? [])])],
    wells: [],
    zhutRegions: [],
    wolves: [],
    saiga: null,
    dogs: 0,
    berkutchi: false,
    lastReport: null,
    origin: origin.id,
    milestones: [],
  };
  const start = rng.pick(START_REGIONS);
  s = revealAround({ ...s, regionId: start, masterRegion: start, scouted: [start] }, start);
  s = spawnAnimals(s, rng);
  s = addLog(s, origin.id === 'orphan' ? MSG2.intro : origin.text);
  s = drawEvents(beginSeason(s, rng), rng);
  return { ...s, rng: rng.state };
}

export function dispatch(state: GameState, cmd: Command): GameState {
  if (state.outcome) throw new GameError('Партия окончена');
  if (state.pending.length > 0 && cmd.type !== 'resolveEvent') throw new GameError('Сначала решите, что делать с событием');
  const rng = createRng(state.rng);
  let next: GameState;
  switch (cmd.type) {
    case 'migrate':
      next = { ...migrate(state, cmd.regionId), actionsLeft: state.actionsLeft - 1 };
      break;
    case 'setQystau':
      next = setQystau(state);
      break;
    case 'action':
      next = applyAction(state, cmd.action, cmd.params, rng);
      break;
    case 'marry': {
      next = marry(state, cmd.brideId);
      next = addLog(next, MSG.married(wife(next)!.name));
      break;
    }
    case 'resolveEvent':
      next = resolveEvent(state, cmd.choiceIndex, rng);
      break;
    case 'holdFeast':
      if (state.actionsLeft <= 0) throw new GameError('Дела этого сезона закончены');
      next = holdFeast(state, cmd.scale, rng);
      next = { ...next, actionsLeft: next.actionsLeft - 1 };
      break;
    case 'retire':
      next = retire(state);
      break;
    case 'endSeason':
      next = endSeason(state, rng);
      break;
  }
  return checkMilestones(state, { ...next, rng: rng.state });
}

export interface Summary {
  heroName: string;
  heroRu: string;
  title: Title;
  outcome: Outcome | null;
  years: number;
  age: number;
  generations: 1;
  herd: Herd;
  value: number;
  peakValue: number;
  bedel: number;
  zhutCount: number;
  children: number;
  highlights: string[];
}

export function summary(state: GameState): Summary {
  const h: string[] = [];
  for (const scale of ['great', 'grand', 'modest'] as FeastScale[]) if (state.flags[`feast:${scale}`]) h.push(HIGHLIGHTS.feast[scale]);
  if (state.stats.zhutCount > 0) h.push(HIGHLIGHTS.zhut(state.stats.zhutCount));
  if (state.stats.ruins > 0) h.push(HIGHLIGHTS.ruins(state.stats.ruins));
  if (state.flags.tulpar) h.push(HIGHLIGHTS.tulpar);
  if (state.yurt === 4) h.push(HIGHLIGHTS.akUi);
  if (state.stats.malaiSeasons <= 4 && state.stats.ruins === 0) h.push(HIGHLIGHTS.noMalai);
  const me = hero(state);
  // титул по последнему хозяйству: в конце партии фаза 'ended'
  const title = computeTitle({ ...state, phase: state.malai ? 'malai' : 'own' });
  return {
    heroName: me.name,
    heroRu: state.heroRu,
    title,
    outcome: state.outcome,
    years: state.year,
    age: state.year - me.birthYear,
    generations: 1,
    herd: state.herd,
    value: herdValue(state.herd),
    peakValue: state.stats.peakValue,
    bedel: state.bedel,
    zhutCount: state.stats.zhutCount,
    children: children(state).length,
    highlights: h.slice(0, 5),
  };
}
