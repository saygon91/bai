// Пути развития: во что вкладываешься. Правило: на верхнем уровне этого модуля
// не вызывать функции из sim.ts (модули ссылаются друг на друга) — только внутри функций.
import { STARTS, season, type Act, type Obj, type State } from './sim';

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
