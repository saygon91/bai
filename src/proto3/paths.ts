// Пути развития: во что вкладываешься. Правило: на верхнем уровне этого модуля
// не вызывать функции из sim.ts (модули ссылаются друг на друга) — только внутри функций.
import { STARTS, chance, season, type Act, type Obj, type State } from './sim';

export type PathId = 'otara' | 'tabun' | 'sauda' | 'ru';
export const PATH_IDS: PathId[] = ['otara', 'tabun', 'sauda', 'ru'];

export interface Level {
  name: string;
  cost: { silver?: number; sheep?: number; horses?: number };
  needBedel?: number;
  /** что даёт уровень */
  text: string;
}

export const PATHS: Record<PathId, { name: string; obj: Obj; levels: [Level, Level, Level] }> = {
  otara: {
    name: 'Отара', obj: 'herd',
    levels: [
      { name: 'Баран-производитель', cost: { silver: 25 }, text: 'ягнят больше на треть' },
      { name: 'Тонкорунная порода', cost: { silver: 40 }, text: 'стрижка вдвое дороже' },
      { name: 'Кошма', cost: { silver: 30 }, text: 'зимой +3🪙 за каждые 10🐑, но одна рука зимой валяет войлок' },
    ],
  },
  tabun: {
    name: 'Табун', obj: 'horses',
    levels: [
      { name: 'Наставник-табунщик', cost: { silver: 20 }, text: 'жеребят вдвое больше' },
      { name: 'Скакун', cost: { horses: 1, silver: 20 }, text: 'с ним можно выиграть большую байгу' },
      { name: 'Кумыс', cost: { silver: 30 }, text: 'каждое лето серебро за кумыс и +2🤝' },
    ],
  },
  sauda: {
    name: 'Торговля', obj: 'bazaar',
    levels: [
      { name: 'Знакомство с Әлімом', cost: { silver: 15 }, text: 'овец продаёшь на 1🪙 дороже, покупаешь на 1🪙 дешевле' },
      { name: 'Охрана каравана', cost: { silver: 30 }, text: 'караван реже пропадает' },
      { name: 'Лавка на базаре', cost: { silver: 50 }, text: 'каждый сезон +4🪙' },
    ],
  },
  ru: {
    name: 'Род', obj: 'family',
    levels: [
      { name: 'Аксакалы слушают', cost: { sheep: 5 }, text: 'помощь рода на 3🐑 больше и уже с 10🤝' },
      { name: 'Бий', cost: { sheep: 10 }, needBedel: 20, text: 'осенью судишь: +6🪙 +2🤝; свои споры решаешь даром' },
      { name: 'Старшина', cost: { sheep: 15 }, text: 'каждую весну соседи дают +5🐑 и +3🤝' },
    ],
  },
};

export const pathLevel = (s: State, p: PathId) => s.paths[p] ?? 0;
export const nextLevel = (s: State, p: PathId): Level | null => PATHS[p].levels[pathLevel(s, p)] ?? null;

export function costText(c: Level['cost']): string {
  return [c.silver && `${c.silver}🪙`, c.sheep && `${c.sheep}🐑`, c.horses && `${c.horses}🐎`].filter(Boolean).join(' + ');
}

export function upgradeWhy(s: State, p: PathId): string | null {
  const l = nextLevel(s, p);
  if (!l) return 'путь пройден';
  if (l.needBedel && s.bedel < l.needBedel) return `нужно ${l.needBedel}🤝`;
  if ((l.cost.silver ?? 0) > s.silver) return `нужно ${l.cost.silver}🪙`;
  if ((l.cost.sheep ?? 0) > s.sheep) return `нужно ${l.cost.sheep}🐑`;
  if ((l.cost.horses ?? 0) > s.horses) return `нужно ${l.cost.horses}🐎`;
  return null;
}

/** уровень в богатство: столько, сколько за него отдано */
export const levelWorth = (l: Level) => (l.cost.sheep ?? 0) + (l.cost.horses ?? 0) * 5 + Math.floor((l.cost.silver ?? 0) / 6);

/** вложено в пути (стартовые уровни героя даром и не считаются) */
export function pathsWorth(s: State): number {
  const given = STARTS.find((x) => x.id === s.start)?.paths ?? {};
  let w = 0;
  for (const p of Object.keys(PATHS) as PathId[]) {
    for (let i = given[p] ?? 0; i < pathLevel(s, p); i++) w += levelWorth(PATHS[p].levels[i]);
  }
  return w;
}

export const PATH_ACTS: Act[] = (Object.keys(PATHS) as PathId[]).map((p) => ({
  id: `up_${p}`,
  obj: PATHS[p].obj,
  name: (s: State) => {
    const l = nextLevel(s, p);
    return l ? `${PATHS[p].name}: ${l.name}` : `${PATHS[p].name}: путь пройден`;
  },
  seasons: [0, 1, 2],
  dela: 1,
  why: (s: State) => upgradeWhy(s, p),
  hint: (s: State) => {
    const l = nextLevel(s, p);
    return l ? `−${costText(l.cost)} · ${l.text}` : '';
  },
  apply: (s: State) => {
    const l = nextLevel(s, p)!;
    s.silver -= l.cost.silver ?? 0;
    s.sheep -= l.cost.sheep ?? 0;
    s.horses -= l.cost.horses ?? 0;
    s.paths[p] = pathLevel(s, p) + 1;
  },
}));

/** кошма (Отара 3): зимой одна рука занята */
export const winterBusy = (s: State) => (pathLevel(s, 'otara') >= 3 ? 1 : 0);

/** доход уровней путей за сезон */
export function pathSeasonIncome(s: State, add: (icon: string, text: string, n?: number) => void): void {
  const se = season(s);
  if (se === 3 && pathLevel(s, 'otara') >= 3) {
    const n = Math.floor(s.sheep / 10) * 3;
    if (n) { s.silver += n; add('🧶', 'кошма продана', n); }
  }
  if (se === 1 && pathLevel(s, 'tabun') >= 3) {
    const n = Math.floor(s.horses / 2);
    s.silver += n; s.bedel += 2;
    add('🥛', 'кумыс (+2🤝)', n);
  }
  if (pathLevel(s, 'sauda') >= 3) { s.silver += 4; add('🏪', 'лавка на базаре', 4); }
  if (se === 2 && pathLevel(s, 'ru') >= 2) { s.silver += 6; s.bedel += 2; add('⚖️', 'суд бия (+2🤝)', 6); }
  if (se === 0 && pathLevel(s, 'ru') >= 3) { s.sheep += 5; s.bedel += 3; add('👴', 'старшина: дары соседей (+3🤝)', 5); }
}

// ---------- ставки: итог через сезон-два ----------
export type BetId = 'caravan' | 'baiga' | 'zimovye';
export interface Bet {
  id: BetId;
  /** ход, в конце которого ставка решается */
  due: number;
  stake: { sheep?: number; silver?: number };
  /** прибавка к шансу от событий */
  bonus: number;
}
export const CARAVAN = { sheep: 10, win: 110 };
export const BAIGA = { silver: 10, win: 50, bedel: 6 };
export const ZIMOVYE = { sheep: 8 };

export const hasBet = (s: State, id: BetId) => s.bets.some((b) => b.id === id);

export function betChance(s: State, b: Bet): number {
  let p = 0;
  if (b.id === 'caravan') p = pathLevel(s, 'sauda') >= 3 ? 0.85 : pathLevel(s, 'sauda') >= 2 ? 0.8 : 0.6;
  if (b.id === 'baiga') {
    const t = pathLevel(s, 'tabun');
    p = 0.25 + (t >= 2 ? 0.25 : 0) + (t >= 3 ? 0.15 : 0) + (s.flags.trained ? 0.1 : 0);
  }
  if (b.id === 'zimovye') p = 0.4 + 0.15 * pathLevel(s, 'ru');
  return Math.min(0.95, Math.max(0.05, p + b.bonus));
}

type Add = (icon: string, text: string, n?: number) => void;

/** решить ставки, срок которых — этот ход */
export function resolveBets(s: State, add: Add): void {
  for (const b of s.bets.filter((x) => x.due === s.turn)) {
    const win = chance(s, betChance(s, b));
    if (b.id === 'caravan') {
      if (win) { s.silver += CARAVAN.win; add('🐫', 'караван вернулся из Бухары', CARAVAN.win); }
      else add('🐫', `караван пропал в пути (−${CARAVAN.sheep}🐑)`);
    }
    if (b.id === 'baiga') {
      if (win) { s.silver += BAIGA.win; s.bedel += BAIGA.bedel; add('🏇', `байга: твой конь первый! (+${BAIGA.bedel}🤝)`, BAIGA.win); }
      else add('🏇', 'байга: твой конь не первый');
      delete s.flags.trained;
    }
    if (b.id === 'zimovye') {
      if (win) { s.flags.goodWinter = 1; add('⚖️', 'съезд биев: лучшее зимовье твоё'); }
      else add('⚖️', `съезд биев: зимовье отдали другим (−${ZIMOVYE.sheep}🐑)`);
    }
  }
  s.bets = s.bets.filter((x) => x.due !== s.turn);
}

/** конец игры: что не успело решиться — вернуть */
export function refundBets(s: State, add: Add): void {
  for (const b of s.bets) {
    s.sheep += b.stake.sheep ?? 0;
    s.silver += b.stake.silver ?? 0;
    add('↩️', 'ставка не успела — вернули');
  }
  s.bets = [];
}

export const BET_ACTS: Act[] = [
  {
    id: 'bet_caravan', obj: 'bazaar', name: 'Караван в Бухару', seasons: [0, 1, 2], dela: 1,
    why: (s) =>
      pathLevel(s, 'sauda') < 1 ? 'нужна Торговля 1' : hasBet(s, 'caravan') ? 'караван уже в пути' : s.sheep < CARAVAN.sheep ? `нужно ${CARAVAN.sheep}🐑` : null,
    hint: (s) => `−${CARAVAN.sheep}🐑 → через 2 сезона +${CARAVAN.win}🪙 · шанс ${Math.round(betChance(s, { id: 'caravan', due: 0, stake: {}, bonus: 0 }) * 100)}%`,
    apply: (s) => { s.sheep -= CARAVAN.sheep; s.bets.push({ id: 'caravan', due: s.turn + 2, stake: { sheep: CARAVAN.sheep }, bonus: 0 }); },
  },
  {
    id: 'bet_baiga', obj: 'horses', name: 'Записать коня на большую байгу', seasons: [0], dela: 0,
    why: (s) => (pathLevel(s, 'tabun') < 1 ? 'нужен Табун 1' : s.silver < BAIGA.silver ? `нужно ${BAIGA.silver}🪙` : null),
    hint: (s) => `−${BAIGA.silver}🪙 → осенью +${BAIGA.win}🪙 +${BAIGA.bedel}🤝 · шанс ${Math.round(betChance(s, { id: 'baiga', due: 0, stake: {}, bonus: 0 }) * 100)}%`,
    apply: (s) => { s.silver -= BAIGA.silver; s.bets.push({ id: 'baiga', due: s.turn + 2, stake: { silver: BAIGA.silver }, bonus: 0 }); },
  },
  {
    id: 'train', obj: 'horses', name: 'Тренировать скакуна', seasons: [1], dela: 1,
    why: (s) => (hasBet(s, 'baiga') ? null : 'нет ставки на байгу'),
    hint: () => 'шанс на байге +10%',
    apply: (s) => { s.flags.trained = 1; },
  },
  {
    id: 'bet_zimovye', obj: 'family', name: 'Спор за зимовье на съезде биев', seasons: [1, 2], dela: 1,
    why: (s) =>
      pathLevel(s, 'ru') < 1 ? 'нужен Род 1' : s.flags.zimovye !== undefined ? 'уже спорил' : s.sheep < ZIMOVYE.sheep ? `нужно ${ZIMOVYE.sheep}🐑` : null,
    hint: (s) => `−${ZIMOVYE.sheep}🐑 подарков → лучшее зимовье до конца игры · шанс ${Math.round(betChance(s, { id: 'zimovye', due: 0, stake: {}, bonus: 0 }) * 100)}%`,
    apply: (s) => { s.sheep -= ZIMOVYE.sheep; s.flags.zimovye = s.turn; s.bets.push({ id: 'zimovye', due: s.turn + 1, stake: { sheep: ZIMOVYE.sheep }, bonus: 0 }); },
  },
];
