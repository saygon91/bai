/**
 * Прототип 2: «кочевой год как участок Turmoil».
 * Год = уровень: торг у бия за зимовку → лето (пастухи — узкое место) → осень (когда сниматься, базар) → зима (угроза известна числом) → разбор «откуда прибыль» → ярмарка.
 * Төрт түлік: у каждого скота своя роль. Проба: Math.random, без тестов.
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
  { id: 'kedei', title: 'Кедей-подпасок', rule: 'Зимой можешь уйти в город на заработки (+серебро). Соседи тебя не боятся и реже перебивают на торге.', weak: 'Скота почти нет', sheep: 20, horses: 0, camels: 0, silver: 12, bedel: 5 },
  { id: 'rod', title: 'Сын обедневшего рода', rule: 'Ставки у бия на треть дешевле, уважение за той — вдвое.', weak: 'Мало скота, медленный рост', sheep: 25, horses: 1, camels: 0, silver: 5, bedel: 15 },
  { id: 'zhylqy', title: 'Жылқышы', rule: 'Твои кони прикрывают зимой вдвое больше овец, кони на базаре дороже на треть.', weak: 'Мало овец — медленный приплод', sheep: 12, horses: 5, camels: 0, silver: 5, bedel: 8 },
  { id: 'saudager', title: 'Саудагер с верблюдом', rule: 'Видишь цены всех базаров заранее, продаёшь на четверть дороже.', weak: 'Хрупок к жұту, мало маток', sheep: 16, horses: 0, camels: 1, silver: 25, bedel: 8 },
];

/** Роль каждого скота — показывается игроку. */
export const ANIMALS: Record<Animal, { name: string; icon: string; role: string }> = {
  sheep: { name: 'Овцы', icon: '🐑', role: 'Главный приплод (почти удваиваются за год) и шерсть. Зимой хрупкие.' },
  horse: { name: 'Кони', icon: '🐎', role: 'Зимой пробивают наст копытами: один конь спасает от холода до 8 овец. Растут медленно, дорогие.' },
  camel: { name: 'Верблюды', icon: '🐫', role: 'Везут юрту и скарб: без верблюда не дойти до дальней зимовки и дальнего базара.' },
};

export interface Lot {
  id: string;
  name: string;
  /** зимняя ёмкость — сколько овец прокормит, правда */
  grass: number;
  grassLo: number;
  grassHi: number;
  shelter: 0 | 1 | 2;
  shelterKnown: boolean;
  wolves: boolean;
  wolvesKnown: boolean;
  zhut: number;
  zhutKnown: boolean;
  /** дальняя — нужен верблюд */
  far: boolean;
  scouted: string[];
  /** текущая ставка и кто ведёт */
  price: number;
  leader: 'me' | number | null;
}

export interface Rival {
  name: string;
  wealth: number;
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
  hands: number;
  hired: number;
  fat: number;
  upgrades: string[];
  lots: Lot[];
  rivals: Rival[];
  auctionLog: string[];
  qystau: Lot | null;
  bazaars: Bazaar[];
  bazaar: string | null;
  traded: Record<Animal, number>;
  tradeSilver: number;
  tradeValue: number;
  ledger: Line[];
  log: string[];
  winterOmen: number;
  history: { year: number; value: number; bedel: number }[];
  ruined: boolean;
}

export const YEARS = 8;
export const SHEEP_PER_HAND = 50;
export const VALUE: Record<Animal, number> = { sheep: 1, horse: 6, camel: 8 };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const irnd = (a: number, b: number) => Math.floor(rnd(a, b + 1));
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export const value = (s: Pick<State, 'sheep' | 'horses' | 'camels' | 'silver'>) => s.sheep + s.horses * 6 + s.camels * 8 + Math.floor(s.silver / 2);

const LOT_NAMES = ['Қамысты сай', 'Ақсу бойы', 'Тасқора', 'Құмтөбе', 'Ескі қыстау', 'Жалпақ сай', 'Бөрілі', 'Ақтоғай', 'Қарасай', 'Тереңсай'];

function makeLots(year: number): Lot[] {
  const names = [...LOT_NAMES].sort(() => Math.random() - 0.5).slice(0, 3);
  return names.map((name, i) => {
    const far = i === 2;
    const grass = Math.round(rnd(40, 160) * (far ? 1.5 : 1) * (1 + year * 0.2));
    const spread = Math.round(grass * rnd(0.5, 0.8));
    const lo = Math.max(10, grass - Math.round(spread * Math.random()));
    return {
      id: `${year}-${i}`,
      name,
      grass,
      grassLo: lo,
      grassHi: lo + spread,
      shelter: pick([0, 1, 1, 2]) as 0 | 1 | 2,
      shelterKnown: false,
      wolves: Math.random() < 0.35,
      wolvesKnown: false,
      zhut: far ? pick([0.05, 0.1, 0.15]) : pick([0.1, 0.15, 0.25, 0.35]),
      zhutKnown: false,
      far,
      scouted: [],
      price: 2,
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
    hands: 2,
    hired: 0,
    fat: 1,
    upgrades: [],
    lots: makeLots(1),
    rivals: [
      { name: 'аул Есіма', wealth: 120 },
      { name: 'аул Жарылқапа', wealth: 70 },
      { name: 'аул Тілеу', wealth: 40 },
    ],
    auctionLog: [],
    qystau: null,
    bazaars: makeBazaars(),
    bazaar: null,
    traded: { sheep: 0, horse: 0, camel: 0 },
    tradeSilver: 0,
    tradeValue: 0,
    ledger: [],
    log: [],
    winterOmen: 0,
    history: [],
    ruined: false,
  };
}

export function chooseStart(s: State, id: StartId): State {
  const st = STARTS.find((x) => x.id === id)!;
  return beginYear({ ...s, start: id, sheep: st.sheep, horses: st.horses, camels: st.camels, silver: st.silver, bedel: st.bedel });
}

/** Весна: приплод, новые зимовки на торг. */
function beginYear(s: State): State {
  const ledger: Line[] = [];
  let { sheep, horses, camels } = s;
  if (s.year > 1) {
    const lambs = Math.round(sheep * 1.0 * Math.min(1.2, s.fat + 0.1));
    sheep += lambs;
    ledger.push({ label: '🐑 Весенний приплод', value: lambs });
    const foals = Math.round(horses * 0.2 + (horses >= 2 && Math.random() < 0.5 ? 1 : 0));
    horses += foals;
    if (foals) ledger.push({ label: '🐎 Жеребята', value: foals * 6 });
    const calves = camels >= 2 && Math.random() < 0.3 ? 1 : 0;
    camels += calves;
    if (calves) ledger.push({ label: '🐫 Верблюжонок', value: 8 });
  }
  return {
    ...s,
    sheep,
    horses,
    camels,
    phase: 'auction',
    lots: makeLots(s.year),
    auctionLog: [],
    qystau: null,
    bazaars: makeBazaars(),
    bazaar: null,
    traded: { sheep: 0, horse: 0, camel: 0 },
    tradeSilver: 0,
    tradeValue: 0,
    hired: 0,
    fat: 1,
    ledger,
    log: [],
    winterOmen: 0,
  };
}

// ——— разведка ———
export const SCOUTS = [
  { id: 'boy', title: 'Подпасок', cost: 2, unit: 'овцы', text: 'Сузит вилку травы вдвое' },
  { id: 'elder', title: 'Аксакал', cost: 4, unit: 'овцы', text: 'Скажет про волков, укрытие и риск жұта' },
  { id: 'guide', title: 'Жолбасшы', cost: 10, unit: 'серебра', text: 'Узнает всё точно' },
] as const;

export function scout(s: State, lotIdx: number, kind: 'boy' | 'elder' | 'guide'): State {
  const lots = s.lots.map((l) => ({ ...l }));
  const l = lots[lotIdx];
  const sc = SCOUTS.find((x) => x.id === kind)!;
  if (l.scouted.includes(kind) || l.scouted.includes('guide')) return s;
  if (kind === 'guide' ? s.silver < sc.cost : s.sheep < sc.cost + 2) return s;
  l.scouted = [...l.scouted, kind];
  if (kind === 'boy') {
    const half = Math.max(4, Math.round((l.grassHi - l.grassLo) / 4));
    l.grassLo = Math.max(l.grassLo, l.grass - half);
    l.grassHi = Math.min(l.grassHi, l.grass + half);
  } else if (kind === 'elder') {
    l.wolvesKnown = l.shelterKnown = l.zhutKnown = true;
  } else {
    l.grassLo = l.grassHi = l.grass;
    l.wolvesKnown = l.shelterKnown = l.zhutKnown = true;
  }
  return {
    ...s,
    lots,
    sheep: kind === 'guide' ? s.sheep : s.sheep - sc.cost,
    silver: kind === 'guide' ? s.silver - sc.cost : s.silver,
    ledger: [...s.ledger, { label: `Разведка: ${sc.title.toLowerCase()} («${l.name}»)`, value: kind === 'guide' ? -Math.ceil(sc.cost / 2) : -sc.cost }],
  };
}

// ——— торг у бия ———
const discount = (s: State) => (s.start === 'rod' ? 0.67 : 1);
export const BID_STEP = 2;

export function canReach(s: Pick<State, 'camels'>, l: Lot): boolean {
  return !l.far || s.camels > 0;
}

/** Сколько соперник готов дать за участок. Игроку видна как «насколько хочет». */
export function rivalCap(s: State, ri: number, l: Lot): number {
  const r = s.rivals[ri];
  // каждый сосед примеряет участок по-своему
  const seed = (l.name.length * 7 + ri * 13 + s.year * 5) % 10;
  const taste = 0.7 + seed / 15;
  const guess = (l.grass * 0.18 + l.shelter * 4 - (l.wolves ? 5 : 0)) * taste;
  const cap = Math.min(r.wealth * 0.2, guess);
  return Math.round(s.start === 'kedei' ? cap * 0.75 : cap);
}

export function rivalMood(s: State, l: Lot): { name: string; mood: string }[] {
  return s.rivals.map((r, i) => {
    const cap = rivalCap(s, i, l);
    const mood = cap <= l.price ? 'уже не потянет' : cap > l.price + 10 ? 'очень хочет' : cap > l.price + 4 ? 'хочет' : 'колеблется';
    return { name: r.name, mood };
  });
}

/** Прикидка: сколько овец стоит тебе зимовка — сколько сбережёт против чужих сопок. Считается по видимой вилке. */
export function worthToMe(s: State, l: Lot): number {
  const mid = (l.grassLo + l.grassHi) / 2;
  const fed = Math.min(s.sheep, mid);
  const saved = s.sheep * 0.18 + fed * 0.12 + (l.shelterKnown ? l.shelter * 3 : 2) - (l.wolvesKnown && l.wolves ? s.sheep * 0.08 : 0);
  return Math.max(2, Math.round((saved * 0.8) / discount(s)));
}

export function bid(s: State, lotIdx: number): State {
  const lots = s.lots.map((l) => ({ ...l }));
  const l = lots[lotIdx];
  if (!canReach(s, l)) return s;
  const price = l.price + BID_STEP;
  const cost = Math.ceil(price * discount(s));
  if (s.sheep < cost + 5) return s;
  // свою ставку можно держать только на одной зимовке
  for (const other of lots) if (other !== l && other.leader === 'me') other.leader = null;
  const log = [...s.auctionLog];
  const answering = s.rivals
    .map((_, i) => ({ i, cap: rivalCap(s, i, l) }))
    .filter((x) => x.cap >= price + BID_STEP)
    .sort((a, b) => b.cap - a.cap);
  if (answering.length) {
    const r = answering[0];
    l.price = price + BID_STEP;
    l.leader = r.i;
    log.push(`«${l.name}»: ты ${price} → ${s.rivals[r.i].name} ${price + BID_STEP}`);
  } else {
    l.price = price;
    l.leader = 'me';
    log.push(`«${l.name}»: ты ${price} — соседи молчат`);
  }
  return { ...s, lots, auctionLog: log };
}

/** Бий завершает сход: зимовки достаются тем, кто ведёт. */
export function closeAuction(s: State): State {
  let next = { ...s };
  const won = s.lots.find((l) => l.leader === 'me') ?? null;
  if (won) {
    const cost = Math.ceil(won.price * discount(s));
    next = { ...next, sheep: next.sheep - cost, qystau: won, ledger: [...next.ledger, { label: `Право на зимовку «${won.name}» у бия`, value: -cost }] };
  }
  const rivals = next.rivals.map((r, i) => {
    const paid = s.lots.filter((l) => l.leader === i).reduce((a, l) => a + l.price, 0);
    return { ...r, wealth: Math.max(20, r.wealth - paid) };
  });
  return { ...next, rivals, phase: 'summer' };
}

// ——— лето ———
export function handsNeeded(s: Pick<State, 'sheep' | 'horses' | 'camels'>): number {
  return Math.ceil((s.sheep + s.horses * 3 + s.camels * 3) / SHEEP_PER_HAND);
}
export const HIRE_COST = 4;

export function hire(s: State, delta: number): State {
  const hired = Math.max(0, s.hired + delta);
  const cost = (hired - s.hired) * HIRE_COST;
  if (s.silver - cost < 0) return s;
  return { ...s, hired, silver: s.silver - cost };
}

export function endSummer(s: State): State {
  const need = handsNeeded(s);
  const have = s.hands + s.hired;
  const short = Math.max(0, need - have);
  const lost = Math.min(s.sheep, Math.round(short * SHEEP_PER_HAND * 0.5));
  const wool = Math.round(s.sheep * 0.3) + (s.upgrades.includes('loom') ? Math.round(s.sheep * 0.3) : 0);
  const ledger = [...s.ledger];
  if (s.hired) ledger.push({ label: `Наёмные пастухи (${s.hired})`, value: -Math.ceil((s.hired * HIRE_COST) / 2) });
  if (lost) ledger.push({ label: `Не хватило пастухов (${short}) — скот разбрёлся`, value: -lost });
  ledger.push({ label: `Шерсть и курт: +${wool} серебра`, value: Math.floor(wool / 2) });
  const fat = short ? 0.7 : 1.05;
  return { ...s, sheep: s.sheep - lost, silver: s.silver + wool, ledger, fat, phase: 'autumn' };
}

// ——— осень ———
export const LEAVE = [
  { weeks: 0, title: 'Сниматься сразу', fat: 0, risk: 0 },
  { weeks: 2, title: 'Постоять ещё 2 недели', fat: 0.12, risk: 0.15 },
  { weeks: 4, title: 'Постоять месяц', fat: 0.25, risk: 0.35 },
];

export function leave(s: State, idx: number): State {
  const o = LEAVE[idx];
  const ledger = [...s.ledger];
  let sheep = s.sheep;
  let fat = s.fat + o.fat;
  if (Math.random() < o.risk) {
    const lost = Math.round(sheep * 0.15);
    sheep -= lost;
    fat -= 0.1;
    ledger.push({ label: 'Ранний снег на перегоне', value: -lost });
  } else if (o.fat) ledger.push({ label: `Нагул ${o.weeks} нед. — скот жирнее, на базаре дороже`, value: 0 });
  return { ...s, sheep, fat, ledger, phase: 'bazaar', bazaar: null };
}

export function canSeePrices(s: State): boolean {
  return s.start === 'saudager' || s.upgrades.includes('scribe');
}

/** Цена продажи: от жирности, падает от твоих продаж. */
export function sellPrice(s: State, b: Bazaar, a: Animal): number {
  const sold = Math.max(0, s.traded[a]);
  const drop = a === 'sheep' ? Math.floor(sold / 6) : sold * 2;
  let p = b.price[a] * (a === 'sheep' ? s.fat : 1) - drop;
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
    st = { ...st, [herdKey[a]]: st[herdKey[a]] - 1, silver: st.silver + p, traded: { ...st.traded, [a]: st.traded[a] + 1 }, tradeSilver: st.tradeSilver + p, tradeValue: st.tradeValue + VALUE[a] };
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

export const HAY_PACK = { hay: 25, cost: 5 };
export function buyHay(s: State, packs: number): State {
  const cost = packs * HAY_PACK.cost;
  if (s.silver < cost) return s;
  return { ...s, hay: s.hay + packs * HAY_PACK.hay, silver: s.silver - cost };
}

export function endBazaar(s: State): State {
  const ledger = [...s.ledger];
  if (s.tradeValue > 0) {
    const gain = Math.floor(s.tradeSilver / 2) - s.tradeValue;
    ledger.push({ label: gain >= 0 ? `Продал удачно: ${s.tradeSilver} серебра` : `Продал дёшево: ${s.tradeSilver} серебра`, value: gain });
  } else if (s.tradeValue < 0) {
    ledger.push({ label: `Купил скот за ${-s.tradeSilver} серебра`, value: Math.floor(s.tradeSilver / 2) - s.tradeValue });
  }
  const q = s.qystau;
  return { ...s, ledger, phase: 'winter', winterOmen: q ? q.zhut : 0.35 };
}

// ——— зима ———
/** Сколько овец прикрывают кони (пробивают наст). */
export function horseCover(s: Pick<State, 'horses' | 'start'>): number {
  return s.horses * (s.start === 'zhylqy' ? 16 : 8);
}

/** Сколько овец погибнет в обычную зиму и в жұт — честный расчёт, его видит игрок. */
export function winterForecast(s: State): { normal: number; zhut: number } {
  const q = s.qystau;
  const cap = q ? q.grass : 30;
  const shelter = q ? q.shelter : 0;
  const need = Math.ceil(s.sheep * 0.5);
  const cover = need ? Math.min(1, (cap + s.hay) / (need * 2)) : 1;
  const qora = s.upgrades.includes('qora') ? 0.6 : 1;
  const protectedSheep = Math.min(s.sheep, horseCover(s));
  const calc = (base: number) => {
    const rate = base * (1 - 0.6 * cover) * (1 - 0.15 * shelter) * qora;
    return Math.round(protectedSheep * rate * 0.35 + (s.sheep - protectedSheep) * rate);
  };
  return { normal: calc(q ? 0.08 : 0.25), zhut: calc(0.85) };
}

export function winter(s: State, work: boolean): State {
  const q = s.qystau;
  const ledger = [...s.ledger];
  let { sheep, horses, silver } = s;
  const isZhut = Math.random() < s.winterOmen;
  const f = winterForecast(s);
  const lost = Math.min(sheep, Math.round((isZhut ? f.zhut : f.normal) * rnd(0.85, 1.15)));
  sheep -= lost;
  ledger.push({ label: isZhut ? `ЖҰТ на зимовке${q ? ` «${q.name}»` : ' (чужие сопки)'}` : `Зима${q ? ` на «${q.name}»` : ' на чужих сопках'}`, value: -lost });
  if (horseCover(s) > 0) ledger.push({ label: `🐎 Кони пробивали наст для ${Math.min(s.sheep, horseCover(s))} овец`, value: 0 });
  if (q?.wolves) {
    const w = Math.round(sheep * (s.upgrades.includes('dogs') ? 0.02 : 0.12));
    sheep -= w;
    ledger.push({ label: 'Волки у зимовки', value: -w });
  }
  if (isZhut) {
    const hl = Math.round(horses * 0.1);
    horses -= hl;
    if (hl) ledger.push({ label: 'Пали кони', value: -hl * 6 });
  }
  if (work) {
    const pay = 12 + s.year * 2;
    silver += pay;
    ledger.push({ label: 'Заработки в городе зимой', value: Math.floor(pay / 2) });
  }
  // без маток и без серебра на новых — не подняться
  const ruined = value({ ...s, sheep, horses, silver }) < 15 || (sheep < 6 && silver < 20);
  return { ...s, sheep: Math.max(0, sheep), horses, silver, hay: 0, ledger, phase: 'report', fat: 1 - lost / Math.max(1, s.sheep), ruined };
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
  { id: 'qora', title: 'Қора — тёплые кошары', text: 'Зимой гибнет на 40 % меньше', cost: 30 },
  { id: 'dogs', title: 'Төбеттер', text: 'Волки у зимовки почти не страшны', cost: 15 },
  { id: 'scribe', title: 'Грамотный писарь', text: 'Видишь цены всех базаров заранее', cost: 20, ownedBy: 'saudager' },
  { id: 'hands', title: 'Подросли сыновья', text: '+1 свой пастух навсегда', cost: 20 },
  { id: 'loom', title: 'Ткацкий станок', text: 'Шерсти и курта вдвое больше каждое лето', cost: 25 },
  { id: 'elder', title: 'Аксакал при ауле', text: 'Каждую весну бесплатно говорит про волков, укрытие и жұт на всех зимовках', cost: 25 },
];

export function fairOffers(s: State): Upgrade[] {
  return FAIR.filter((u) => u.ownedBy !== s.start && (u.id === 'hands' || !s.upgrades.includes(u.id)));
}

export function buyFair(s: State, id: string): State {
  const u = FAIR.find((x) => x.id === id)!;
  if (s.silver < u.cost) return s;
  return { ...s, silver: s.silver - u.cost, upgrades: id === 'hands' ? s.upgrades : [...s.upgrades, id], hands: id === 'hands' ? s.hands + 1 : s.hands };
}

export function toi(s: State, sheepSpent: number): State {
  if (s.sheep - sheepSpent < 5) return s;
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
  const rivals = s.rivals.map((r) => ({ ...r, wealth: Math.round(r.wealth * rnd(1.1, 1.3)) }));
  let next = beginYear({ ...s, year: s.year + 1, rivals });
  if (next.upgrades.includes('elder')) next = { ...next, lots: next.lots.map((l) => ({ ...l, wolvesKnown: true, shelterKnown: true, zhutKnown: true })) };
  return next;
}

export function finalTitle(s: State): string {
  if (s.ruined) return 'Степь забрала всё';
  const v = value(s);
  if (v >= 500 && s.bedel >= 80) return 'Бай — тебя чтут по всей степи';
  if (v >= 250 && s.bedel >= 40) return 'Ауқатты — крепкий, уважаемый хозяин';
  if (v >= 100) return 'Шаруа — своё хозяйство на ногах';
  return 'Кедей — степь оказалась сильнее';
}

/** Подсказки первого года: что происходит и что решить. */
export const HINTS: Partial<Record<Phase, string>> = {
  auction: 'Бий раздаёт право зимовать на трёх местах. Своя зимовка — главное спасение зимой. Ставь овцами на ту, что выгодна: прикидка подскажет, сколько она тебе стоит. Дальняя — только с верблюдом.',
  summer: 'Летом решают руки: один пастух ведёт 50 овец (конь и верблюд — как 3 овцы). Не хватит рук — скот разбредётся, а нагул пропадёт.',
  autumn: 'Чем дольше на жайлау, тем жирнее скот и дороже на базаре. Но поздно — значит рискнуть ранним снегом.',
  bazaar: 'Продавай излишки — серебро не мёрзнет. Покупай то, чего не хватает: коней от холода, верблюда для дальних мест, сено.',
  winter: 'Риск жұта известен заранее. Кони прикрывают овец, сено и трава зимовки кормят.',
  report: 'Это разбор года: откуда пришла прибыль и где ты потерял. Смотри, какие решения сработали.',
  fair: 'Улучшения навсегда меняют хозяйство. Той тратит овец, но без уважения баем не стать.',
};
