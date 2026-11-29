/**
 * Прототип 2: «кочевой год как участок Turmoil».
 * Год = уровень: торг у бия за зимовку → лето (пастухи — узкое место) → осень (когда сниматься, базар) → зима (угроза известна числом) → разбор «откуда прибыль» → ярмарка.
 * Проба: Math.random, без тестов.
 */

export type StartId = 'kedei' | 'rod' | 'zhylqy' | 'saudager';
export type Phase = 'start' | 'auction' | 'summer' | 'autumn' | 'bazaar' | 'winter' | 'report' | 'fair' | 'end';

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
  { id: 'kedei', title: 'Кедей-подпасок', rule: 'Зимой можешь уйти в город на заработки (+серебро) и на сходе ставишь первым.', weak: 'Скота почти нет', sheep: 20, horses: 1, camels: 0, silver: 10, bedel: 5 },
  { id: 'rod', title: 'Сын обедневшего рода', rule: 'Ставки у бия на треть дешевле, уважение копится вдвое быстрее.', weak: 'Мало скота, медленный рост', sheep: 25, horses: 1, camels: 0, silver: 5, bedel: 15 },
  { id: 'zhylqy', title: 'Жылқышы', rule: 'Лошади пробивают наст: при жұте теряешь вдвое меньше. Кони на базаре дороже.', weak: 'Мало овец — медленный приплод', sheep: 15, horses: 6, camels: 0, silver: 5, bedel: 8 },
  { id: 'saudager', title: 'Саудагер с верблюдом', rule: 'Знаешь цены всех базаров заранее и можешь гнать скот в дальний город.', weak: 'Хрупок к жұту, мало маток', sheep: 18, horses: 1, camels: 1, silver: 25, bedel: 8 },
];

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
  /** риск жұта здесь, правда */
  zhut: number;
  /** какие разведки уже были */
  scouted: string[];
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
  sheepPrice: number;
  horsePrice: number;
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
  auction: { lot: number; price: number; leader: 'me' | number | null; log: string[] } | null;
  qystau: Lot | null;
  bazaars: Bazaar[];
  bazaar: string | null;
  soldSheep: number;
  soldHorses: number;
  soldSilver: number;
  ledger: Line[];
  log: string[];
  winterOmen: number;
  history: { year: number; value: number; bedel: number }[];
}

export const YEARS = 8;
export const SHEEP_PER_HAND = 50;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const irnd = (a: number, b: number) => Math.floor(rnd(a, b + 1));
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export const value = (s: Pick<State, 'sheep' | 'horses' | 'camels' | 'silver'>) => s.sheep + s.horses * 6 + s.camels * 8 + Math.floor(s.silver / 2);

const LOT_NAMES = ['Қамысты сай', 'Ақсу бойы', 'Тасқора', 'Құмтөбе', 'Ескі қыстау', 'Жалпақ сай', 'Бөрілі', 'Ақтоғай', 'Қарасай', 'Тереңсай'];

function makeLots(year: number): Lot[] {
  const names = [...LOT_NAMES].sort(() => Math.random() - 0.5).slice(0, 3);
  return names.map((name, i) => {
    const grass = Math.round(rnd(40, 160) * (1 + year * 0.15));
    const spread = Math.round(grass * rnd(0.4, 0.7));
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
      zhut: pick([0.05, 0.1, 0.15, 0.25]),
      scouted: [],
    };
  });
}

function makeBazaars(): Bazaar[] {
  return [
    { id: 'otyrar', name: 'Отырар', far: false, sheepPrice: irnd(3, 5), horsePrice: irnd(18, 26) },
    { id: 'turkestan', name: 'Туркестан', far: false, sheepPrice: irnd(3, 6), horsePrice: irnd(20, 28) },
    { id: 'tashkent', name: 'Ташкент (дальний)', far: true, sheepPrice: irnd(5, 8), horsePrice: irnd(26, 36) },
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
    auction: null,
    qystau: null,
    bazaars: makeBazaars(),
    bazaar: null,
    soldSheep: 0,
    soldHorses: 0,
    soldSilver: 0,
    ledger: [],
    log: [],
    winterOmen: 0,
    history: [],
  };
}

export function chooseStart(s: State, id: StartId): State {
  const st = STARTS.find((x) => x.id === id)!;
  return beginYear({ ...s, start: id, sheep: st.sheep, horses: st.horses, camels: st.camels, silver: st.silver, bedel: st.bedel });
}

/** Весна: приплод, новые зимовки на торг. */
function beginYear(s: State): State {
  const ledger: Line[] = [];
  let sheep = s.sheep;
  let horses = s.horses;
  if (s.year > 1) {
    const lambs = Math.round(sheep * 1.0 * Math.min(1.2, s.fat + 0.1));
    sheep += lambs;
    ledger.push({ label: 'Весенний приплод', value: lambs });
    const foals = Math.round(horses * 0.25);
    horses += foals;
    if (foals) ledger.push({ label: 'Жеребята', value: foals * 6 });
  }
  return {
    ...s,
    sheep,
    horses,
    phase: 'auction',
    lots: makeLots(s.year),
    qystau: null,
    auction: { lot: 0, price: 2, leader: null, log: [] },
    bazaars: makeBazaars(),
    bazaar: null,
    soldSheep: 0,
    soldHorses: 0,
    soldSilver: 0,
    hired: 0,
    fat: 1,
    ledger,
    log: [],
    winterOmen: 0,
  };
}

// ——— разведка ———
export const SCOUTS = [
  { id: 'boy', title: 'Подпасок', cost: 2, unit: 'овцы', text: 'Съездит и сузит вилку травы вдвое' },
  { id: 'elder', title: 'Аксакал', cost: 4, unit: 'овцы', text: 'Скажет про волков и укрытие' },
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
    l.wolvesKnown = true;
    l.shelterKnown = true;
  } else {
    l.grassLo = l.grassHi = l.grass;
    l.wolvesKnown = l.shelterKnown = true;
  }
  return {
    ...s,
    lots,
    sheep: kind === 'guide' ? s.sheep : s.sheep - sc.cost,
    silver: kind === 'guide' ? s.silver - sc.cost : s.silver,
    ledger: [...s.ledger, { label: `Разведка: ${sc.title.toLowerCase()} (${l.name})`, value: kind === 'guide' ? -Math.ceil(sc.cost / 2) : -sc.cost }],
  };
}

// ——— торг у бия ———
const discount = (s: State) => (s.start === 'rod' ? 0.67 : 1);

/** Сколько соперник готов дать за участок: его оценка травы с шумом, ограниченная богатством. */
function rivalCap(_s: State, r: Rival, l: Lot): number {
  const guess = l.grass * rnd(0.6, 1.3) + l.shelter * 10 - (l.wolves ? 8 : 0);
  return Math.min(r.wealth * 0.25, guess * 0.22);
}

export function bid(s: State): State {
  const a = s.auction!;
  const step = 2;
  const price = a.price + step;
  const cost = Math.ceil(price * discount(s));
  if (s.sheep < cost + 5) return s;
  // соперники отвечают
  const lot = s.lots[a.lot];
  const answering = s.rivals.map((r, i) => ({ i, cap: rivalCap(s, r, lot) })).filter((x) => x.cap > price + step).sort((x, y) => y.cap - x.cap);
  if (answering.length && Math.random() < 0.75) {
    const r = answering[0];
    return { ...s, auction: { ...a, price: price + step, leader: r.i, log: [...a.log, `Ты: ${price} · ${s.rivals[r.i].name}: ${price + step}`] } };
  }
  return { ...s, auction: { ...a, price, leader: 'me', log: [...a.log, `Ты: ${price} — соседи молчат`] } };
}

/** Закрыть торг по текущему участку: «бий стукнул посохом». */
export function closeLot(s: State): State {
  const a = s.auction!;
  const lot = s.lots[a.lot];
  let next = { ...s };
  if (a.leader === 'me') {
    const cost = Math.ceil(a.price * discount(s));
    next = { ...next, sheep: next.sheep - cost, qystau: lot, ledger: [...next.ledger, { label: `Право на зимовку «${lot.name}» у бия`, value: -cost }] };
    return { ...next, auction: null, phase: 'summer' };
  }
  if (typeof a.leader === 'number') {
    const rivals = next.rivals.map((r, i) => (i === a.leader ? { ...r, wealth: r.wealth - a.price } : r));
    next = { ...next, rivals };
  }
  const nextLot = a.lot + 1;
  if (nextLot >= s.lots.length) return { ...next, auction: null, phase: 'summer' };
  return { ...next, auction: { lot: nextLot, price: 2, leader: null, log: [] } };
}

/** Пас: если никто не перебил — участок уходит соседу за стартовую цену. */
export function pass(s: State): State {
  const a = s.auction!;
  const lot = s.lots[a.lot];
  if (a.leader === 'me') return closeLot(s);
  const r = s.rivals.map((x, i) => ({ i, cap: rivalCap(s, x, lot) })).sort((x, y) => y.cap - x.cap)[0];
  return closeLot({ ...s, auction: { ...a, leader: r.i, price: Math.max(a.price, Math.round(r.cap * 0.7)) } });
}

// ——— лето ———
export function handsNeeded(s: Pick<State, 'sheep' | 'horses'>): number {
  return Math.ceil((s.sheep + s.horses * 3) / SHEEP_PER_HAND);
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
  const lost = Math.round(short * SHEEP_PER_HAND * 0.5);
  const wool = Math.round(s.sheep * 0.3);
  const ledger = [...s.ledger];
  if (s.hired) ledger.push({ label: `Наёмные пастухи (${s.hired})`, value: -Math.ceil((s.hired * HIRE_COST) / 2) });
  if (lost) ledger.push({ label: `Не хватило пастухов (${short}) — скот разбрёлся`, value: -lost });
  ledger.push({ label: 'Шерсть и курт (серебро)', value: Math.floor(wool / 2) });
  const fat = short ? 0.7 : 1.05;
  return { ...s, sheep: Math.max(0, s.sheep - lost), silver: s.silver + wool, ledger, fat, phase: 'autumn' };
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
    const lost = Math.round(sheep * 0.12);
    sheep -= lost;
    fat -= 0.1;
    ledger.push({ label: 'Ранний снег на перегоне', value: -lost });
  } else if (o.fat) ledger.push({ label: `Нагул (${o.weeks} нед.) — цены на базаре выше`, value: 0 });
  return { ...s, sheep, fat, ledger, phase: 'bazaar', bazaar: null };
}

export function canSeePrices(s: State): boolean {
  return s.start === 'saudager' || s.upgrades.includes('scribe');
}

export function priceOf(s: State, b: Bazaar, kind: 'sheep' | 'horse'): number {
  const base = kind === 'sheep' ? b.sheepPrice : b.horsePrice;
  const sold = kind === 'sheep' ? s.soldSheep : s.soldHorses;
  const drop = kind === 'sheep' ? Math.floor(sold / 6) : Math.floor(sold / 2) * 2;
  const bonus = s.start === 'zhylqy' && kind === 'horse' ? 1.2 : 1;
  return Math.max(1, Math.round((base * s.fat - drop) * bonus));
}

export function goBazaar(s: State, id: string): State {
  const b = s.bazaars.find((x) => x.id === id)!;
  if (b.far && !(s.camels > 0 || s.upgrades.includes('caravan'))) return s;
  let ledger = s.ledger;
  let sheep = s.sheep;
  if (b.far) {
    const lost = Math.round(sheep * 0.04);
    sheep -= lost;
    ledger = [...ledger, { label: 'Дальний перегон — потери в пути', value: -lost }];
  }
  return { ...s, bazaar: id, sheep, ledger };
}

export function sell(s: State, kind: 'sheep' | 'horse', n: number): State {
  const b = s.bazaars.find((x) => x.id === s.bazaar)!;
  let st = s;
  let got = 0;
  for (let i = 0; i < n; i++) {
    if (kind === 'sheep' ? st.sheep <= 5 : st.horses <= 0) break;
    const p = priceOf(st, b, kind);
    got += p;
    st = kind === 'sheep' ? { ...st, sheep: st.sheep - 1, soldSheep: st.soldSheep + 1, silver: st.silver + p, soldSilver: st.soldSilver + p } : { ...st, horses: st.horses - 1, soldHorses: st.soldHorses + 1, silver: st.silver + p, soldSilver: st.soldSilver + p };
  }
  return st;
}

export const HAY_PRICE = 1;
export function buyHay(s: State, n: number): State {
  const cost = n * HAY_PRICE;
  if (s.silver < cost) return s;
  return { ...s, hay: s.hay + n * 5, silver: s.silver - cost };
}

export function endBazaar(s: State): State {
  const ledger = [...s.ledger];
  const soldValue = s.soldSheep + s.soldHorses * 6;
  if (soldValue) {
    const gain = Math.floor(s.soldSilver / 2) - soldValue;
    ledger.push({ label: gain >= 0 ? `Продал удачно (${s.soldSheep} овец, ${s.soldHorses} коней за ${s.soldSilver} серебра)` : `Продал дёшево (${s.soldSheep} овец, ${s.soldHorses} коней за ${s.soldSilver} серебра)`, value: gain });
  }
  const q = s.qystau;
  const zhut = q ? q.zhut : 0.3;
  return { ...s, ledger, phase: 'winter', winterOmen: zhut };
}

// ——— зима ———
export function winter(s: State, work: boolean): State {
  const q = s.qystau;
  const ledger = [...s.ledger];
  let sheep = s.sheep;
  let horses = s.horses;
  let silver = s.silver;
  const cap = q ? q.grass : 30;
  const shelter = q ? q.shelter : 0;
  const need = Math.ceil(sheep * 0.5);
  const fodder = cap + s.hay;
  const cover = need ? Math.min(1, fodder / (need * 2)) : 1;
  const isZhut = Math.random() < s.winterOmen;
  // без своей зимовки — чужие продуваемые сопки: зима втрое злее
  let rate = (isZhut ? 0.5 : q ? 0.06 : 0.22) * (1 - 0.6 * cover) * (1 - 0.15 * shelter);
  if (s.upgrades.includes('qora')) rate *= 0.6;
  if (isZhut && s.start === 'zhylqy') rate *= 0.5;
  const lost = Math.round(sheep * rate);
  sheep -= lost;
  ledger.push({ label: isZhut ? `ЖҰТ на зимовке${q ? ` «${q.name}»` : ' (чужие сопки)'}` : `Зима${q ? ` на «${q.name}»` : ' на чужих сопках'}`, value: -lost });
  if (q?.wolves) {
    const w = Math.round(sheep * (s.upgrades.includes('dogs') ? 0.03 : 0.1));
    sheep -= w;
    ledger.push({ label: 'Волки у зимовки', value: -w });
  }
  if (isZhut) {
    const hl = Math.round(horses * 0.15);
    horses -= hl;
    if (hl) ledger.push({ label: 'Пали кони', value: -hl * 6 });
  }
  if (work) {
    const pay = 12 + s.year * 2;
    silver += pay;
    ledger.push({ label: 'Заработки в городе зимой', value: Math.floor(pay / 2) });
  }
  return { ...s, sheep: Math.max(0, sheep), horses, silver, hay: 0, ledger, phase: 'report', fat: 1 - rate };
}

// ——— ярмарка ———
export const FAIR = [
  { id: 'qora', title: 'Қора — тёплые кошары', text: 'Зимой гибнет на 40 % меньше', cost: 30 },
  { id: 'dogs', title: 'Төбеттер', text: 'Волки у зимовки почти не страшны', cost: 15 },
  { id: 'scribe', title: 'Грамотный писарь', text: 'Видишь цены всех базаров заранее', cost: 20 },
  { id: 'caravan', title: 'Караван', text: 'Можно гнать скот в дальний Ташкент', cost: 25 },
  { id: 'hands', title: 'Подросли сыновья', text: '+1 свой пастух навсегда', cost: 20 },
];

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
  return { ...s, phase: 'fair', history: [...s.history, { year: s.year, value: value(s), bedel: s.bedel }] };
}

export function nextYear(s: State): State {
  if (s.year >= YEARS || value(s) < 8) return { ...s, phase: 'end' };
  const rivals = s.rivals.map((r) => ({ ...r, wealth: Math.round(r.wealth * rnd(1.05, 1.25)) }));
  return beginYear({ ...s, year: s.year + 1, rivals });
}

export function finalTitle(s: State): string {
  const v = value(s);
  if (v >= 600 && s.bedel >= 100) return 'Бай — тебя чтут по всей степи';
  if (v >= 300 && s.bedel >= 50) return 'Ауқатты — крепкий, уважаемый хозяин';
  if (v >= 100) return 'Шаруа — своё хозяйство на ногах';
  return 'Кедей — степь оказалась сильнее';
}
