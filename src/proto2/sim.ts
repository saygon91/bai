/**
 * Прототип 2: «кочевой год как участок Turmoil».
 * Год = уровень: торг у бия за зимовку → лето (кто пасёт, кто на промысле) → осень (когда сниматься, базар) → зима (чем кормить) → разбор «откуда прибыль» → ярмарка.
 *
 * Главная ось — корм на зиму. Сытая овца почти не гибнет и весной даёт ягнёнка; голодная гибнет часто и ягнится плохо.
 * Корм дают: трава зимовки, сено с базара, кони (тебеневка — ведут овец к траве под снегом).
 * Без своей зимовки травы нет вовсе — только кони и сено. Поэтому зимовка нужна с первого года, а с ростом отары нужна всё бо́льшая.
 * Ставка у бия — ягнята весной: ценность и цена в одной единице, отара не тает до зимы.
 * Проба: Math.random, без тестов.
 */

export type StartId = 'kedei' | 'rod' | 'zhylqy' | 'saudager';
export type Phase = 'start' | 'auction' | 'summer' | 'autumn' | 'bazaar' | 'winter' | 'report' | 'fair' | 'end';
export type Animal = 'sheep' | 'horse' | 'camel';

export interface Start {
  id: StartId;
  title: string;
  rule: string;
  weak: string;
  sheep: number;
  horses: number;
  camels: number;
  silver: number;
  bedel: number;
}

export const STARTS: Start[] = [
  { id: 'kedei', title: 'Кедей-подпасок', rule: 'Соседи жалеют тебя и уступают на торге. Зимой можешь уйти в город на заработки.', weak: 'Ни коня, ни верблюда', sheep: 20, horses: 0, camels: 0, silver: 12, bedel: 5 },
  { id: 'rod', title: 'Сын обедневшего рода', rule: 'Бий помнит твоего отца: ставки обходятся на треть дешевле. Уважение за той — вдвое.', weak: 'Один конь, серебра почти нет', sheep: 25, horses: 1, camels: 0, silver: 5, bedel: 15 },
  { id: 'zhylqy', title: 'Жылқышы', rule: 'Твои кони ведут на тебеневку в полтора раза больше овец — табун почти заменяет зимовку. Кони на базаре дороже на треть.', weak: 'Овец мало — приплод медленный', sheep: 12, horses: 4, camels: 0, silver: 5, bedel: 8 },
  { id: 'saudager', title: 'Саудагер с верблюдом', rule: 'Видишь цены всех базаров заранее и продаёшь на четверть дороже. Платишь бию серебром — 4 за ягнёнка. Верблюд открывает дальние зимовки и Ташкент.', weak: 'Мало маток, нет коней', sheep: 24, horses: 0, camels: 1, silver: 30, bedel: 8 },
];

/** Роль каждого скота — показывается игроку. */
export const ANIMALS: Record<Animal, { name: string; icon: string; role: string }> = {
  sheep: { name: 'Овцы', icon: '🐑', role: 'Главный приплод: сытая матка весной приносит ягнёнка. Зимой без корма гибнут.' },
  horse: { name: 'Кони', icon: '🐎', role: 'Тебеневка: зимой пробивают снег копытами и ведут к траве 6 овец каждый — даже в жұт. Жеребятся медленно.' },
  camel: { name: 'Верблюды', icon: '🐫', role: 'Везут юрту и скарб: без верблюда не дойти до дальней зимовки и до Ташкента.' },
};

export interface Lot {
  id: string;
  name: string;
  /** сколько овец прокормит трава зимой — правда */
  cap: number;
  capLo: number;
  capHi: number;
  /** слух о траве до разведки — по нему судят соседи */
  rumorLo: number;
  rumorHi: number;
  shelter: 0 | 1 | 2;
  shelterKnown: boolean;
  wolves: boolean;
  wolvesKnown: boolean;
  /** дальняя — нужен верблюд */
  far: boolean;
  scouted: string[];
  /** текущая ставка (ягнят весной) и кто ведёт */
  price: number;
  leader: 'me' | number | null;
}

export interface Rival {
  name: string;
  sheep: number;
  horses: number;
  camels: number;
  silver: number;
  bedel: number;
  /** зимовка этого года */
  qystau: string | null;
  qcap: number;
  qshelter: number;
  pledge: number;
  /** что случилось с ним за год */
  note: string;
}

export interface Line {
  label: string;
  value: number;
}

export interface Bazaar {
  id: string;
  name: string;
  far: boolean;
  price: Record<Animal, number>;
}

export interface State {
  year: number;
  phase: Phase;
  start: StartId | null;
  sheep: number;
  horses: number;
  camels: number;
  silver: number;
  bedel: number;
  hay: number;
  hayBought: number;
  /** свои руки в семье */
  family: number;
  /** сколько человек пасут летом (сверх семьи — наёмные) */
  herders: number;
  fat: number;
  upgrades: string[];
  lots: Lot[];
  rivals: Rival[];
  auctionLog: string[];
  qystau: Lot | null;
  /** сколько ягнят обещано бию весной */
  pledge: number;
  bazaars: Bazaar[];
  bazaar: string | null;
  traded: Record<Animal, number>;
  tradeSilver: number;
  tradeValue: number;
  fatBonus: number;
  ledger: Line[];
  log: string[];
  /** приметы: ранняя ли осень (0 тёплая, 1 обычная, 2 ранняя), риск жұта */
  autumnOmen: 0 | 1 | 2;
  zhutOmen: number;
  history: { year: number; value: number; bedel: number }[];
  ruined: boolean;
}

export const YEARS = 8;
export const SHEEP_PER_HAND = 50;
export const VALUE: Record<Animal, number> = { sheep: 1, horse: 6, camel: 8 };
export const BAI = { wealth: 500, bedel: 80 };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const irnd = (a: number, b: number) => Math.floor(rnd(a, b + 1));
const pick = <T>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

/** Серебро в пересчёте на овец: овца на базаре стоит около 5. */
export const SILVER_PER_SHEEP = 5;
export const sv = (silver: number) => Math.round(silver / SILVER_PER_SHEEP);
export const value = (s: Pick<State, 'sheep' | 'horses' | 'camels' | 'silver'>) => s.sheep + s.horses * 6 + s.camels * 8 + sv(s.silver);

// ——— зимняя модель: одна на игрока и соседей ———
export const HORSE_LEAD = 6;
/** ягнят на голову к весне: в отаре не только матки */
export const LAMB_FED = 0.8;
export const LAMB_HUNGRY = 0.25;
/** Общий выпас у аула — прокормит немного овец и без зимовки. */
export const COMMON = 10;
const RIVAL_K = 0.65;
/** ожидаемая вероятность жұта для прикидок на торге */
const ZHUT_GUESS = 0.25;

export interface Feed {
  sheep: number;
  horses: number;
  start: StartId | null;
  cap: number;
  shelter: number;
  hay: number;
  wolves: boolean;
  dogs: boolean;
  qora: boolean;
  fat: number;
}

export interface WinterResult {
  fed: number;
  hungry: number;
  lost: number;
  wolves: number;
  survivors: number;
  lambs: number;
}

export const horseLead = (horses: number, start: StartId | null) => Math.round(horses * HORSE_LEAD * (start === 'zhylqy' ? 1.5 : 1));

/** Корм на зиму в головах овец: трава (в жұт под коркой льда — меньше), сено, тебеневка. */
export function feedOf(f: Feed, zhut: boolean): { grass: number; hay: number; lead: number; total: number } {
  const grass = Math.round(zhut ? f.cap * (0.35 + 0.15 * f.shelter) : f.cap);
  const lead = Math.round(horseLead(f.horses, f.start) * (zhut ? 0.8 : 1));
  return { grass, hay: f.hay, lead, total: grass + f.hay + lead };
}

/** Честный расчёт зимы — его видит игрок и по нему живут соседи. */
export function winterResult(f: Feed, zhut: boolean): WinterResult {
  const feed = feedOf(f, zhut).total;
  const fed = Math.min(f.sheep, feed);
  const hungry = f.sheep - fed;
  const q = f.qora ? 0.6 : 1;
  const fedRate = (zhut ? 0.1 : 0.03) * (1 - 0.15 * f.shelter) * q;
  const hungryRate = (zhut ? 0.6 : 0.25) * (1 - 0.1 * f.shelter) * q;
  const lostFed = fed * fedRate;
  const lostHungry = hungry * hungryRate;
  const lost = Math.round(lostFed + lostHungry);
  const after = f.sheep - lost;
  const wolves = f.wolves ? Math.round(after * (f.dogs ? 0.02 : 0.1)) : 0;
  const survivors = Math.max(0, after - wolves);
  const share = after ? survivors / after : 0;
  // сытая матка — ягнёнок, голодная — редко
  const lambs = Math.round(((fed - lostFed) * LAMB_FED + (hungry - lostHungry) * LAMB_HUNGRY) * share * f.fat);
  return { fed, hungry, lost, wolves, survivors, lambs };
}

/** Итог зимы в овцах к весне (выжившие + ягнята): обычная зима и жұт. */
export function springSheep(f: Feed): { normal: number; zhut: number; expected: number } {
  const n = winterResult(f, false);
  const z = winterResult(f, true);
  const normal = n.survivors + n.lambs;
  const zhut = z.survivors + z.lambs;
  return { normal, zhut, expected: Math.round(normal * (1 - ZHUT_GUESS) + zhut * ZHUT_GUESS) };
}

function myFeed(s: State, over: Partial<Feed> = {}): Feed {
  const q = s.qystau;
  return {
    sheep: s.sheep,
    horses: s.horses,
    start: s.start,
    cap: q ? q.cap : COMMON,
    shelter: q ? q.shelter : 0,
    hay: s.hay,
    wolves: q ? q.wolves : false,
    dogs: s.upgrades.includes('dogs'),
    qora: s.upgrades.includes('qora'),
    fat: s.fat,
    ...over,
  };
}

function rivalFeed(r: Rival, cap: number, shelter: number): Feed {
  return { sheep: r.sheep, horses: r.horses, start: null, cap: cap || COMMON, shelter, hay: 0, wolves: false, dogs: false, qora: false, fat: 0.85 };
}

// ——— начало ———
const LOT_NAMES = ['Қамысты сай', 'Ақсу бойы', 'Тасқора', 'Құмтөбе', 'Ескі қыстау', 'Жалпақ сай', 'Бөрілі', 'Ақтоғай', 'Қарасай', 'Тереңсай'];
/** малая ближняя, большая ближняя, огромная дальняя */
const LOT_TIERS = [
  { base: 35, far: false },
  { base: 90, far: false },
  { base: 160, far: true },
];

function makeLots(year: number): Lot[] {
  const names = [...LOT_NAMES].sort(() => Math.random() - 0.5).slice(0, LOT_TIERS.length);
  const grow = 1 + 0.25 * (year - 1);
  return LOT_TIERS.map((t, i) => {
    const cap = Math.round(t.base * rnd(0.7, 1.3) * grow);
    const spread = Math.round(cap * rnd(0.6, 0.9));
    const lo = Math.max(5, cap - Math.round(spread * Math.random()));
    return {
      id: `${year}-${i}`,
      name: names[i],
      cap,
      capLo: lo,
      capHi: lo + spread,
      rumorLo: lo,
      rumorHi: lo + spread,
      shelter: pick([0, 1, 1, 2] as const),
      shelterKnown: false,
      wolves: Math.random() < 0.3,
      wolvesKnown: false,
      far: t.far,
      scouted: [],
      price: 0,
      leader: null,
    };
  });
}

function makeBazaars(): Bazaar[] {
  return [
    { id: 'otyrar', name: 'Отырар', far: false, price: { sheep: irnd(3, 5), horse: irnd(18, 26), camel: irnd(28, 36) } },
    { id: 'turkestan', name: 'Туркестан', far: false, price: { sheep: irnd(3, 6), horse: irnd(20, 28), camel: irnd(26, 34) } },
    { id: 'tashkent', name: 'Ташкент (дальний)', far: true, price: { sheep: irnd(6, 9), horse: irnd(28, 38), camel: irnd(30, 40) } },
  ];
}

export function newGame(): State {
  return {
    year: 1,
    phase: 'start',
    start: null,
    sheep: 0,
    horses: 0,
    camels: 0,
    silver: 0,
    bedel: 0,
    hay: 0,
    hayBought: 0,
    family: 2,
    herders: 1,
    fat: 1,
    upgrades: [],
    lots: [],
    rivals: [
      { name: 'аул Есіма', sheep: 90, horses: 6, camels: 1, silver: 30, bedel: 30, qystau: null, qcap: 0, qshelter: 0, pledge: 0, note: '' },
      { name: 'аул Жарылқапа', sheep: 55, horses: 3, camels: 0, silver: 15, bedel: 15, qystau: null, qcap: 0, qshelter: 0, pledge: 0, note: '' },
      { name: 'аул Тілеу', sheep: 28, horses: 1, camels: 0, silver: 8, bedel: 8, qystau: null, qcap: 0, qshelter: 0, pledge: 0, note: '' },
    ],
    auctionLog: [],
    qystau: null,
    pledge: 0,
    bazaars: makeBazaars(),
    bazaar: null,
    traded: { sheep: 0, horse: 0, camel: 0 },
    tradeSilver: 0,
    tradeValue: 0,
    fatBonus: 0,
    ledger: [],
    log: [],
    autumnOmen: 1,
    zhutOmen: 0.25,
    history: [],
    ruined: false,
  };
}

export function chooseStart(s: State, id: StartId): State {
  const st = STARTS.find((x) => x.id === id)!;
  return beginYear({ ...s, start: id, sheep: st.sheep, horses: st.horses, camels: st.camels, silver: st.silver, bedel: st.bedel });
}

/** Весна: новые зимовки на торг, приметы года. */
function beginYear(s: State): State {
  let next: State = {
    ...s,
    phase: 'auction',
    lots: makeLots(s.year),
    auctionLog: [],
    qystau: null,
    pledge: 0,
    bazaars: makeBazaars(),
    bazaar: null,
    traded: { sheep: 0, horse: 0, camel: 0 },
    tradeSilver: 0,
    tradeValue: 0,
    fatBonus: 0,
    hay: 0,
    hayBought: 0,
    fat: 1,
    ledger: [],
    log: [],
    autumnOmen: pick([0, 1, 1, 2] as const),
    zhutOmen: pick([0.1, 0.2, 0.25, 0.35, 0.5]),
  };
  if (next.upgrades.includes('elder')) next = { ...next, lots: next.lots.map((l) => ({ ...l, wolvesKnown: true, shelterKnown: true })) };
  next = { ...next, rivals: next.rivals.map((r) => ({ ...r, qystau: null, qcap: 0, qshelter: 0, pledge: 0 })) };
  return { ...next, lots: settle(next, next.lots.map((l) => ({ ...l })), []) };
}

// ——— разведка ———
export const SCOUTS = [
  { id: 'boy', title: 'Подпасок', cost: 2, unit: 'овцы', short: 'сузит вилку травы' },
  { id: 'elder', title: 'Аксакал', cost: 3, unit: 'овцы', short: 'волки и укрытие' },
  { id: 'guide', title: 'Жолбасшы', cost: 10, unit: 'серебра', short: 'узнает всё точно' },
] as const;
export type ScoutId = (typeof SCOUTS)[number]['id'];

export function scout(s: State, lotIdx: number, kind: ScoutId): State {
  const lots = s.lots.map((l) => ({ ...l }));
  const l = lots[lotIdx];
  const sc = SCOUTS.find((x) => x.id === kind)!;
  if (l.scouted.includes(kind) || l.scouted.includes('guide')) return s;
  if (kind === 'guide' ? s.silver < sc.cost : s.sheep < sc.cost + 5) return s;
  l.scouted = [...l.scouted, kind];
  if (kind === 'boy') {
    const half = Math.max(3, Math.round((l.capHi - l.capLo) / 5));
    l.capLo = Math.max(l.capLo, l.cap - half);
    l.capHi = Math.min(l.capHi, l.cap + half);
  } else if (kind === 'elder') {
    l.wolvesKnown = l.shelterKnown = true;
  } else {
    l.capLo = l.capHi = l.cap;
    l.wolvesKnown = l.shelterKnown = true;
  }
  return {
    ...s,
    lots,
    sheep: kind === 'guide' ? s.sheep : s.sheep - sc.cost,
    silver: kind === 'guide' ? s.silver - sc.cost : s.silver,
    ledger: [...s.ledger, { label: `Разведка: ${sc.title.toLowerCase()} («${l.name}»)`, value: kind === 'guide' ? -sv(sc.cost) : -sc.cost }],
  };
}

// ——— торг у бия ———
export const BID_STEP = 2;
export const discount = (s: Pick<State, 'start'>) => (s.start === 'rod' ? 0.67 : 1);
export const pledgeCost = (s: Pick<State, 'start'>, price: number) => Math.ceil(price * discount(s));

export function canReach(s: Pick<State, 'camels'>, l: Lot): boolean {
  return !l.far || s.camels > 0;
}

/** Что известно о зимовке без разведки: середина вилки, среднее укрытие, волки — как повезёт. */
function guessLot(l: Lot): { cap: number; shelter: number; wolves: number } {
  return { cap: Math.round((l.capLo + l.capHi) / 2), shelter: l.shelterKnown ? l.shelter : 1, wolves: l.wolvesKnown ? (l.wolves ? 1 : 0) : 0.3 };
}

/** На сколько овец к весне больше с этой зимовкой, чем без неё (по тому, что известно). */
export function gainFrom(s: State, l: Lot): { with: number; without: number; gain: number } {
  const g = guessLot(l);
  const base = myFeed(s, { cap: COMMON, shelter: 0, wolves: false, hay: 0, fat: 1 });
  const without = springSheep(base).expected;
  const clean = springSheep({ ...base, cap: g.cap, shelter: g.shelter }).expected;
  const wolfy = springSheep({ ...base, cap: g.cap, shelter: g.shelter, wolves: true }).expected;
  const withQ = Math.round(clean * (1 - g.wolves) + wolfy * g.wolves);
  return { with: withQ, without, gain: Math.max(0, withQ - without) };
}

/** До какой ставки зимовка тебе выгодна (ставка — ягнята, которые отдашь бию). */
export function worthToMe(s: State, l: Lot): number {
  return Math.floor(gainFrom(s, l).gain / discount(s));
}

/** Сколько ягнят ты вообще можешь пообещать бию. */
export function myBudget(s: State): number {
  return Math.floor(s.sheep * 0.8 / discount(s)) + (s.start === 'saudager' ? Math.floor(s.silver / SILVER_PER_LAMB) : 0);
}

/** Саудагер платит бию серебром: столько-то за ягнёнка. */
export const SILVER_PER_LAMB = 4;

export function rivalBudget(r: Rival): number {
  return Math.floor(r.sheep * 0.5);
}

/** Сколько соседу дала бы зимовка: та же прикидка, что у тебя, но по слухам — твоя разведка ему не известна. */
function rivalRaw(s: State, ri: number, l: Lot): number {
  const r = s.rivals[ri];
  if (l.far && r.camels < 1) return 0;
  const cap = Math.round((l.rumorLo + l.rumorHi) / 2);
  const without = springSheep(rivalFeed(r, 0, 0)).expected;
  const withQ = springSheep(rivalFeed(r, cap, 1)).expected - Math.round(r.sheep * 0.03);
  const pity = s.start === 'kedei' ? 0.75 : 1;
  return Math.max(0, Math.round((withQ - without) * RIVAL_K * pity));
}

/** До какой ставки сосед дойдёт: осторожен и не обещает больше половины отары. */
export function rivalValue(s: State, ri: number, l: Lot): number {
  return Math.min(rivalBudget(s.rivals[ri]), rivalRaw(s, ri, l));
}

export function rivalMood(s: State, l: Lot): { name: string; mood: string }[] {
  return s.rivals.map((r, i) => {
    if (l.far && r.camels < 1) return { name: r.name, mood: 'нет верблюда' };
    if (l.leader === i) return { name: r.name, mood: 'ведёт здесь' };
    const other = s.lots.find((o) => o !== l && o.leader === i);
    const v = rivalValue(s, i, l);
    const room = v - l.price;
    const mood = room < BID_STEP ? 'уже не потянет' : room > 12 ? 'очень хочет' : room > 5 ? 'хочет' : 'колеблется';
    return { name: r.name, mood: other ? `ведёт на «${other.name}», здесь ${mood}` : mood };
  });
}

const even = (n: number) => n + (n % 2);

/**
 * Соседи без зимовки ищут, куда поставить. Между собой торгуются «до упора»: зимовку берёт тот, кому она дороже,
 * по цене чуть выше второго. Твою ставку перебивают шагом, если им по карману.
 */
function settle(s: State, lots: Lot[], log: string[]): Lot[] {
  const tried = new Set<string>();
  for (let guard = 0; guard < 30; guard++) {
    const free = s.rivals.map((_, i) => i).filter((i) => !lots.some((l) => l.leader === i));
    let moved = false;
    for (const i of free.sort((a, b) => s.rivals[b].sheep - s.rivals[a].sheep)) {
      const options = lots
        .map((l, li) => ({ l, li, v: rivalValue(s, i, l), raw: rivalRaw(s, i, l) }))
        .filter((x) => !tried.has(`${i}:${x.li}`))
        .map((x) => {
          const need = x.l.leader === null ? even(Math.max(BID_STEP, x.l.price, Math.round(x.v * 0.3))) : x.l.price + BID_STEP;
          return { ...x, need };
        })
        .filter((x) => x.v >= x.need)
        // богатый сосед тянется к большой зимовке, даже если на малую хватило бы
        .sort((a, b) => b.raw - b.need - (a.raw - a.need));
      const t = options[0];
      if (!t) continue;
      tried.add(`${i}:${t.li}`);
      const l = t.l;
      const r = s.rivals[i];
      if (l.leader === null) {
        l.price = t.need;
        l.leader = i;
      } else if (l.leader === 'me') {
        l.price = t.need;
        l.leader = i;
        log.push(`${r.name} перебил тебя на «${l.name}»: ${l.price}`);
      } else {
        const j = l.leader;
        const vj = rivalValue(s, j, l);
        if (t.v > vj) {
          l.price = Math.min(t.v, even(vj + BID_STEP));
          l.leader = i;
          log.push(`${r.name} перебил ${s.rivals[j].name} на «${l.name}»: ${l.price}`);
        } else {
          l.price = Math.max(l.price, Math.min(vj, even(t.v + BID_STEP)));
          log.push(`${r.name} поднял цену на «${l.name}» до ${l.price}, но ${s.rivals[j].name} удержал`);
          continue;
        }
      }
      moved = true;
    }
    if (!moved) break;
  }
  return lots;
}

export function bid(s: State, lotIdx: number): State {
  const lots = s.lots.map((l) => ({ ...l }));
  const l = lots[lotIdx];
  if (!canReach(s, l) || l.leader === 'me') return s;
  const price = l.leader === null ? Math.max(BID_STEP, l.price) : l.price + BID_STEP;
  if (price > myBudget(s)) return s;
  const log = [...s.auctionLog];
  // свою ставку можно держать только на одной зимовке
  for (const other of lots) if (other !== l && other.leader === 'me') other.leader = null;
  const displaced = typeof l.leader === 'number' ? l.leader : null;
  l.price = price;
  l.leader = 'me';
  if (displaced !== null && rivalValue(s, displaced, l) >= price + BID_STEP) {
    l.price = price + BID_STEP;
    l.leader = displaced;
    log.push(`«${l.name}»: ты ${price} → ${s.rivals[displaced].name} ${price + BID_STEP}`);
  } else {
    log.push(displaced !== null ? `«${l.name}»: ты ${price} — ${s.rivals[displaced].name} уступил` : `«${l.name}»: ты ${price}`);
  }
  return { ...s, lots: settle(s, lots, log), auctionLog: log };
}

/** Бий завершает сход: зимовки достаются тем, кто ведёт. Плата — ягнятами весной. */
export function closeAuction(s: State): State {
  const won = s.lots.find((l) => l.leader === 'me') ?? null;
  const rivals = s.rivals.map((r, i) => {
    const lot = s.lots.find((l) => l.leader === i);
    return lot ? { ...r, qystau: lot.name, qcap: lot.cap, qshelter: lot.shelter, pledge: lot.price } : { ...r, qystau: null, qcap: 0, qshelter: 0, pledge: 0 };
  });
  let pledge = won ? pledgeCost(s, won.price) : 0;
  let silver = s.silver;
  const ledger = [...s.ledger];
  if (won && s.start === 'saudager') {
    const byCoin = Math.min(pledge, Math.floor(silver / SILVER_PER_LAMB));
    silver -= byCoin * SILVER_PER_LAMB;
    pledge -= byCoin;
    if (byCoin) ledger.push({ label: `Бию серебром: ${byCoin * SILVER_PER_LAMB} вместо ${byCoin} ягнят`, value: -sv(byCoin * SILVER_PER_LAMB) });
  }
  return { ...s, qystau: won, pledge, silver, ledger, rivals, phase: 'summer', herders: handsNeeded(s) };
}

// ——— лето ———
export function handsNeeded(s: Pick<State, 'sheep' | 'horses' | 'camels'>): number {
  return Math.max(1, Math.ceil((s.sheep + s.horses * 3 + s.camels * 3) / SHEEP_PER_HAND));
}
export const HIRE_COST = 4;
export const craftPay = (s: Pick<State, 'year'>) => 6 + s.year;

export function setHerders(s: State, n: number): State {
  return { ...s, herders: Math.max(0, Math.min(s.family + 6, n)) };
}

export function summerPlan(s: State): { need: number; hired: number; hireCost: number; crafters: number; craft: number; wool: number; fat: number; stray: number } {
  const need = handsNeeded(s);
  const hired = Math.max(0, s.herders - s.family);
  const crafters = Math.max(0, s.family - s.herders);
  const short = Math.max(0, need - s.herders);
  const fat = short ? 0.75 : 1 + Math.min(0.2, 0.1 * (s.herders - need));
  const stray = Math.round(Math.min(s.sheep, short * SHEEP_PER_HAND) * 0.2);
  const wool = Math.round(s.sheep * 0.3 * (s.upgrades.includes('loom') ? 2 : 1));
  return { need, hired, hireCost: hired * HIRE_COST, crafters, craft: crafters * craftPay(s), wool, fat, stray };
}

export function endSummer(s: State): State {
  const p = summerPlan(s);
  if (s.silver + p.wool + p.craft < p.hireCost) return s;
  const ledger = [...s.ledger];
  if (p.hired) ledger.push({ label: `Наёмные пастухи (${p.hired})`, value: -sv(p.hireCost) });
  if (p.stray) ledger.push({ label: `Не хватило пастухов — ${p.stray} овец разбрелись`, value: -p.stray });
  if (p.fat > 1) ledger.push({ label: `Лишний пастух — скот нагулял жир (ягнят больше)`, value: 0 });
  ledger.push({ label: `Шерсть и курт: +${p.wool} серебра`, value: sv(p.wool) });
  if (p.craft) ledger.push({ label: `Промысел (${p.crafters} чел.): +${p.craft} серебра`, value: sv(p.craft) });
  return { ...s, sheep: s.sheep - p.stray, silver: s.silver + p.wool + p.craft - p.hireCost, ledger, fat: p.fat, phase: 'autumn' };
}

// ——— осень ———
export const OMEN_TEXT = ['Осень тёплая, гуси не спешат на юг', 'Осень как осень', 'Рано лёг иней — зима торопится'];
const OMEN_RISK = [
  [0, 0.05, 0.15],
  [0, 0.15, 0.35],
  [0, 0.3, 0.65],
];
export const LEAVE = [
  { weeks: 0, title: 'Сниматься сразу', fat: 0 },
  { weeks: 2, title: 'Постоять ещё 2 недели', fat: 0.1 },
  { weeks: 4, title: 'Постоять месяц', fat: 0.2 },
];
export const SNOW = { loss: 0.15, fat: 0.25 };

export function leaveRisk(s: State, idx: number): number {
  return OMEN_RISK[s.autumnOmen][idx];
}

/** Что даст каждый вариант: овец к весне (обычная зима) без снега и если снег застанет. */
export function leaveOutlook(s: State, idx: number): { calm: number; snow: number; risk: number; expected: number } {
  const o = LEAVE[idx];
  const calm = springSheep(myFeed(s, { fat: s.fat + o.fat })).normal;
  const lost = Math.round(s.sheep * SNOW.loss);
  const snow = springSheep(myFeed(s, { sheep: s.sheep - lost, fat: s.fat + o.fat - SNOW.fat })).normal;
  const risk = leaveRisk(s, idx);
  return { calm, snow, risk, expected: Math.round(calm * (1 - risk) + snow * risk) };
}

export function leave(s: State, idx: number): State {
  const o = LEAVE[idx];
  const ledger = [...s.ledger];
  let sheep = s.sheep;
  let fat = s.fat + o.fat;
  if (Math.random() < leaveRisk(s, idx)) {
    const lost = Math.round(sheep * SNOW.loss);
    sheep -= lost;
    fat -= SNOW.fat;
    ledger.push({ label: 'Ранний снег на перегоне: овцы пали и отощали', value: -lost });
  } else if (o.fat) ledger.push({ label: `Нагул ${o.weeks} нед. — скот жирнее`, value: 0 });
  return { ...s, sheep, fat, ledger, phase: 'bazaar', bazaar: null };
}

// ——— базар ———
export function canSeePrices(s: State): boolean {
  return s.start === 'saudager' || s.upgrades.includes('scribe');
}

/** Цена продажи: от жирности, падает от твоих продаж. */
export function sellPrice(s: State, b: Bazaar, a: Animal): number {
  const sold = Math.max(0, s.traded[a]);
  const drop = a === 'sheep' ? Math.floor(sold / 6) : sold * 2;
  let p = b.price[a] * (a === 'sheep' ? Math.min(1.3, s.fat) : 1) - drop;
  if (s.start === 'zhylqy' && a === 'horse') p *= 1.33;
  if (s.start === 'saudager') p *= 1.25;
  return Math.max(1, Math.round(p));
}

/** Цена покупки: дороже продажи на треть, растёт от твоих покупок. */
export function buyPrice(s: State, b: Bazaar, a: Animal): number {
  const bought = Math.max(0, -s.traded[a]);
  const rise = a === 'sheep' ? Math.floor(bought / 6) : bought * 2;
  return Math.round(b.price[a] * 1.3 + rise);
}

export function goBazaar(s: State, id: string): State {
  const b = s.bazaars.find((x) => x.id === id)!;
  if (b.far && s.camels < 1) return s;
  let ledger = s.ledger;
  let sheep = s.sheep;
  if (b.far) {
    const lost = Math.round(sheep * 0.04);
    sheep -= lost;
    ledger = [...ledger, { label: 'Дальний перегон — потери в пути', value: -lost }];
  }
  return { ...s, bazaar: id, sheep, ledger };
}

const herdKey: Record<Animal, 'sheep' | 'horses' | 'camels'> = { sheep: 'sheep', horse: 'horses', camel: 'camels' };

export function sell(s: State, a: Animal, n: number): State {
  const b = s.bazaars.find((x) => x.id === s.bazaar)!;
  let st = s;
  for (let i = 0; i < n; i++) {
    if (st[herdKey[a]] <= (a === 'sheep' ? 5 : 0)) break;
    const p = sellPrice(st, b, a);
    const lean = a === 'sheep' ? sellPrice({ ...st, fat: 1 }, b, a) : p;
    st = { ...st, fatBonus: st.fatBonus + Math.max(0, p - lean), [herdKey[a]]: st[herdKey[a]] - 1, silver: st.silver + p, traded: { ...st.traded, [a]: st.traded[a] + 1 }, tradeSilver: st.tradeSilver + p, tradeValue: st.tradeValue + VALUE[a] };
  }
  return st;
}

export function buy(s: State, a: Animal, n: number): State {
  const b = s.bazaars.find((x) => x.id === s.bazaar)!;
  let st = s;
  for (let i = 0; i < n; i++) {
    const p = buyPrice(st, b, a);
    if (st.silver < p) break;
    st = { ...st, [herdKey[a]]: st[herdKey[a]] + 1, silver: st.silver - p, traded: { ...st.traded, [a]: st.traded[a] - 1 }, tradeSilver: st.tradeSilver - p, tradeValue: st.tradeValue - VALUE[a] };
  }
  return st;
}

/** Сено: вязанка кормит 10 овец всю зиму, и в жұт тоже. Чем больше скупаешь, тем дороже. */
export const HAY_PACK = 10;
export const hayPrice = (s: Pick<State, 'hayBought'>) => 6 + s.hayBought * 2;
export function buyHay(s: State): State {
  const p = hayPrice(s);
  if (s.silver < p) return s;
  return { ...s, hay: s.hay + HAY_PACK, hayBought: s.hayBought + 1, silver: s.silver - p };
}

export function endBazaar(s: State): State {
  const ledger = [...s.ledger];
  if (s.tradeSilver || s.tradeValue) {
    const sold = (Object.keys(s.traded) as Animal[]).filter((a) => s.traded[a] > 0).map((a) => `${ANIMALS[a].icon}${s.traded[a]}`);
    const bought = (Object.keys(s.traded) as Animal[]).filter((a) => s.traded[a] < 0).map((a) => `${ANIMALS[a].icon}${-s.traded[a]}`);
    const parts = [sold.length ? `продал ${sold.join(' ')}` : '', bought.length ? `купил ${bought.join(' ')}` : ''].filter(Boolean).join(', ');
    ledger.push({ label: `Базар: ${parts} (${s.tradeSilver >= 0 ? '+' : ''}${s.tradeSilver} серебра)`, value: sv(s.tradeSilver) - s.tradeValue });
  }
  if (s.fatBonus > 0) ledger.push({ label: `Нагул: жирные овцы принесли +${s.fatBonus} серебра сверх обычной цены`, value: sv(s.fatBonus) });
  if (s.hayBought) ledger.push({ label: `Сено: ${s.hay} овец на корме`, value: 0 });
  return { ...s, ledger, phase: 'winter' };
}

// ——— зима ———
export type WinterPlan = 'stay' | 'sogym' | 'saun' | 'work';

export interface WinterOption {
  id: WinterPlan;
  /** сколько овец забить или отдать */
  n: number;
  title: string;
  text: string;
  /** овец к весне: обычная зима / жұт */
  normal: number;
  zhut: number;
  silver: number;
  ok: boolean;
  reason?: string;
}

export const SOGYM_PRICE = 3;

export function hungryNow(s: State): { normal: number; zhut: number } {
  const f = myFeed(s);
  return { normal: winterResult(f, false).hungry, zhut: winterResult(f, true).hungry };
}

/** Сосед с лишним кормом, который возьмёт твоих голодных овец за треть. */
export function saunHost(s: State): { ri: number; room: number } | null {
  let best: { ri: number; room: number } | null = null;
  s.rivals.forEach((r, ri) => {
    const room = feedOf(rivalFeed(r, r.qcap, r.qshelter), false).total - r.sheep;
    if (room > 0 && (!best || room > best.room)) best = { ri, room };
  });
  return best;
}

function saunDeal(s: State, want: number): { ri: number; n: number; keep: number } | null {
  const host = saunHost(s);
  if (!host || want < 3) return null;
  const n = Math.min(want, host.room);
  return n < 3 ? null : { ri: host.ri, n, keep: Math.ceil(n / 3) };
}

/** Сколько голодных: в обычную зиму и в жұт — оба числа разные, отсюда выбор. */
function hungryCounts(s: State): { n: number; label: string }[] {
  const h = hungryNow(s);
  const out: { n: number; label: string }[] = [];
  if (h.normal >= 3) out.push({ n: h.normal, label: 'голодных в обычную зиму' });
  if (h.zhut >= 3 && h.zhut !== h.normal) out.push({ n: h.zhut, label: 'кого не прокормить в жұт' });
  return out;
}

/** Варианты зимовки с честным прогнозом: сколько овец будет к весне с ягнятами. */
export function winterOptions(s: State): WinterOption[] {
  const base = springSheep(myFeed(s));
  const out: WinterOption[] = [{ id: 'stay', n: 0, title: 'Зимовать всем аулом', text: 'Весь скот при тебе. Голодные овцы гибнут чаще и плохо ягнятся.', normal: base.normal, zhut: base.zhut, silver: 0, ok: true }];
  const counts = hungryCounts(s);
  if (!counts.length) {
    out.push({ id: 'sogym', n: 0, title: 'Соғым или саун', text: 'Забить голодных на мясо или отдать соседу на зимовку.', normal: base.normal, zhut: base.zhut, silver: 0, ok: false, reason: 'корма хватит всем даже в жұт' });
  }
  for (const c of counts) {
    const after = springSheep(myFeed(s, { sheep: s.sheep - c.n }));
    out.push({
      id: 'sogym',
      n: c.n,
      title: `Соғым: забить ${c.n} овец (${c.label})`,
      text: 'Голодные и так плохо зимуют. Мясо продашь — серебро не мёрзнет.',
      normal: after.normal,
      zhut: after.zhut,
      silver: c.n * SOGYM_PRICE,
      ok: true,
    });
  }
  for (const c of counts) {
    const deal = saunDeal(s, c.n);
    if (!deal) continue;
    const after = springSheep(myFeed(s, { sheep: s.sheep - deal.n }));
    const back = deal.n - deal.keep;
    out.push({
      id: 'saun',
      n: c.n,
      title: `Саун: отдать ${deal.n} овец на зимовку ${s.rivals[deal.ri].name}`,
      text: `У него корма с запасом. Весной вернёт ${back}, треть оставит себе — сосед станет богаче.`,
      normal: after.normal + back,
      zhut: after.zhut + back,
      silver: 0,
      ok: true,
    });
  }
  if (counts.length && !counts.some((c) => saunDeal(s, c.n))) {
    out.push({ id: 'saun', n: 0, title: 'Саун: отдать голодных соседу', text: 'Сосед с лишним кормом взял бы твоих овец за треть.', normal: base.normal, zhut: base.zhut, silver: 0, ok: false, reason: 'ни у кого нет лишнего корма' });
  }
  if (s.start === 'kedei') {
    const left = workLoss(s);
    out.push({ id: 'work', n: 0, title: 'Уйти на заработки в город', text: `Серебро в дом, но без хозяина пастухи недоглядят: минус ~${left} овец.`, normal: base.normal - left, zhut: base.zhut - left, silver: workPay(s), ok: true });
  }
  return out;
}

export const workPay = (s: Pick<State, 'year'>) => 12 + s.year * 3;
export const workLoss = (s: Pick<State, 'sheep'>) => Math.round(s.sheep * 0.06);

/** В жұт бий прощает треть платы — так заведено. */
export const owedPledge = (pledge: number, zhut: boolean) => (zhut ? Math.ceil((pledge * 2) / 3) : pledge);

/** Соседи проживают свой год по той же зимней модели. */
function rivalYear(r: Rival, zhut: boolean, extra: number): Rival {
  const res = winterResult({ ...rivalFeed(r, r.qcap, r.qshelter), sheep: r.sheep + extra }, zhut);
  let sheep = res.survivors + res.lambs;
  const paid = Math.min(sheep, owedPledge(r.pledge, zhut));
  sheep -= paid;
  let horses = r.horses + Math.round(r.horses * 0.1);
  let silver = r.silver + Math.round(r.sheep * 0.3);
  if (zhut) horses -= Math.round(horses * 0.1);
  const parts: string[] = [r.qystau ? `зимовал на «${r.qystau}»` : 'без зимовки'];
  if (zhut) parts.push(`жұт унёс ${res.lost + res.wolves}`);
  // лишних овец, которых не прокормить, продаёт: серебро уходит на той
  const feedNext = r.qcap + horseLead(horses, null);
  const surplus = Math.max(0, sheep - Math.round(Math.max(feedNext, 40) * 1.5));
  if (surplus > 0) {
    sheep -= surplus;
    silver += surplus * 4;
    parts.push(`продал ${surplus} овец`);
  }
  let bedel = r.bedel;
  if (silver >= 60) {
    const spent = Math.round(silver * 0.6);
    silver -= spent;
    bedel += Math.min(8, Math.round(spent / 20));
    parts.push('устроил той');
  }
  return { ...r, sheep, horses, silver, bedel, note: `${parts.join(', ')} · отара ${sheep}` };
}

export function winter(s: State, plan: WinterPlan = 'stay', want = 0): State {
  const q = s.qystau;
  const ledger = [...s.ledger];
  let { sheep, horses, silver, camels, bedel } = s;
  const deal = plan === 'saun' ? saunDeal(s, want) : null;
  let rivals = s.rivals;
  if (plan === 'sogym') {
    const cut = Math.min(want, s.sheep - 5);
    sheep -= cut;
    silver += cut * SOGYM_PRICE;
    ledger.push({ label: `Соғым: ${cut} голодных овец на мясо (+${cut * SOGYM_PRICE} серебра)`, value: sv(cut * SOGYM_PRICE) - cut });
  }
  if (deal) {
    sheep -= deal.n;
    ledger.push({ label: `${deal.n} овец зимовали у соседа (${s.rivals[deal.ri].name}), ${deal.keep} он оставил себе`, value: -deal.keep });
  }
  const zhut = Math.random() < s.zhutOmen;
  const res = winterResult(myFeed(s, { sheep }), zhut);
  const where = q ? ` на «${q.name}»` : ' без зимовки';
  ledger.push({ label: `${zhut ? 'ЖҰТ' : 'Зима'}${where}: голодали ${res.hungry} из ${sheep}`, value: -res.lost });
  if (res.wolves) ledger.push({ label: 'Волки у зимовки', value: -res.wolves });
  sheep = res.survivors;
  if (deal) sheep += deal.n - deal.keep;
  // весна: приплод
  ledger.push({ label: res.hungry > sheep * 0.3 ? '🐑 Приплод (много голодных маток — ягнят меньше)' : s.fat > 1.05 ? '🐑 Приплод (откормленные матки — ягнят больше)' : '🐑 Приплод', value: res.lambs });
  sheep += res.lambs;
  if (zhut) {
    const hl = Math.round(horses * 0.1);
    horses -= hl;
    if (hl) ledger.push({ label: 'Пали кони', value: -hl * 6 });
  }
  const foals = Math.round(horses * 0.1 + (horses >= 2 && Math.random() < 0.4 ? 1 : 0));
  horses += foals;
  if (foals) ledger.push({ label: '🐎 Жеребята', value: foals * 6 });
  const calves = camels >= 2 && Math.random() < 0.3 ? 1 : 0;
  camels += calves;
  if (calves) ledger.push({ label: '🐫 Верблюжонок', value: 8 });
  if (s.pledge) {
    const owed = owedPledge(s.pledge, zhut);
    const paid = Math.min(sheep, owed);
    sheep -= paid;
    ledger.push({ label: `Бию за зимовку: ${paid} ягнят${owed < s.pledge ? ` (в жұт простил ${s.pledge - owed})` : ''}`, value: -paid });
    if (paid < owed) {
      bedel = Math.max(0, bedel - 10);
      ledger.push({ label: 'Не расплатился с бием — уважение −10', value: 0 });
    }
  }
  if (plan === 'work') {
    const pay = workPay(s);
    const left = Math.min(sheep, workLoss(s));
    silver += pay;
    sheep -= left;
    ledger.push({ label: `Заработки в городе: +${pay} серебра`, value: sv(pay) });
    ledger.push({ label: 'Без хозяина пастухи недоглядели', value: -left });
  }
  rivals = rivals.map((r, i) => rivalYear(r, zhut, deal && deal.ri === i ? deal.keep : 0));
  // без маток и без серебра на новых — не подняться
  const ruined = value({ sheep, horses, camels, silver }) < 15 || (sheep < 6 && silver < 20);
  return { ...s, sheep: Math.max(0, sheep), horses, camels, silver, bedel, hay: 0, pledge: 0, ledger, rivals, phase: 'report', fat: 1, ruined, log: [...s.log, zhut ? 'zhut' : 'calm'] };
}

/** Таблица округи: ты и соседи по богатству и уважению. */
export function standings(s: State): { name: string; wealth: number; bedel: number; sheep: number; horses: number; qystau: string | null; me: boolean }[] {
  return [
    { name: 'Ты', wealth: value(s), bedel: s.bedel, sheep: s.sheep, horses: s.horses, qystau: s.qystau?.name ?? null, me: true },
    ...s.rivals.map((r) => ({ name: r.name, wealth: value(r), bedel: r.bedel, sheep: r.sheep, horses: r.horses, qystau: r.qystau, me: false })),
  ].sort((a, b) => b.wealth + b.bedel * 3 - (a.wealth + a.bedel * 3));
}

// ——— ярмарка ———
export interface Upgrade {
  id: string;
  title: string;
  text: string;
  cost: number;
  /** у какого старта это уже есть — такому не предлагать */
  ownedBy?: StartId;
}

export const FAIR: Upgrade[] = [
  { id: 'qora', title: 'Қора — тёплые кошары', text: 'Зимой гибнет на 40 % меньше — и сытых, и голодных', cost: 35 },
  { id: 'dogs', title: 'Төбеттер', text: 'Волки у зимовки почти не страшны', cost: 15 },
  { id: 'scribe', title: 'Грамотный писарь', text: 'Видишь цены всех базаров заранее', cost: 20, ownedBy: 'saudager' },
  { id: 'hands', title: 'Подросли сыновья', text: '+1 свои руки навсегда: пастух или промысел', cost: 20 },
  { id: 'loom', title: 'Ткацкий станок', text: 'Шерсти и курта вдвое больше каждое лето', cost: 25 },
  { id: 'elder', title: 'Аксакал при ауле', text: 'Каждую весну бесплатно говорит про волков и укрытие на всех зимовках', cost: 20 },
];

export function fairOffers(s: State): Upgrade[] {
  return FAIR.filter((u) => u.ownedBy !== s.start && (u.id === 'hands' || !s.upgrades.includes(u.id)));
}

export function buyFair(s: State, id: string): State {
  const u = FAIR.find((x) => x.id === id)!;
  if (s.silver < u.cost) return s;
  return { ...s, silver: s.silver - u.cost, upgrades: id === 'hands' ? s.upgrades : [...s.upgrades, id], family: id === 'hands' ? s.family + 1 : s.family };
}

export function toi(s: State, sheepSpent: number): State {
  if (s.sheep - sheepSpent < 10) return s;
  const gain = Math.round(sheepSpent * 0.5 * (s.start === 'rod' ? 2 : 1));
  return { ...s, sheep: s.sheep - sheepSpent, bedel: s.bedel + gain, log: [...s.log, `Той: −${sheepSpent} овец, +${gain} уважения`] };
}

export function toFair(s: State): State {
  const h = [...s.history, { year: s.year, value: value(s), bedel: s.bedel }];
  if (s.ruined) return { ...s, history: h, phase: 'end' };
  return { ...s, phase: 'fair', history: h };
}

export function nextYear(s: State): State {
  if (s.year >= YEARS) return { ...s, phase: 'end' };
  return beginYear({ ...s, year: s.year + 1 });
}

export function finalTitle(s: State): string {
  if (s.ruined) return 'Степь забрала всё';
  const place = standings(s).findIndex((x) => x.me) + 1;
  return `${rankTitle(s)} · ${place}-е место в округе`;
}

function rankTitle(s: State): string {
  const v = value(s);
  if (v >= BAI.wealth && s.bedel >= BAI.bedel) return 'Бай — тебя чтут по всей степи';
  if (v >= 250 && s.bedel >= 40) return 'Ауқатты — крепкий, уважаемый хозяин';
  if (v >= 100) return 'Шаруа — своё хозяйство на ногах';
  return 'Кедей — степь оказалась сильнее';
}

/** Подсказки первого года: что происходит и что решить. */
export const HINTS: Partial<Record<Phase, string>> = {
  auction:
    'Зимой овцам нужен корм. Без своей зимовки травы нет — кормят только кони и сено, остальные голодают: гибнут и плохо ягнятся. Ставка — ягнята, которые отдашь бию весной. Прикидка под каждой зимовкой показывает, до какой ставки она тебе выгодна.',
  summer: 'Один пастух ведёт 50 овец (конь и верблюд — как 3 овцы). Лишний пастух — жирнее скот и больше ягнят. Свободные руки — на промысел, это серебро.',
  autumn: 'Чем дольше на жайлау, тем жирнее матки — весной больше ягнят, на базаре дороже. Но ранний снег на перегоне бьёт по отаре. Смотри на приметы.',
  bazaar: 'Здесь решается зима. Голодных овец можно накормить сеном или конями (каждый ведёт 6 на тебеневку) — или продать лишних, пока они в цене.',
  winter: 'Жұт объявлен заранее числом. Голодных овец можно забить на соғым или отдать соседу, у которого корма с запасом.',
  report: 'Разбор года: откуда пришла прибыль и где ты потерял. Весной — приплод и плата бию.',
  fair: 'Улучшения навсегда меняют хозяйство. Той тратит овец, но без уважения баем не стать.',
};

/** Торговаться шагами, пока не поведёшь или цена не превысит предел. */
export function bidUpTo(s: State, lotIdx: number, max: number): State {
  let st = s;
  for (let k = 0; k < 40; k++) {
    const l = st.lots[lotIdx];
    if (l.leader === 'me') break;
    const next = l.leader === null ? Math.max(BID_STEP, l.price) : l.price + BID_STEP;
    if (next > max) break;
    const n = bid(st, lotIdx);
    if (n === st) break;
    st = n;
  }
  return st;
}

/** Корм на зиму сейчас — для экрана базара и зимы. */
export function feedNow(s: State): { grass: number; hay: number; lead: number; total: number; hungry: number; zhutHungry: number } {
  const f = myFeed(s);
  const n = feedOf(f, false);
  return { ...n, hungry: Math.max(0, s.sheep - n.total), zhutHungry: Math.max(0, s.sheep - feedOf(f, true).total) };
}

export function springNow(s: State, fat?: number): { normal: number; zhut: number } {
  return springSheep(myFeed(s, fat === undefined ? {} : { fat }));
}

/** Слухи о базарах: где что дешевле и дороже — без точных цен. */
export function bazaarRumors(s: State): Record<string, string> {
  const out: Record<string, string> = {};
  const near = s.bazaars;
  const best = (a: Animal, hi: boolean) => near.reduce((x, y) => ((hi ? y.price[a] > x.price[a] : y.price[a] < x.price[a]) ? y : x));
  for (const b of near) {
    const notes: string[] = [];
    if (best('sheep', true) === b) notes.push('овец берут дороже всех');
    if (best('sheep', false) === b) notes.push('овцы дешёвые');
    if (best('horse', false) === b) notes.push('коней пригнали много — дешевле');
    if (best('horse', true) === b) notes.push('кони в цене');
    if (best('camel', false) === b) notes.push('верблюды дешевле');
    out[b.id] = notes.length ? `Говорят: ${notes.join(', ')}` : 'Слухов нет';
  }
  return out;
}
