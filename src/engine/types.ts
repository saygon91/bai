import type { OriginId } from '../content/origins';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Species = 'sheep' | 'horse' | 'camel' | 'cow';
export type Herd = Record<Species, number>;
export type Phase = 'malai' | 'own' | 'ended';
export type Title = 'kedei' | 'malai' | 'sharua' | 'auqatty' | 'bai';
export type Severity = 'mild' | 'normal' | 'harsh' | 'zhut';
export type Trait = 'hardworking' | 'craftswoman' | 'healer' | 'noble';
/** лашық, 4 қанат, 6 қанат, 12 қанат, ақ үй */
export type YurtLevel = 0 | 1 | 2 | 3 | 4;

export type Water = 'none' | 'well' | 'spring' | 'river';
export interface HiddenRegion {
  /** ёмкость в овцах по сезонам */
  grass: Record<Season, number>;
  water: Water;
  /** 0..1 — шанс найти воду, если копать колодец */
  groundwater: number;
  wolfDen: boolean;
}
export interface World {
  regions: Record<string, HiddenRegion>;
  /** regionId → id признаков */
  signs: Record<string, string[]>;
}

export const SPECIES: readonly Species[] = ['sheep', 'horse', 'camel', 'cow'];
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

export interface Person {
  id: string;
  name: string;
  sex: 'm' | 'f';
  birthYear: number;
  alive: boolean;
  deathTurn: number | null;
  ru: string;
  traits: Trait[];
  role: 'hero' | 'mother' | 'wife' | 'child';
}

export interface Stock {
  hay: number;
  food: number;
  wool: number;
  felt: number;
}

export interface Weather {
  severity: Severity;
  omenId: string | null;
}

export interface Bride {
  id: string;
  name: string;
  ru: string;
  traits: Trait[];
  /** в овцах */
  price: number;
  allowed: boolean;
}

export interface PendingEvent {
  cardId: string;
}

export interface LogEntry {
  turn: number;
  text: string;
}

export type Outcome = 'ruin' | 'old_age' | 'retired';

export interface GameState {
  version: 2;
  seed: number;
  rng: number;
  turn: number;
  year: number;
  season: Season;
  phase: Phase;
  heroRu: string;
  people: Record<string, Person>;
  nextId: number;
  herd: Herd;
  stock: Stock;
  /** 0..100 */
  bedel: number;
  yurt: YurtLevel;
  qystau: 0 | 1 | 2 | 3;
  /** предметы убранства юрты */
  decor: number;
  hiredHerders: number;
  actionsLeft: number;
  weather: Weather;
  malai: { seasonsServed: number; favor: number } | null;
  courtship: Bride[] | null;
  pending: PendingEvent[];
  /** cardId -> ход, до которого карточка не выпадает */
  cardCooldown: Record<string, number>;
  flags: Record<string, true>;
  feast: { lastAttemptTurn: number | null };
  stats: { peakValue: number; zhutCount: number; startedAtTurn: number; malaiSeasons: number; ruins: number };
  /** не больше 30 последних */
  log: LogEntry[];
  outcome: Outcome | null;
  // — карта v2 —
  world: World;
  /** где сейчас аул */
  regionId: string;
  /** своё зимовье; null — ещё не выбрано */
  qystauRegion: string | null;
  /** где стоит аул бая Есіма */
  masterRegion: string;
  /** области, открытые от тумана */
  revealed: string[];
  /** области, чьи скрытые свойства известны */
  scouted: string[];
  /** разгаданные признаки (из наследия + новые) */
  knowledge: string[];
  /** выкопанные колодцы */
  wells: string[];
  /** где этой зимой жұт (пусто, если зима не жұт) */
  zhutRegions: string[];
  wolves: WolfPack[];
  saiga: { regionId: string; size: number } | null;
  dogs: 0 | 1 | 2 | 3;
  berkutchi: boolean;
  lastReport: SeasonReport | null;
  origin: OriginId;
  milestones: string[];
}

export interface SeasonReport {
  births: Partial<Herd>;
  /** волки, нехватка пастухов, перевыпас */
  wolves: Partial<Herd>;
  cold: Partial<Herd>;
  hunger: Partial<Herd>;
  /** плата малаю и наёмным пастухам */
  wages: Partial<Herd>;
  other: string[];
}

export interface WolfPack {
  id: string;
  regionId: string;
  /** 0..1 — зимой растёт */
  hunger: number;
}

export type ActionId =
  | 'trade'
  | 'makeHay'
  | 'makeFelt'
  | 'sogym'
  | 'buildYurt'
  | 'improveQystau'
  | 'hireHerder'
  | 'startCourtship'
  | 'hostGuests'
  | 'decorate'
  | 'workHard'
  | 'askWage'
  | 'sideJob'
  | 'leaveMaster'
  | 'scout'
  | 'askElder'
  | 'digWell'
  | 'buyDogs'
  | 'hireBerkutchi'
  | 'hunt';

export interface ScoutParams {
  regionId: string;
  /** своё зимовье; null — ещё не выбрано */
  qystauRegion: string | null;
  /** где стоит аул бая Есіма */
  masterRegion: string;
}

export interface ElderParams {
  signId: string;
}

export interface TradeParams {
  give: Species;
  count: number;
  get: Species;
}

export interface SogymParams {
  species: 'sheep' | 'horse' | 'cow';
  count: number;
}

export type ActionParams = TradeParams | SogymParams | ScoutParams | ElderParams;

export type FeastScale = 'modest' | 'grand' | 'great';

export type Command =
  | { type: 'migrate'; regionId: string }
  | { type: 'setQystau' }
  | { type: 'action'; action: ActionId; params?: ActionParams }
  | { type: 'marry'; brideId: string }
  | { type: 'resolveEvent'; choiceIndex: number }
  | { type: 'holdFeast'; scale: FeastScale }
  | { type: 'retire' }
  | { type: 'endSeason' };

export class GameError extends Error {}
