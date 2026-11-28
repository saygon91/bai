import { regionById } from './map';
import type { GameState, World } from './types';
import { generateWorld } from './world';

let cachedWorld: World | null = null;
const testWorld = () => (cachedWorld ??= generateWorld(1));

/** Минимальное валидное состояние для тестов: герою 16, жива мать, своё хозяйство, весна. */
export function makeState(patch: Partial<GameState> = {}): GameState {
  const base: GameState = {
    version: 2,
    seed: 1,
    rng: 1,
    turn: 0,
    year: 0,
    season: 'spring',
    phase: 'own',
    heroRu: 'argyn',
    people: {
      p1: { id: 'p1', name: 'Асан', sex: 'm', birthYear: -16, alive: true, deathTurn: null, ru: 'argyn', traits: [], role: 'hero' },
      p2: { id: 'p2', name: 'Зейнеп', sex: 'f', birthYear: -55, alive: true, deathTurn: null, ru: 'naiman', traits: [], role: 'mother' },
    },
    nextId: 3,
    herd: { sheep: 0, horse: 0, camel: 0, cow: 0 },
    stock: { hay: 0, food: 0, wool: 0, felt: 0 },
    bedel: 10,
    yurt: 0,
    qystau: 0,
    decor: 0,
    hiredHerders: 0,
    actionsLeft: 2,
    weather: { severity: 'normal', omenId: null },
    malai: null,
    courtship: null,
    pending: [],
    cardCooldown: {},
    flags: {},
    feast: { lastAttemptTurn: null },
    stats: { peakValue: 0, zhutCount: 0, startedAtTurn: 0, malaiSeasons: 0, ruins: 0 },
    log: [],
    outcome: null,
    world: testWorld(),
    regionId: 'arys',
    qystauRegion: null,
    masterRegion: 'arys',
    revealed: ['arys', ...regionById('arys').neighbors],
    scouted: ['arys'],
    knowledge: [],
    wells: [],
    zhutRegions: [],
    wolves: [],
    saiga: null,
    dogs: 0,
    berkutchi: false,
    lastReport: null,
    origin: 'orphan',
    milestones: [],
  };
  return { ...base, ...patch };
}
