// Прототип 3: герой на фоне своего аула. Сезон = событие → дела кликом по сцене → итог.
import { BET_ACTS, PATH_ACTS, PATH_EVENTS, PAY, pathSeasonIncome, pathsWorth, refundBets, resolveBets, winterBusy, type Bet, type PathId } from './paths';

export type Season = 0 | 1 | 2 | 3;
export const SEASONS = ['Весна', 'Лето', 'Осень', 'Зима'] as const;
export const YEARS = 3;

export type StartId = 'zhetim' | 'zhylqy' | 'mirza';
export type Role = 'hero' | 'wife' | 'kin' | 'hired';
export interface Member { name: string; role: Role }

export interface Start {
  id: StartId;
  name: string;
  who: string;
  line: string;
  perk: string;
  sheep: number;
  horses: number;
  silver: number;
  hay: number;
  yurt: number;
  bedel: number;
  people: Member[];
  debt: number;
  /** уровень своего пути на старте */
  paths: Partial<Record<PathId, number>>;
}

export const STARTS: Start[] = [
  {
    id: 'zhetim', name: 'Арман', who: 'Жетім', line: 'Сирота, вырос батраком у бая Есіма.',
    perk: 'Пастух от бога: пасёт на 10 овец больше', sheep: 18, horses: 1, silver: 12, hay: 0, yurt: 0, bedel: 5,
    people: [{ name: 'Арман', role: 'hero' }, { name: 'брат Ерлан', role: 'kin' }], debt: 0, paths: { otara: 1 },
  },
  {
    id: 'zhylqy', name: 'Бекет', who: 'Жылқышы', line: 'Табунщик. Коней больше, чем овец.',
    perk: 'Жеребята чаще, кони дороже, один табунщик держит 15 коней', sheep: 4, horses: 5, silver: 8, hay: 0, yurt: 1, bedel: 10,
    people: [{ name: 'Бекет', role: 'hero' }, { name: 'жена Айгерім', role: 'wife' }], debt: 0, paths: { tabun: 1 },
  },
  {
    id: 'mirza', name: 'Сабыр', who: 'Сын разорившегося бая', line: 'Большая юрта, громкое имя — и долг.',
    perk: 'Род уважает: помощь родни больше. Долг Есіму 40🐑', sheep: 6, horses: 1, silver: 15, hay: 0, yurt: 2, bedel: 22,
    people: [{ name: 'Сабыр', role: 'hero' }, { name: 'старый слуга Жаке', role: 'kin' }], debt: 40, paths: { ru: 1 },
  },
];

export const YURT = [
  { name: 'Лачуга', cap: 2, cost: 0, bedel: 0 },
  { name: 'Юрта в 4 қанат', cap: 3, cost: 5, bedel: 3 },
  { name: 'Юрта в 6 қанат', cap: 5, cost: 25, bedel: 8 },
  { name: 'Юрта в 8 қанат', cap: 7, cost: 60, bedel: 15 },
];
export const QORA = [
  { name: 'нет', cost: 0 },
  { name: 'Кора', cost: 6 },
  { name: 'Тёплая кора', cost: 18 },
];
export const HIRE_PAY = 1;
export const DOG_PRICE = 10;
export const MAX_DOGS = 3;
export const HAY_PACK = 15;
export const KALYN = { sheep: 10, horses: 1 };
export const TITLES = [
  { name: 'Кедей', from: 0 },
  { name: 'Шаруа', from: 35 },
  { name: 'Ауқатты', from: 75 },
  { name: 'Бай', from: 130 },
];
export const GOAL = 130;

export type Phase = 'event' | 'act' | 'report' | 'end';
export interface Line { icon: string; text: string; n?: number }

export interface State {
  start: StartId;
  hero: string;
  turn: number;
  sheep: number;
  horses: number;
  silver: number;
  hay: number;
  fat: number;
  yurt: number;
  qora: number;
  dogs: number;
  berkut: boolean;
  /** уровни путей развития, 0–3 */
  paths: Record<PathId, number>;
  /** отношения с людьми: от −2 до 2 */
  rel: { alim: number; tileu: number; aksakal: number };
  /** ставки в ожидании итога */
  bets: Bet[];
  people: Member[];
  kids: number;
  bedel: number;
  wolves: number;
  grass: number;
  zhut: boolean;
  omen: string;
  saun: { n: number; lost: number } | null;
  debt: number;
  used: number;
  done: string[];
  mods: Record<string, number>;
  flags: Record<string, number>;
  seed: number;
  phase: Phase;
  event: string | null;
  eventResult: string | null;
  report: Line[];
  history: number[];
  recent: string[];
  /** что сделано за сезон — подписями на момент дела */
  log?: string[];
  /** слава итогового тоя — входит в богатство */
  atak?: number;
  /** журнал ходов — чтобы разобрать партию */
  journal?: string[];
}

// ---------- случайность ----------
export function rnd(s: State): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const chance = (s: State, p: number) => rnd(s) < p;
const round = Math.round;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// ---------- основные величины ----------
export const year = (s: State) => Math.floor(s.turn / 4) + 1;
export const season = (s: State) => (s.turn % 4) as Season;
/** вложения в хозяйство: юрта, кора, собаки, беркут, пути — по цене */
export const estate = (s: State) =>
  YURT.slice(1, s.yurt + 1).reduce((a, y) => a + y.cost, 0) + QORA.slice(1, s.qora + 1).reduce((a, q) => a + q.cost, 0) +
  s.dogs * 2 + (s.berkut ? 3 : 0) + pathsWorth(s);
export const value = (s: State) => s.sheep + s.horses * 5 + Math.floor(s.silver / 6) + estate(s) + (s.atak ?? 0);
export const title = (s: State) => [...TITLES].reverse().find((t) => value(s) >= t.from)!.name;
export const wife = (s: State) => s.people.some((p) => p.role === 'wife');
export const hired = (s: State) => s.people.filter((p) => p.role === 'hired').length;
export const hands = (s: State) => s.people.length;
export const flock = (s: State) => s.sheep + (s.saun?.n ?? 0);
export const baseCap = (s: State) => (s.start === 'zhetim' ? 50 : 40);

/** сколько овец уследят h пастухов */
export function capacity(s: State, h: number): number {
  if (h <= 0) return 10 + s.dogs * 10; // малую отару пасут у юрты дети и старики
  const mounted = s.horses >= h;
  return h * (baseCap(s) + (mounted ? 30 : 0)) + s.dogs * DOG_CAP;
}
export function herdersNeeded(s: State): number {
  const f = flock(s);
  let h = 0;
  while (capacity(s, h) < f && h < 20) h++;
  return h;
}
/** несколько коней пасутся у юрты стреноженными, остальным нужен табунщик */
export const FREE_HORSES = 4;
export const horsesPerHerder = (s: State) => (s.start === 'zhylqy' ? 15 : 10);
export const horseCap = (s: State, h: number) => FREE_HORSES + h * horsesPerHerder(s);
export function horseHerdersNeeded(s: State): number {
  return Math.max(0, Math.ceil((s.horses - FREE_HORSES) / horsesPerHerder(s)));
}
/** свободные руки сначала идут к отаре, остальные — в табун */
export function strays(s: State, idle: number): { sheep: number; horses: number; sheepHerders: number; horseHerders: number } {
  const sheepHerders = Math.min(Math.max(0, idle), herdersNeeded(s));
  const horseHerders = Math.max(0, idle - sheepHerders);
  return {
    sheep: Math.max(0, flock(s) - capacity(s, sheepHerders)),
    horses: Math.max(0, s.horses - horseCap(s, horseHerders)),
    sheepHerders, horseHerders,
  };
}
export interface HerdInfo {
  hands: number; needed: number; sheepNeed: number; horseNeed: number; free: number; left: number;
  unattended: number; horsesUnattended: number; sheepHerders: number; horseHerders: number;
}
export function herdInfo(s: State): HerdInfo {
  const sheepNeed = herdersNeeded(s);
  const horseNeed = horseHerdersNeeded(s);
  const needed = sheepNeed + horseNeed;
  const free = Math.max(0, hands(s) - needed);
  const st = strays(s, hands(s) - s.used);
  return {
    hands: hands(s), needed, sheepNeed, horseNeed, free, left: hands(s) - s.used,
    unattended: st.sheep, horsesUnattended: st.horses, sheepHerders: st.sheepHerders, horseHerders: st.horseHerders,
  };
}

// ---------- новая игра ----------
export function newGame(id: StartId, seed = Date.now() % 1e9): State {
  const st = STARTS.find((x) => x.id === id)!;
  const s: State = {
    start: id, hero: st.name, turn: 0,
    sheep: st.sheep, horses: st.horses, silver: st.silver, hay: st.hay, fat: 0.4,
    yurt: st.yurt, qora: 0, dogs: 0, berkut: false,
    paths: { otara: 0, tabun: 0, sauda: 0, ru: 0, ...st.paths }, rel: { alim: 0, tileu: 0, aksakal: 0 }, bets: [],
    people: st.people.map((p) => ({ ...p })), kids: 0, bedel: st.bedel,
    wolves: 1, grass: 1, zhut: false, omen: '', saun: null, debt: st.debt,
    used: 0, done: [], mods: {}, flags: {}, seed: seed | 0,
    phase: 'event', event: null, eventResult: null, report: [], history: [], recent: [],
  };
  rollYear(s);
  s.history.push(value(s));
  s.event = firstEvent(s);
  return s;
}

function rollYear(s: State) {
  s.grass = round((0.7 + rnd(s) * 0.6) * 100) / 100;
  s.zhut = chance(s, s.grass < 0.85 ? 0.3 : 0.15);
  const right = chance(s, 0.75);
  const says = right ? s.zhut : !s.zhut;
  s.omen = says ? 'Приметы: зима будет лютой' : 'Приметы: зима обычная';
}

export const grassText = (s: State) => (s.grass >= 1.15 ? 'трава густая' : s.grass >= 0.9 ? 'трава обычная' : 'трава скудная');

// ---------- дела ----------
export type Obj = 'herd' | 'horses' | 'yurt' | 'family' | 'steppe' | 'bazaar';
export interface Act {
  id: string;
  obj: Obj;
  name: string | ((s: State) => string);
  seasons: Season[];
  dela: 0 | 1;
  repeat?: boolean;
  /** причина, почему нельзя; null — можно */
  why?(s: State): string | null;
  /** короткий итог: «+30🌾» */
  hint(s: State): string;
  apply(s: State): void;
}

/** приплод идёт сам; баран-производитель (Отара 1) добавляет */
export function lambsExpected(s: State): number {
  const rate = 0.9 + (s.paths.otara >= 1 ? 0.2 : 0) - (s.mods.ice ?? 0);
  return Math.max(0, round(s.sheep * rate * (0.6 + 0.6 * s.fat)));
}
const hayYield = (s: State) => round((season(s) === 1 ? 30 : 14) * s.grass);
/** сколько сена нужно на обычную зиму сверх тебіна */
export const hayNeed = (s: State, zhut = false) => Math.max(0, flock(s) - round(flock(s) * pastureShare(s, zhut)));
/** доля отары, что прокормится тебіном; лучшее зимовье (спор биев) — +10% */
export const pastureShare = (s: State, zhut: boolean) =>
  (zhut ? 0.05 : clamp(0.35 * s.grass, 0.2, 0.45)) + (s.flags.goodWinter ? 0.1 : 0);
/** приметы обещают лютую зиму */
export const omenZhut = (s: State) => s.omen.includes('лютой');
/** тонкорунная порода (Отара 2) — стрижка дороже */
export const shearSilver = (s: State) => round(s.sheep * 0.3) * (s.paths.otara >= 2 ? PAY.shearMult : 1);
export const kinHelp = (s: State) => 3 + Math.floor(s.bedel / 5);
/** аксакалы слушают (Род 1): помощь больше и с меньшего уважения */
const kinNeed = (s: State) => (s.paths.ru >= 1 ? 10 : 15);
const kinGives = (s: State) => kinHelp(s) + (s.paths.ru >= 1 ? PAY.kinBonus : 0);

export const ACTS: Act[] = [
  {
    id: 'shear', obj: 'herd', name: 'Стричь шерсть', seasons: [0, 2], dela: 1,
    why: (s) => (s.sheep < 5 ? 'мало овец' : null),
    hint: (s) => `+${shearSilver(s)}🪙`,
    apply: (s) => { s.silver += shearSilver(s); },
  },
  {
    id: 'jailau', obj: 'herd', name: 'Гнать на дальний жайляу', seasons: [1], dela: 1,
    why: (s) => (s.horses < 1 ? 'нужен конь' : null),
    hint: () => 'жир ++ · волки ×1.5',
    apply: () => {},
  },
  {
    id: 'hay', obj: 'steppe', name: 'Косить сено', seasons: [1, 2], dela: 1, repeat: true,
    hint: (s) => `+${hayYield(s)}🌾` + (s.hay >= hayNeed(s) ? ' · на зиму уже хватает' : ` · на зиму нужно ещё ${hayNeed(s) - s.hay}`),
    apply: (s) => { s.hay += hayYield(s); },
  },
  {
    id: 'guard', obj: 'steppe', name: 'Стеречь от волков', seasons: [0, 1, 2, 3], dela: 1,
    hint: (s) => (s.wolves ? `волки −70% · без набега` : 'волков нет'),
    apply: () => {},
  },
  {
    id: 'hunt', obj: 'steppe', name: 'Охота на лис', seasons: [2, 3], dela: 1,
    hint: (s) => (s.berkut ? '+8–20🪙 · волки −1' : '+0–12🪙 · волки −1'),
    apply: (s) => {
      s.silver += round(rnd(s) * 12) + (s.berkut ? 8 : 0);
      s.wolves = Math.max(0, s.wolves - 1);
    },
  },
  {
    id: 'work', obj: 'steppe', name: 'Подработать у Есіма', seasons: [3], dela: 1,
    hint: () => '+8🪙',
    apply: (s) => { s.silver += 8; },
  },
  {
    id: 'yurt', obj: 'yurt', name: 'Новая юрта', seasons: [0, 1, 2], dela: 1,
    why: (s) => (s.yurt >= 3 ? 'лучше не бывает' : s.sheep < YURT[s.yurt + 1].cost ? `нужно ${YURT[s.yurt + 1].cost}🐑` : null),
    hint: (s) => (s.yurt >= 3 ? '' : `−${YURT[s.yurt + 1].cost}🐑 → ${YURT[s.yurt + 1].cap} человек · +${YURT[s.yurt + 1].bedel}🤝`),
    apply: (s) => { s.yurt++; s.sheep -= YURT[s.yurt].cost; s.bedel += YURT[s.yurt].bedel; },
  },
  {
    id: 'qora', obj: 'yurt', name: 'Строить кору', seasons: [1, 2], dela: 1,
    why: (s) => (s.qora >= 2 ? 'уже тёплая' : s.sheep < QORA[s.qora + 1].cost ? `нужно ${QORA[s.qora + 1].cost}🐑` : null),
    hint: (s) => (s.qora >= 2 ? '' : `−${QORA[s.qora + 1].cost}🐑 → зимой мрут на ${30 * (s.qora + 1)}% меньше`),
    apply: (s) => { s.qora++; s.sheep -= QORA[s.qora].cost; },
  },
  {
    id: 'hire', obj: 'family', name: 'Нанять жалшы', seasons: [0, 1, 2, 3], dela: 0, repeat: true,
    why: (s) => (hands(s) >= YURT[s.yurt].cap ? 'юрта тесна' : null),
    hint: () => `+1 рука · ${HIRE_PAY}🐑 за сезон`,
    apply: (s) => { s.people.push({ name: 'жалшы', role: 'hired' }); },
  },
  {
    id: 'fire', obj: 'family', name: 'Отпустить жалшы', seasons: [0, 1, 2, 3], dela: 0, repeat: true,
    why: (s) => (hired(s) < 1 ? 'нет жалшы' : null),
    hint: () => '−1 рука',
    apply: (s) => {
      const i = s.people.findIndex((p) => p.role === 'hired');
      s.people.splice(i, 1);
    },
  },
  {
    id: 'marry', obj: 'family', name: 'Сватать невесту', seasons: [0, 2], dela: 1,
    why: (s) =>
      wife(s) ? 'уже женат' : s.yurt < 1 ? 'нужна юрта' : s.sheep < KALYN.sheep || s.horses < KALYN.horses ? `калым ${KALYN.sheep}🐑+${KALYN.horses}🐎` : null,
    hint: () => `−${KALYN.sheep}🐑 −${KALYN.horses}🐎 → +1 рука навсегда · +5🤝`,
    apply: (s) => {
      s.sheep -= KALYN.sheep; s.horses -= KALYN.horses; s.bedel += 5;
      s.people.splice(1, 0, { name: 'жена', role: 'wife' });
    },
  },
  {
    id: 'kin', obj: 'family', name: 'Просить помощи у рода', seasons: [0, 1, 2, 3], dela: 0,
    why: (s) => (s.rel.aksakal < 0 ? 'аксакалы в обиде' : s.bedel < kinNeed(s) ? `нужно ${kinNeed(s)}🤝` : (s.flags.kinYear ?? 0) === year(s) ? 'уже просил в этом году' : null),
    hint: (s) => `+${kinGives(s)}🐑 · −6🤝`,
    apply: (s) => { s.sheep += kinGives(s); s.bedel -= 6; s.flags.kinYear = year(s); },
  },
  {
    id: 'bazaar', obj: 'bazaar', name: 'Ехать на базар', seasons: [0, 1, 2, 3], dela: 1,
    hint: (s) => `🐑 по ${sheepPrice(s)}🪙 · 🌾 ${hayPrice(s)}🪙/${HAY_PACK}`,
    apply: () => {},
  },
  ...PATH_ACTS,
  ...BET_ACTS,
];

export const actName = (s: State, a: Act) => (typeof a.name === 'function' ? a.name(s) : a.name);
/** подпись уже сделанного дела — как оно называлось в момент дела */
export const doneLabel = (s: State, id: string) =>
  s.log?.[s.done.indexOf(id)] ?? actName(s, ACTS.find((x) => x.id === id)!);

/** жеребята идут сами; наставник (Табун 1) — вдвое больше, и пара коней даёт хотя бы одного */
export function foalsExpected(s: State): number {
  const tabun = s.paths.tabun >= 1;
  const n = Math.floor(s.horses * (tabun ? 0.4 : 0.2));
  return tabun && s.horses >= 2 ? Math.max(1, n) : n;
}

export function actState(s: State, a: Act): { ok: boolean; why: string | null } {
  if (s.phase !== 'act') return { ok: false, why: null };
  if (!a.seasons.includes(season(s))) return { ok: false, why: 'не сезон' };
  if (!a.repeat && s.done.includes(a.id)) return { ok: false, why: 'уже' };
  if (a.dela && s.used >= hands(s)) return { ok: false, why: 'нет рук' };
  const w = a.why?.(s) ?? null;
  return { ok: !w, why: w };
}

export function doAct(s0: State, id: string): State {
  const s = structuredClone(s0);
  const a = ACTS.find((x) => x.id === id)!;
  if (!actState(s, a).ok) return s0;
  s.used += a.dela;
  s.done.push(a.id);
  (s.log ??= []).push(actName(s, a));
  a.apply(s);
  return s;
}

/** кто чем занят: для каждого человека — id дела, 'event' (ушёл по событию) или null (пасёт отару) */
export function jobs(s: State): (string | null)[] {
  const acts = s.done.filter((id) => ACTS.find((a) => a.id === id)?.dela);
  const byEvent = Math.max(0, s.used - acts.length);
  // кошма (Отара 3): одна рука зимой валяет войлок — это не событие
  const koshma = season(s) === 3 ? Math.min(byEvent, winterBusy(s)) : 0;
  const list: string[] = [...Array(koshma).fill('koshma'), ...Array(byEvent - koshma).fill('event'), ...acts];
  return s.people.map((_, i) => list[i] ?? null);
}

/** сколько дел займёт людей сверх свободных — и сколько овец останется без глаза */
export function riskIfMore(s: State): { sheep: number; horses: number } {
  const st = strays(s, hands(s) - s.used - 1);
  return { sheep: st.sheep, horses: st.horses };
}

// ---------- базар ----------
function basePrice(s: State): number {
  const se = season(s);
  if (se === 2) return 4 + round(s.fat * 2) + (s.mods.boom ?? 0);
  return [5, 4, 4, 3][se] + (s.mods.boom ?? 0);
}
/** знакомство с Әлімом (Торговля 1) — овца продаётся на 1🪙 дороже, пока он не в обиде */
export const alimBonus = (s: State) => (s.paths.sauda >= 1 && s.rel.alim >= 0 ? 1 : 0);
/** цена продажи овцы */
export const sheepPrice = (s: State) => basePrice(s) + alimBonus(s);
/** цена покупки овцы */
export const sheepBuyPrice = (s: State) => basePrice(s) + 1;
export const horsePrice = (s: State) => (s.start === 'zhylqy' ? 22 : 18);
export const hayPrice = (s: State) => [10, 6, 8, 16][season(s)] + (s.mods.hayUp ?? 0);
/** перекупщик берёт сено дешевле, чем продаёт */
export const haySellPrice = (s: State) => Math.floor(hayPrice(s) * 0.6);
export const bazaarOpen = (s: State) => s.done.includes('bazaar') && s.phase === 'act';

export type Trade = 'sellSheep' | 'buySheep' | 'sellHorse' | 'buyHorse' | 'buyHay' | 'sellHay' | 'buyDog';
export function tradeWhy(s: State, t: Trade, n = 1): string | null {
  switch (t) {
    case 'sellSheep': return s.sheep >= n ? null : 'нет овец';
    case 'buySheep': return s.silver >= sheepBuyPrice(s) * n ? null : 'мало 🪙';
    case 'sellHorse': return s.horses >= 1 ? null : 'нет коней';
    case 'buyHorse': return s.silver >= horsePrice(s) + 6 ? null : 'мало 🪙';
    case 'buyHay': return s.silver >= hayPrice(s) ? null : 'мало 🪙';
    case 'sellHay':
      if (s.hay < HAY_PACK) return 'мало 🌾';
      if (s.hay - HAY_PACK < hayNeed(s)) return 'нужно на зиму';
      return omenZhut(s) && s.hay - HAY_PACK < hayNeed(s, true) ? 'нужно на жұт' : null;
    case 'buyDog': return s.dogs >= MAX_DOGS ? 'хватит' : s.silver >= DOG_PRICE ? null : 'мало 🪙';
  }
}
export function trade(s0: State, t: Trade, n = 1): State {
  if (!bazaarOpen(s0) || tradeWhy(s0, t, n)) return s0;
  const s = structuredClone(s0);
  switch (t) {
    case 'sellSheep': s.sheep -= n; s.silver += sheepPrice(s) * n; break;
    case 'buySheep': s.sheep += n; s.silver -= sheepBuyPrice(s) * n; break;
    case 'sellHorse': s.horses--; s.silver += horsePrice(s); break;
    case 'buyHorse': s.horses++; s.silver -= horsePrice(s) + 6; break;
    case 'buyHay': s.hay += HAY_PACK; s.silver -= hayPrice(s); break;
    case 'sellHay': s.hay -= HAY_PACK; s.silver += haySellPrice(s); break;
    case 'buyDog': s.dogs++; s.silver -= DOG_PRICE; break;
  }
  return s;
}

// ---------- зима: прогноз ----------
export interface WinterForecast { need: number; pasture: number; hay: number; hungry: number; die: number; dieZhut: number }
function winterCalc(s: State, zhut: boolean) {
  const f = flock(s);
  const pasture = round(f * pastureShare(s, zhut));
  const hungry = Math.max(0, f - pasture - s.hay);
  const fed = f - hungry;
  const q = (1 - 0.3 * s.qora) * (s.flags.goodWinter ? 0.6 : 1);
  const die = round((hungry * (zhut ? 0.6 : 0.45) + fed * (zhut ? 0.08 : 0.03) * (1.4 - s.fat)) * q);
  return { pasture, hungry, die, fed, hayUsed: Math.min(s.hay, Math.max(0, f - pasture)) };
}
export function winterForecast(s: State): WinterForecast {
  const n = winterCalc(s, false);
  const z = winterCalc(s, true);
  return { need: flock(s), pasture: n.pasture, hay: s.hay, hungry: n.hungry, die: n.die, dieZhut: z.die };
}

// ---------- волки и собаки ----------
/** собака: пасёт ещё 15 овец, волки берут на 22% меньше */
export const DOG_CAP = 15;
export const DOG_WOLF = 0.22;
/** доля отары, которую волки уносят за сезон */
export function wolfRate(s: State): number {
  if (s.mods.wolfFree) return 0;
  let k = 0.022 * (s.wolves + 0.5) * (1 - DOG_WOLF * s.dogs);
  if (season(s) === 3) k *= 1.6 * (1 - 0.35 * s.qora);
  if (s.done.includes('jailau')) k *= 1.5;
  if (s.done.includes('guard')) k *= 0.3;
  return k;
}
/** шанс ночного набега: стая из 2+ волков, никто не стережёт */
export function raidChance(s: State): number {
  if (s.mods.wolfFree || s.done.includes('guard') || s.wolves < 2) return 0;
  return 0.12 * s.wolves * (1 - DOG_WOLF * s.dogs);
}
/** сколько унесут волки в этом сезоне — без набега и в среднем */
export const wolfForecast = (s: State) => round(flock(s) * wolfRate(s));

// ---------- конец сезона ----------
function lose(s: State, n: number): number {
  // потери делятся между своими и сауном
  const f = flock(s);
  if (n <= 0 || f <= 0) return 0;
  n = Math.min(n, f);
  if (s.saun) {
    const fromSaun = round((n * s.saun.n) / f);
    s.saun.n -= fromSaun;
    s.saun.lost += fromSaun;
    s.sheep -= n - fromSaun;
  } else s.sheep -= n;
  s.sheep = Math.max(0, s.sheep);
  return n;
}

const tag = (s: State) => `Г${year(s)} ${SEASONS[season(s)]}`;
function note(s: State, line: string) { (s.journal ??= []).push(line); }

export function endSeason(s0: State): State {
  const s = structuredClone(s0);
  const se = season(s);
  const before = `🐑${s.sheep} 🐎${s.horses} 🪙${s.silver} 🌾${s.hay} рук ${hands(s)}`;
  const rep: Line[] = [];
  const add = (icon: string, text: string, n?: number) => rep.push({ icon, text, n });
  const f = flock(s);
  // доход путей — от того, что было в начале сезона
  pathSeasonIncome(s, add);

  // без присмотра
  const st = strays(s, hands(s) - s.used);
  if (st.sheep > 0) {
    const n = lose(s, round(st.sheep * (0.12 + 0.04 * s.wolves)));
    if (n) add('🐑', 'разбрелись без пастуха', -n);
  }
  if (st.horses > 0) {
    const n = Math.min(s.horses, round(st.horses * 0.2));
    if (n) { s.horses -= n; add('🐎', 'кони без табунщика ушли в степь', -n); }
  }
  // волки
  const wolfLoss = round(flock(s) * wolfRate(s) * (0.6 + rnd(s) * 0.8));
  if (wolfLoss) add('🐺', 'волки', -lose(s, wolfLoss));
  // ночной набег стаи: только если никто не стережёт
  if (raidChance(s) > 0 && chance(s, raidChance(s))) {
    const n = lose(s, round(flock(s) * 0.1 * (1 - 0.25 * s.dogs)));
    if (n) add('🐺', 'ночной набег стаи', -n);
  }

  if (se === 0) {
    const lambs = round(lambsExpected(s) * (0.9 + rnd(s) * 0.2));
    s.sheep += lambs;
    add('🐑', 'ягнята', lambs);
    const foals = foalsExpected(s);
    if (foals) { s.horses += foals; add('🐎', 'жеребята', foals); }
    if (s.saun && s.turn > (s.flags.saunTurn ?? 99)) {
      const sl = round(s.saun.n * 0.55 * (0.6 + 0.6 * s.fat));
      const mine = Math.floor(sl / 2);
      s.sheep += mine;
      add('🐑', 'половина приплода саун-овец', mine);
    }
  }
  if (se === 1) {
    const before = s.fat;
    s.fat = clamp(s.fat + 0.15 * s.grass + (s.done.includes('jailau') ? 0.3 : 0) - (s.mods.drought ?? 0), 0, 1);
    add('🥩', 'отара нагуляла жир', round((s.fat - before) * 100));
  }
  if (se === 3) {
    const w = winterCalc(s, s.zhut);
    s.hay -= w.hayUsed;
    if (s.zhut) add('❄️', 'жұт!');
    if (w.die) add('🐑', w.hungry ? `зима: голодных было ${w.hungry}` : 'зима', -lose(s, w.die));
    const hl = round(s.horses * (s.zhut ? 0.12 : 0.03));
    if (hl) { s.horses -= hl; add('🐎', 'кони пали в жұт', -hl); }
    if (s.berkut) { s.silver += 10; add('🦅', 'беркут добыл лис', 10); }
    s.fat = clamp(s.fat * 0.4 + 0.35 * (w.fed / Math.max(1, f)), 0.15, 1);
  }
  resolveBets(s, add);
  if (s.turn >= YEARS * 4 - 1) refundBets(s, add);
  // плата жалшы
  const h = hired(s);
  if (h) {
    const pay = Math.min(s.sheep, h * HIRE_PAY);
    s.sheep -= pay;
    add('👤', `плата жалшы (${h})`, -pay);
  }
  s.wolves = clamp(s.wolves + (chance(s, 0.35) ? 1 : 0) - (chance(s, 0.3) ? 1 : 0), 0, 3);
  s.report = rep;
  note(s, `${tag(s)} | после дел ${before} | дела: ${(s.log ?? []).join(', ') || '—'} | итог: ${rep.map((l) => `${l.icon}${l.text} ${l.n ?? ''}`.trim()).join('; ') || '—'} → ${value(s)}`);
  s.phase = 'report';
  return s;
}

export function nextSeason(s0: State): State {
  const s = structuredClone(s0);
  s.history.push(value(s));
  if (s.turn >= YEARS * 4 - 1) {
    s.phase = 'end';
    return s;
  }
  s.turn++;
  // кошма (Отара 3): одна рука зимой валяет войлок
  s.used = season(s) === 3 ? Math.min(hands(s), winterBusy(s)) : 0;
  s.done = [];
  s.log = [];
  s.mods = {};
  // итог прошлого сезона остаётся на экране до следующего
  if (season(s) === 0) rollYear(s);
  // саун-овец забирают летом, после окота
  if (season(s) === 1 && s.saun && s.flags.saunTurn !== undefined && s.turn - s.flags.saunTurn >= 3) {
    s.flags.saunBack = s.saun.lost;
    s.flags.saunDone = s.turn;
  }
  s.event = drawEvent(s);
  s.eventResult = null;
  s.phase = s.event ? 'event' : 'act';
  return s;
}

// ---------- события ----------
export interface Choice { label: string | ((s: State) => string); why?: (s: State) => string | null; apply: (s: State) => string }
export const choiceLabel = (s: State, c: Choice) => (typeof c.label === 'function' ? c.label(s) : c.label);
/** к бию: 3🐑 подарка, а если ты сам бий (Род 2) — даром */
const biCost = (s: State) => (s.paths.ru >= 2 ? 0 : 3);
const biLabel = (s: State) => (biCost(s) ? 'К бию (−3🐑)' : 'К бию (ты сам бий)');
export interface Ev {
  id: string;
  icon: string;
  title: string;
  text: (s: State) => string;
  when: (s: State) => boolean;
  weight?: number | ((s: State) => number);
  once?: boolean;
  /** сюжетное — вне очереди */
  urgent?: boolean;
  choices: Choice[];
}

/** откорм отары Есіма — ставка Отары: чем выше путь, тем больше доверит */
const saunSize = (s: State) => 30 + 15 * Math.max(0, s.paths.otara - 1);
const need = (n: number, what: string, have: (s: State) => number) => (s: State) => (have(s) >= n ? null : `нужно ${n}${what}`);
const se = (...xs: Season[]) => (s: State) => xs.includes(season(s));
const f = (s: State, k: string) => s.flags[k] !== undefined;

/** слава тоя: жирный стол, большая юрта, много друзей */
export const toiBase = (s: State) => round(8 * s.fat) + s.yurt * 2 + Math.floor(s.bedel / 6);
/** большой той даёт не больше 20 славы, скромный — не больше 10 */
export const TOI_CAP = 20;
export const toiSlava = (s: State, big: boolean) => (big ? Math.min(TOI_CAP, toiBase(s) * 2) : Math.min(TOI_CAP / 2, toiBase(s)));
export const TOI_BIG = { sheep: 8, horses: 1 };
export const TOI_SMALL = { sheep: 3 };

export const EVENTS: Ev[] = [
  {
    id: 'bigToi', icon: '🎉', title: 'Итоговый той', urgent: true, once: true,
    text: (s) =>
      `Осень третьего года. Степь ждёт твоего тоя. Гости оценят стол (жир ${round(s.fat * 100)}%), юрту и сколько у тебя друзей (🤝${s.bedel}). Скромный той даст славы ${toiSlava(s, false)}, большой — ${toiSlava(s, true)}. Слава входит в богатство.`,
    when: (s) => year(s) === YEARS && season(s) === 2,
    choices: [
      {
        label: `Большой той с байгой (−${TOI_BIG.sheep}🐑 −${TOI_BIG.horses}🐎)`,
        why: (s) => (s.sheep < TOI_BIG.sheep ? `нужно ${TOI_BIG.sheep}🐑` : s.horses < TOI_BIG.horses ? 'нужен конь' : null),
        apply: (s) => { s.sheep -= TOI_BIG.sheep; s.horses -= TOI_BIG.horses; s.atak = toiSlava(s, true); s.bedel += 5; s.rel.aksakal = Math.max(0, s.rel.aksakal); return `О тое говорит вся степь, аксакалы довольны. Слава +${s.atak}`; },
      },
      {
        label: `Скромный той (−${TOI_SMALL.sheep}🐑)`, why: need(TOI_SMALL.sheep, '🐑', (s) => s.sheep),
        apply: (s) => { s.sheep -= TOI_SMALL.sheep; s.atak = toiSlava(s, false); return `Гости довольны. Слава +${s.atak}`; },
      },
      { label: 'Без тоя', apply: (s) => { s.bedel -= 5; return 'Скупой, говорят люди. −5🤝'; } },
    ],
  },
  // ----- сюжет: Есім и саун -----
  {
    id: 'saunOffer', icon: '🤝', title: 'Бай Есім', once: true,
    text: (s) => `Даёт ${saunSize(s)} своих овец на откорм до следующего лета. Приплод пополам, пропажу вернёшь своими.`,
    when: (s) => s.paths.otara >= 1 && s.turn <= 6 && flock(s) < 70,
    weight: 2,
    choices: [
      { label: (s) => `Беру ${saunSize(s)}🐑 Есіма`, apply: (s) => { s.saun = { n: saunSize(s), lost: 0 }; s.flags.saunTurn = s.turn; return 'Отара выросла — нужны руки.'; } },
      { label: 'Отказать', apply: (s) => { s.bedel -= 2; return 'Есім пожал плечами.'; } },
    ],
  },
  {
    id: 'saunReturn', icon: '🤝', title: 'Есім забирает овец', urgent: true, once: true,
    text: (s) => `Срок вышел. Пропало его овец: ${s.flags.saunBack}.`,
    when: (s) => s.flags.saunDone === s.turn,
    choices: [
      {
        label: 'Вернуть пропажу своими',
        apply: (s) => {
          const lost = s.flags.saunBack ?? 0;
          const pay = Math.min(s.sheep, lost);
          s.sheep -= pay; s.saun = null;
          if (lost <= 5) { s.bedel += 8; s.flags.esimFriend = s.turn; return `Есім доволен: «Ты надёжный». +8🤝`; }
          return `Отдал ${pay}🐑.`;
        },
      },
      {
        label: 'Сказать: волки съели',
        apply: (s) => { s.saun = null; s.bedel -= 10; s.flags.esimAngry = s.turn; return 'Есім не поверил. −10🤝'; },
      },
    ],
  },
  {
    id: 'esimDaughter', icon: '💍', title: 'Есім зовёт в зятья', once: true,
    text: () => 'Есім доволен тобой. Отдаёт дочь за полкалыма.',
    when: (s) => f(s, 'esimFriend') && !wife(s) && s.turn > (s.flags.esimFriend ?? 0),
    urgent: true,
    choices: [
      {
        label: `Согласен (−8🐑)`, why: need(8, '🐑', (s) => s.sheep),
        apply: (s) => { s.sheep -= 8; s.bedel += 12; s.people.splice(1, 0, { name: 'жена Ақбота', role: 'wife' }); return 'Той на всю степь. +1 рука, +12🤝'; },
      },
      { label: 'Не сейчас', apply: () => 'Есім не настаивает.' },
    ],
  },
  {
    id: 'esimRevenge', icon: '😠', title: 'Люди Есіма', once: true,
    text: () => 'Есім не забыл. Его джигиты угнали твоих овец «в счёт долга».',
    when: (s) => f(s, 'esimAngry') && s.turn >= (s.flags.esimAngry ?? 0) + 2,
    urgent: true,
    choices: [
      { label: 'Стерпеть', apply: (s) => { const n = lose(s, 6); return `−${n}🐑`; } },
      { label: biLabel, why: (s) => need(biCost(s), '🐑', (x) => x.sheep)(s), apply: (s) => { s.sheep -= biCost(s); delete s.flags.esimAngry; return 'Бий рассудил: мир.'; } },
    ],
  },
  // ----- сюжет: долг (сын бая) -----
  {
    id: 'debtStart', icon: '📜', title: 'Долг отца', once: true,
    text: () => 'Есім напоминает: 40🐑 до осени второго года.',
    when: () => false,
    choices: [{ label: 'Помню', apply: () => 'Осень второго года.' }],
  },
  {
    id: 'debtDue', icon: '📜', title: 'Есім за долгом', urgent: true, once: true,
    text: (s) => `Срок. Долг ${s.debt}🐑.`,
    when: (s) => s.debt > 0 && year(s) === 2 && season(s) === 2,
    choices: [
      { label: 'Отдать овцами', why: (s) => need(s.debt, '🐑', (x) => x.sheep)(s), apply: (s) => { s.sheep -= s.debt; s.debt = 0; s.bedel += 6; return 'Имя отца очищено. +6🤝'; } },
      {
        label: 'Отдать конями', why: (s) => need(Math.ceil(s.debt / 5), '🐎', (x) => x.horses)(s),
        apply: (s) => { s.horses -= Math.ceil(s.debt / 5); s.debt = 0; return 'Долг закрыт конями.'; },
      },
      { label: 'Просить отсрочку', apply: (s) => { s.debt += 10; s.bedel -= 5; s.flags.debtLate = 1; return 'Год отсрочки, долг +10. −5🤝'; } },
    ],
  },
  {
    id: 'debtForce', icon: '😠', title: 'Есім берёт силой', urgent: true, once: true,
    text: (s) => `Отсрочка вышла. Его люди уводят ${s.debt}🐑.`,
    when: (s) => s.debt > 0 && f(s, 'debtLate') && year(s) === 3 && season(s) === 1,
    choices: [{ label: 'Ничего не поделать', apply: (s) => { const n = Math.min(s.sheep, s.debt); s.sheep -= n; const rest = s.debt - n; s.horses = Math.max(0, s.horses - Math.ceil(rest / 5)); s.debt = 0; s.bedel -= 10; return `−${n}🐑. −10🤝`; } }],
  },
  // ----- сюжет: Тілеу -----
  {
    id: 'thief', icon: '🐎', title: 'Конокрады', weight: (s) => (1 + s.horses / 6) * (s.rel.tileu < 0 ? 2 : 1),
    text: (s) => 'Ночью угнали коня. Следы ведут к аулу Тілеу. ' + (s.start === 'zhylqy' ? 'Ты табунщик: догонишь 4 раза из 5.' : 'Догнать удаётся 3 раза из 5.'),
    when: (s) => s.horses >= 2 && !f(s, 'feudOver'),
    choices: [
      {
        label: 'Догнать (1 рука)', why: (s) => (s.used >= hands(s) ? 'нет рук' : null),
        apply: (s) => { s.used++; if (chance(s, s.start === 'zhylqy' ? 0.8 : 0.6)) { s.bedel += 3; return 'Догнал и вернул. +3🤝'; } s.horses--; return 'Ушли. −1🐎'; },
      },
      { label: biLabel, why: (s) => need(biCost(s), '🐑', (x) => x.sheep)(s), apply: (s) => { s.sheep -= biCost(s); return 'Бий вернул коня.'; } },
      { label: 'Ответная барымта', apply: (s) => { s.flags.feud = s.turn; if (chance(s, 0.5)) return 'Вернул своего. Тілеу затаил злобу.'; s.horses--; return 'Не вышло. −1🐎. Вражда.'; } },
    ],
  },
  {
    id: 'feud', icon: '⚔️', title: 'Тілеу мстит', urgent: true,
    text: () => 'Тілеу угнал твоих овец в отместку.',
    when: (s) => f(s, 'feud') && s.turn >= (s.flags.feud ?? 0) + 2,
    choices: [
      { label: 'Мириться (−4🐑)', why: need(4, '🐑', (s) => s.sheep), apply: (s) => { const n = lose(s, 3); s.sheep = Math.max(0, s.sheep - 4); delete s.flags.feud; s.flags.feudOver = 1; return `−${n + 4}🐑, но мир.`; } },
      {
        label: 'Ещё барымта',
        apply: (s) => {
          const n = lose(s, 5);
          s.flags.feud = s.turn;
          if (chance(s, 0.35)) { s.horses += 1; return `−${n}🐑, но увёл 🐎. Вражда тянется.`; }
          s.horses = Math.max(0, s.horses - 1); s.bedel -= 5; return `−${n}🐑 −1🐎 и попался. −5🤝`;
        },
      },
    ],
  },
  // ----- сватовство -----
  {
    id: 'bride', icon: '💍', title: 'Сваты', weight: 2,
    text: () => 'У кузнеца Ахмета дочь на выданье. Калым скромный.',
    when: (s) => !wife(s) && year(s) >= 1 && (season(s) === 0 || season(s) === 2),
    choices: [
      {
        label: 'Сватаюсь (−6🐑)', why: (s) => (s.yurt < 1 ? 'нужна юрта' : s.sheep < 6 ? 'нужно 6🐑' : null),
        apply: (s) => { s.sheep -= 6; s.bedel += 4; s.people.splice(1, 0, { name: 'жена Сәуле', role: 'wife' }); return 'Свадьба! +1 рука'; },
      },
      { label: 'Рано', apply: () => 'Ахмет найдёт другого.' },
    ],
  },
  {
    id: 'baby', icon: '👶', title: 'Родился сын!',
    text: () => 'Весь аул ждёт тоя.',
    when: (s) => wife(s) && season(s) === 0,
    weight: 1.5,
    choices: [
      { label: 'Той (−4🐑, +6🤝)', why: need(4, '🐑', (s) => s.sheep), apply: (s) => { s.sheep -= 4; s.kids++; s.bedel += 6; return 'Шілдехана! +6🤝'; } },
      { label: 'Тихо, в семье', apply: (s) => { s.kids++; return 'Сын растёт.'; } },
    ],
  },
  // ----- беды -----
  {
    id: 'wolves', icon: '🐺', title: 'Волки рядом', weight: 3,
    text: () => 'Ночью выли у самой отары.',
    when: (s) => flock(s) >= 8,
    choices: [
      { label: 'Капкан (−4🪙)', why: need(4, '🪙', (s) => s.silver), apply: (s) => { s.silver -= 4; s.wolves = 0; if (chance(s, 0.5)) { s.silver += 8; return 'Попался волк! Шкура +8🪙'; } return 'Волки ушли.'; } },
      { label: 'Облава с соседями', why: need(12, '🤝', (s) => s.bedel), apply: (s) => { s.wolves = 0; s.mods.wolfFree = 1; s.bedel += 2; return 'Стаю разогнали. Этот сезон без волков.'; } },
      { label: 'Авось', apply: (s) => { s.wolves = Math.min(3, s.wolves + 2); return `Волков стало ${s.wolves}. Без дозора жди ночного набега.`; } },
    ],
  },
  {
    id: 'sick', icon: '🤒', title: 'Мор в соседнем ауле', weight: 1.5,
    text: () => 'Овцы там кашляют и падают.',
    when: (s) => s.sheep >= 20,
    choices: [
      {
        label: (s) => (s.flags.emshi !== undefined ? 'Свой емші (даром)' : 'Емші (−6🪙)'),
        why: (s) => (s.flags.emshi !== undefined ? null : need(6, '🪙', (x) => x.silver)(s)),
        apply: (s) => { if (s.flags.emshi === undefined) s.silver -= 6; return 'Окурили отару — обошлось.'; },
      },
      { label: 'Отделить больных (1 рука)', why: (s) => (s.used >= hands(s) ? 'нет рук' : null), apply: (s) => { s.used++; const n = lose(s, round(flock(s) * 0.04)); return `−${n}🐑`; } },
      { label: 'Пронесёт', apply: (s) => { if (chance(s, 0.5)) { const n = lose(s, round(flock(s) * 0.18)); return `Мор дошёл. −${n}🐑`; } return 'Пронесло.'; } },
    ],
  },
  {
    id: 'drought', icon: '☀️', title: 'Засуха', weight: 1.5,
    text: () => 'Трава выгорает. Отара худеет.',
    when: se(1),
    choices: [
      { label: 'Косить пораньше', apply: (s) => { s.hay += 10; s.mods.drought = 0.1; return '+10🌾, жир чуть меньше.'; } },
      { label: 'Терпеть', apply: (s) => { s.mods.drought = 0.2; s.grass = Math.max(0.6, s.grass - 0.15); return 'Жира меньше, сена меньше.'; } },
    ],
  },
  {
    id: 'ice', icon: '🧊', title: 'Гололёд перед окотом', weight: 1.5,
    text: () => 'Ягнята родятся на льду.',
    when: (s) => season(s) === 0 && s.sheep >= 6,
    choices: [
      { label: 'Загнать в кору', why: need(1, ' кора', (s) => s.qora), apply: () => 'В коре тепло — обошлось.' },
      { label: 'Греть ягнят в юрте (1 рука)', why: (s) => (s.used >= hands(s) ? 'нет рук' : null), apply: (s) => { s.used++; return 'Спасли почти всех.'; } },
      { label: 'Как будет', apply: (s) => { s.mods.ice = 0.2; return 'Ягнят будет меньше.'; } },
    ],
  },
  {
    id: 'fire', icon: '🔥', title: 'Степной пожар',
    text: () => 'Огонь идёт к стогам.',
    when: (s) => (season(s) === 1 || season(s) === 2) && s.hay >= 10,
    choices: [
      { label: 'Спасать сено (1 рука)', why: (s) => (s.used >= hands(s) ? 'нет рук' : null), apply: (s) => { s.used++; return 'Отстояли стога.'; } },
      { label: 'Спасать отару', apply: (s) => { const n = round(s.hay / 2); s.hay -= n; return `Сгорело ${n}🌾`; } },
    ],
  },
  {
    id: 'earlySnow', icon: '🌨', title: 'Ранний снег', weight: 1.5,
    text: () => 'Снег лёг рано. Сено дорожает.',
    when: se(2),
    choices: [
      { label: 'Купить у соседа (−8🪙 → +25🌾)', why: need(8, '🪙', (s) => s.silver), apply: (s) => { s.silver -= 8; s.hay += 25; return '+25🌾'; } },
      { label: 'Обойдусь', apply: (s) => { s.mods.hayUp = 3; return 'Сено на базаре +3🪙.'; } },
    ],
  },
  {
    id: 'bigPack', icon: '🐺', title: 'Стая из восьми волков', weight: 2,
    text: () => 'Зимой голодные волки смелеют.',
    when: (s) => season(s) === 3 && flock(s) >= 10,
    choices: [
      { label: 'Облава с родом', why: need(15, '🤝', (s) => s.bedel), apply: (s) => { s.mods.wolfFree = 1; s.silver += 10; return 'Шкуры +10🪙, волков нет.'; } },
      { label: 'Собаки справятся', why: need(2, '🐕', (s) => s.dogs), apply: (s) => { s.wolves = 1; return 'Собаки отогнали.'; } },
      { label: 'Будем ждать', apply: (s) => { s.wolves = 3; return 'Стая кружит у аула. Без дозора жди ночного набега.'; } },
    ],
  },
  // ----- удача и выбор -----
  {
    id: 'strayHorses', icon: '🐎', title: 'Чужие кони', once: true,
    text: () => 'К аулу прибились два коня без хозяина.',
    when: (s) => season(s) !== 3,
    choices: [
      { label: 'Найти хозяина', apply: (s) => { s.bedel += 5; s.flags.strayReturned = s.turn; return '+5🤝. Хозяин запомнит.'; } },
      { label: 'Оставить себе', apply: (s) => { s.horses += 2; s.flags.strayKept = s.turn; return '+2🐎'; } },
    ],
  },
  {
    id: 'strayOwner', icon: '😠', title: 'Хозяин коней', once: true, urgent: true,
    text: () => 'Хозяин тех коней нашёл их у тебя.',
    when: (s) => f(s, 'strayKept') && s.turn >= (s.flags.strayKept ?? 0) + 3,
    choices: [
      { label: 'Вернуть и откупиться (2🐎 +3🐑)', why: (s) => (s.horses < 2 ? 'нужно 2🐎' : null), apply: (s) => { s.horses -= 2; s.sheep = Math.max(0, s.sheep - 3); return 'Замяли.'; } },
      { label: 'Отпираться', apply: (s) => { s.bedel -= 12; return 'Слух пошёл по степи. −12🤝'; } },
    ],
  },
  {
    id: 'strayGift', icon: '🎁', title: 'Подарок', once: true, urgent: true,
    text: () => 'Хозяин тех коней прислал жеребёнка в благодарность.',
    when: (s) => f(s, 'strayReturned') && s.turn >= (s.flags.strayReturned ?? 0) + 3,
    choices: [{ label: 'Рахмет!', apply: (s) => { s.horses += 1; return '+1🐎'; } }],
  },
  {
    id: 'caravan', icon: '🐫', title: 'Караван из Бухары',
    text: () => 'Купцы встали у колодца, скупают шерсть.',
    when: (s) => season(s) === 1 || season(s) === 2,
    choices: [
      { label: 'Продать шерсть', why: need(10, '🐑', (s) => s.sheep), apply: (s) => { const n = round(s.sheep * 0.35); s.silver += n; return `+${n}🪙`; } },
      { label: 'Мимо', apply: () => 'Караван ушёл.' },
    ],
  },
  {
    id: 'berkut', icon: '🦅', title: 'Беркутчи', once: true,
    text: () => 'Старый беркутчи продаёт обученного птенца.',
    when: (s) => season(s) === 2 || season(s) === 3,
    choices: [
      { label: 'Купить (−15🪙)', why: need(15, '🪙', (s) => s.silver), apply: (s) => { s.silver -= 15; s.berkut = true; return 'Каждую зиму +10🪙 лисами.'; } },
      { label: 'Не нужно', apply: () => 'Ушёл к соседу.' },
    ],
  },
  {
    id: 'kinNeed', icon: '🙏', title: 'Брат в беде',
    text: () => 'Двоюродный брат разорился, просит 5 овец.',
    when: (s) => s.sheep >= 10,
    choices: [
      { label: 'Дать 5🐑', apply: (s) => { s.sheep -= 5; s.bedel += 6; s.flags.kinOwes = s.turn; return '+6🤝. Брат не забудет.'; } },
      { label: 'Отказать', apply: (s) => { s.bedel -= 3; return '−3🤝'; } },
    ],
  },
  {
    id: 'kinPays', icon: '🎁', title: 'Брат вернул долг', urgent: true, once: true,
    text: () => 'Брат встал на ноги и пригнал овец.',
    when: (s) => f(s, 'kinOwes') && s.turn >= (s.flags.kinOwes ?? 0) + 4,
    choices: [{ label: 'Рахмет!', apply: (s) => { s.sheep += 9; return '+9🐑'; } }],
  },
  {
    id: 'toi', icon: '🎉', title: 'Той у соседа',
    text: () => 'Зовут на свадьбу. Будет байга.',
    when: (s) => season(s) === 1 || season(s) === 2,
    choices: [
      {
        label: 'Выставить коня в байгу', why: need(1, '🐎', (s) => s.horses),
        apply: (s) => { if (chance(s, s.start === 'zhylqy' ? 0.5 : 0.3)) { s.silver += 20; s.bedel += 6; return 'Твой конь первый! +20🪙 +6🤝'; } return 'Не повезло.'; },
      },
      { label: 'С подарком (−2🐑)', why: need(2, '🐑', (s) => s.sheep), apply: (s) => { s.sheep -= 2; s.bedel += 4; return '+4🤝'; } },
      { label: 'Не ехать', apply: (s) => { s.bedel -= 1; return '−1🤝'; } },
    ],
  },
  {
    id: 'trader', icon: '💰', title: 'Перекупщик в ауле',
    text: () => 'Берёт овец прямо тут — по 6🪙.',
    when: (s) => s.sheep >= 15 && season(s) !== 3,
    choices: [
      { label: 'Продать 5🐑 (+30🪙)', apply: (s) => { s.sheep -= 5; s.silver += 30; return '+30🪙'; } },
      { label: 'Продать 10🐑 (+60🪙)', why: need(10, '🐑', (s) => s.sheep), apply: (s) => { s.sheep -= 10; s.silver += 60; return '+60🪙'; } },
      { label: 'Не продаю', apply: () => 'Уехал.' },
    ],
  },
  {
    id: 'runaway', icon: '🧑', title: 'Беглый жалшы',
    text: () => 'Просится работать за еду. Глаза бегают.',
    when: (s) => hands(s) < YURT[s.yurt].cap,
    choices: [
      { label: 'Взять', apply: (s) => { s.people.push({ name: 'беглый', role: 'kin' }); s.flags.runaway = s.turn; return '+1 рука даром.'; } },
      { label: 'Прогнать', apply: () => 'Ушёл.' },
    ],
  },
  {
    id: 'runawayThief', icon: '🏃', title: 'Беглый сбежал', urgent: true, once: true,
    text: () => 'Беглый ушёл ночью — и увёл овец.',
    when: (s) => f(s, 'runaway') && s.turn >= (s.flags.runaway ?? 0) + 2 && chance(s, 0.5),
    choices: [
      {
        label: 'Эх',
        apply: (s) => {
          const i = s.people.findIndex((p) => p.name === 'беглый');
          if (i >= 0) s.people.splice(i, 1);
          s.sheep = Math.max(0, s.sheep - 4);
          return '−1 рука, −4🐑';
        },
      },
    ],
  },
  {
    id: 'boom', icon: '📈', title: 'Купцы скупают овец',
    text: () => 'На базаре этой осенью овцы дорогие.',
    when: se(2),
    choices: [{ label: 'Учту', apply: (s) => { s.mods.boom = 1; return 'Овцы на базаре +1🪙.'; } }],
  },
  ...PATH_EVENTS,
];

function firstEvent(s: State): string {
  if (s.start === 'mirza') return 'debtStart';
  if (s.start === 'zhylqy') return 'thief';
  return 'saunOffer';
}

export function drawEvent(s: State): string | null {
  const ok = (e: Ev) => {
    if (e.once && f(s, 'ev_' + e.id)) return false;
    if (s.recent.includes(e.id)) return false;
    return e.when(s);
  };
  const urgent = EVENTS.find((e) => e.urgent && ok(e));
  if (urgent) return urgent.id;
  const pool = EVENTS.filter((e) => !e.urgent && ok(e));
  if (!pool.length) return null;
  const w = (e: Ev) => (typeof e.weight === 'function' ? e.weight(s) : e.weight ?? 1);
  const total = pool.reduce((a, e) => a + w(e), 0);
  let r = rnd(s) * total;
  for (const e of pool) {
    r -= w(e);
    if (r <= 0) return e.id;
  }
  return pool[pool.length - 1].id;
}

export const eventById = (id: string) => EVENTS.find((e) => e.id === id)!;

export function choose(s0: State, i: number): State {
  const s = structuredClone(s0);
  const e = eventById(s.event!);
  const c = e.choices[i];
  if (c.why?.(s)) return s0;
  s.eventResult = c.apply(s);
  note(s, `${tag(s)} | ${e.title}: «${choiceLabel(s0, c)}» → ${s.eventResult}`);
  s.flags['ev_' + e.id] = s.turn;
  s.recent = [e.id, ...s.recent].slice(0, 4);
  s.bedel = Math.max(0, s.bedel);
  return s;
}

export function toAct(s0: State): State {
  const s = structuredClone(s0);
  s.event = null;
  s.eventResult = null;
  s.phase = 'act';
  return s;
}

/** подходит ли сохранение к этой версии прототипа */
export function isSave(x: unknown): x is State {
  if (!x || typeof x !== 'object') return false;
  const s = x as Partial<State>;
  return typeof s.turn === 'number' && Array.isArray(s.people) && !!s.phase && !!s.paths && !!s.rel && Array.isArray(s.bets);
}

// ---------- весенние траты овцами ----------
/** сколько ягнят унесёт дело: весной ягнята считаются от овец, что остались после дел */
export function lambCost(s: State, id: string): number {
  if (season(s) !== 0) return 0;
  const t = doAct(s, id);
  return t === s ? 0 : Math.max(0, lambsExpected(s) - lambsExpected(t));
}
/** то же для выбора в событии */
export function choiceLambCost(s: State, i: number): number {
  if (season(s) !== 0 || !s.event) return 0;
  const t = choose(s, i);
  return t === s ? 0 : Math.max(0, lambsExpected(s) - lambsExpected(t));
}
