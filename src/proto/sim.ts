/** Прототип главного цикла. Одно решение за ход: куда кочевать. Модель нарочно маленькая. */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Grass = 'good' | 'mid' | 'poor';
export type Snow = 'light' | 'deep' | 'zhut';

export interface Camp {
  id: string;
  name: string;
  x: number;
  y: number;
  grass: Grass;
  wolves: boolean;
  water: boolean;
  snow: Snow;
  shelter: boolean;
  signs: string[];
  /** уже бывали — свойства известны */
  known: boolean;
}

export interface Sign {
  id: string;
  text: string;
  icon: string;
  /** правдив ли признак для этой стоянки (для счётчика «верно / всего») */
  truth(c: Camp): boolean;
  /** вероятность появиться */
  p(c: Camp, s: Season): number;
  season?: 'warm' | 'winter';
}

export const SIGNS: Sign[] = [
  { id: 'kovyl', text: 'Ковыль по пояс', icon: '🌾', truth: (c) => c.grass === 'good', p: (c) => (c.grass === 'good' ? 0.75 : c.grass === 'mid' ? 0.25 : 0.08), season: 'warm' },
  { id: 'polyn', text: 'Полынь да типчак', icon: '🍂', truth: (c) => c.grass === 'poor', p: (c) => (c.grass === 'poor' ? 0.7 : c.grass === 'mid' ? 0.25 : 0.1), season: 'warm' },
  { id: 'kamysh', text: 'Камыш в низине', icon: '💧', truth: (c) => c.water, p: (c) => (c.water ? 0.65 : 0.15), season: 'warm' },
  { id: 'birds', text: 'Птицы кружат', icon: '🕊', truth: (c) => c.water || c.grass === 'good', p: (c) => (c.water || c.grass === 'good' ? 0.45 : 0.15), season: 'warm' },
  { id: 'tracks', text: 'Волчьи следы', icon: '🐾', truth: (c) => c.wolves, p: (c) => (c.wolves ? 0.7 : 0.15) },
  { id: 'bones', text: 'Кости у оврага', icon: '🦴', truth: (c) => c.wolves, p: (c) => (c.wolves ? 0.45 : 0.1) },
  { id: 'wind', text: 'Ветер сдувает снег', icon: '🌬', truth: (c) => c.snow === 'light', p: (c) => (c.snow === 'light' ? 0.7 : 0.2), season: 'winter' },
  { id: 'drifts', text: 'Сугробы в ложбинах', icon: '❄️', truth: (c) => c.snow !== 'light', p: (c) => (c.snow !== 'light' ? 0.65 : 0.2), season: 'winter' },
  { id: 'ice', text: 'Наст звенит под копытом', icon: '🧊', truth: (c) => c.snow === 'zhut', p: (c) => (c.snow === 'zhut' ? 0.75 : 0.08), season: 'winter' },
  { id: 'ravine', text: 'Глубокий овраг от ветра', icon: '⛰', truth: (c) => c.shelter, p: (c) => (c.shelter ? 0.75 : 0.12), season: 'winter' },
];

export interface Upgrade {
  id: string;
  title: string;
  text: string;
  cost: number;
}

export const UPGRADES: Upgrade[] = [
  { id: 'dogs', title: 'Төбеттер — свора псов', text: 'Волки уносят втрое меньше.', cost: 15 },
  { id: 'qora', title: 'Қора — тёплый загон', text: 'Зимой гибнет на 40 % меньше.', cost: 25 },
  { id: 'berkut', title: 'Беркутчи', text: 'С высоты видит, где волки, на всех стоянках.', cost: 30 },
  { id: 'camel', title: 'Верблюды', text: 'Видишь 4 стоянки вместо 3.', cost: 20 },
  { id: 'scythe', title: 'Покосчики', text: 'Сена осенью в полтора раза больше.', cost: 15 },
  { id: 'elder', title: 'Аксакал в ауле', text: 'Подсказывает, где хорошая трава.', cost: 35 },
  { id: 'horses', title: 'Табун', text: '+2 лошади: зимой они пробивают наст для овец.', cost: 10 },
];

export const RANKS = [
  { id: 'kedei', title: 'Кедей', at: 0 },
  { id: 'sharua', title: 'Шаруа', at: 50 },
  { id: 'auqatty', title: 'Ауқатты', at: 150 },
  { id: 'bai', title: 'Бай', at: 400 },
];

export interface Result {
  campName: string;
  lines: { text: string; delta: number; kind: 'good' | 'bad' | 'info' }[];
  revealed: { sign: string; right: boolean }[];
  rankUp?: string;
  quest?: string;
}

export interface Quest {
  id: string;
  text: string;
  reward: number;
}

export interface State {
  year: number;
  season: Season;
  sheep: number;
  horses: number;
  hay: number;
  upgrades: string[];
  camp: Camp;
  options: Camp[];
  signStats: Record<string, { seen: number; right: number }>;
  phase: 'choose' | 'result' | 'shop' | 'won' | 'lost';
  result: Result | null;
  shop: Upgrade[];
  quest: Quest | null;
  turns: number;
  history: number[];
}

const NAMES = ['Ақсу', 'Көкбұлақ', 'Шоқпар', 'Бөген', 'Қарабұлақ', 'Ақтөбе', 'Сарысу', 'Ойтал', 'Қызылжар', 'Тасбұлақ', 'Жиделі', 'Талдыкөл', 'Құмкент', 'Бадам', 'Шаян', 'Ақмешіт', 'Көктерек', 'Сарыжаз', 'Жуантөбе', 'Қоғалы'];
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const chance = (p: number) => Math.random() < p;

export const SEASON_RU: Record<Season, string> = { spring: 'Көктем · весна', summer: 'Жаз · лето', autumn: 'Күз · осень', winter: 'Қыс · зима' };
const NEXT: Record<Season, Season> = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };

export function value(s: Pick<State, 'sheep' | 'horses'>): number {
  return s.sheep + s.horses * 6;
}

export function rank(s: Pick<State, 'sheep' | 'horses'>) {
  return [...RANKS].reverse().find((r) => value(s) >= r.at)!;
}

function makeCamp(season: Season, slot: number, total: number): Camp {
  const angle = -Math.PI / 2 + (slot - (total - 1) / 2) * (Math.PI / (total + 0.5)) * 1.6;
  const grassW: Record<Season, [number, number, number]> = { spring: [0.35, 0.4, 0.25], summer: [0.3, 0.4, 0.3], autumn: [0.25, 0.45, 0.3], winter: [0.2, 0.4, 0.4] };
  const [g, m] = grassW[season];
  const r = Math.random();
  const camp: Camp = {
    id: Math.random().toString(36).slice(2),
    name: pick(NAMES),
    x: 50 + Math.cos(angle) * 36,
    y: 58 + Math.sin(angle) * 40,
    grass: r < g ? 'good' : r < g + m ? 'mid' : 'poor',
    wolves: chance(0.35),
    water: chance(0.4),
    snow: chance(0.2) ? 'zhut' : chance(0.45) ? 'deep' : 'light',
    shelter: chance(0.4),
    signs: [],
    known: false,
  };
  const pool = SIGNS.filter((sg) => !sg.season || sg.season === (season === 'winter' ? 'winter' : 'warm'));
  const got = pool.filter((sg) => chance(sg.p(camp, season)));
  camp.signs = (got.length ? got : [pick(pool)]).slice(0, 3).map((sg) => sg.id);
  return camp;
}

function options(s: Pick<State, 'season' | 'upgrades'>): Camp[] {
  const n = s.upgrades.includes('camel') ? 4 : 3;
  return Array.from({ length: n }, (_, i) => makeCamp(s.season, i, n));
}

const QUESTS: (() => Quest)[] = [
  () => ({ id: 'winter', text: 'Пережить зиму, потеряв не больше 10 % овец', reward: 12 }),
  () => ({ id: 'grow', text: 'Довести отару до 80 овец к осени', reward: 15 }),
];

export function newGame(): State {
  const home: Camp = { ...makeCamp('spring', 0, 1), name: 'Отцовская стоянка', x: 50, y: 58, grass: 'mid', wolves: false, known: true };
  const base = { season: 'spring' as Season, upgrades: [] as string[] };
  return {
    year: 1,
    season: 'spring',
    sheep: 18,
    horses: 1,
    hay: 0,
    upgrades: [],
    camp: home,
    options: options(base),
    signStats: {},
    phase: 'choose',
    result: null,
    shop: [],
    quest: QUESTS[0](),
    turns: 0,
    history: [18],
  };
}

const CAP: Record<Grass, number> = { good: 600, mid: 220, poor: 80 };
const GRASS_RU: Record<Grass, string> = { good: 'богатая трава', mid: 'трава так себе', poor: 'скудная трава' };

/** Разыграть сезон на выбранной стоянке. stay — остаться: свойства известны, но трава вытоптана. */
export function play(s: State, target: Camp | 'stay'): State {
  const stay = target === 'stay';
  const camp: Camp = stay ? { ...s.camp, grass: s.camp.grass === 'good' ? 'mid' : 'poor', wolves: chance(0.25) ? !s.camp.wolves : s.camp.wolves } : target;
  const lines: Result['lines'] = [];
  let sheep = s.sheep;
  let horses = s.horses;
  let hay = s.hay;
  const before = sheep;
  const add = (text: string, d: number, kind: 'good' | 'bad' | 'info') => d !== 0 && lines.push({ text, delta: d, kind });

  if (s.season !== 'winter') {
    lines.push({ text: `${camp.name}: ${GRASS_RU[camp.grass]}${camp.water ? ', есть вода' : ''}`, delta: 0, kind: 'info' });
    if (s.season === 'spring') {
      const born = Math.round(sheep * { good: 0.95, mid: 0.5, poor: 0.1 }[camp.grass]);
      sheep += born;
      add('Ягнята', born, 'good');
      const foals = Math.round(horses * { good: 0.35, mid: 0.2, poor: 0 }[camp.grass] + (horses >= 2 && chance(0.4) ? 1 : 0));
      horses += foals;
      add('Жеребята (лошади)', foals, 'good');
    } else {
      const d = Math.round(sheep * { good: 0.14, mid: 0.02, poor: -0.1 }[camp.grass] * (camp.water ? 1 : camp.grass === 'good' ? 0.6 : 1.4));
      sheep += d;
      add(d >= 0 ? 'Нагул' : 'Скот худеет', d, d >= 0 ? 'good' : 'bad');
    }
    const cap = CAP[camp.grass] * (camp.water ? 1.2 : 1);
    if (sheep > cap) {
      const lost = Math.round((sheep - cap) * 0.3);
      sheep -= lost;
      add('Тесно — трава кончилась', -lost, 'bad');
    }
    if (s.season === 'autumn') {
      const h = Math.round({ good: 70, mid: 40, poor: 15 }[camp.grass] * (s.upgrades.includes('scythe') ? 1.5 : 1) * (1 + s.year * 0.25));
      hay += h;
      lines.push({ text: `Накосили сена: ${h}`, delta: 0, kind: 'info' });
    }
  } else {
    const need = Math.ceil(sheep * 0.5);
    const cover = need ? Math.min(1, hay / need) : 1;
    let rate = { light: 0.06, deep: 0.25, zhut: 0.65 }[camp.snow] * (1 - 0.5 * cover);
    if (horses >= Math.max(1, sheep * 0.08)) rate *= 0.65;
    if (camp.shelter) rate *= 0.75;
    if (s.upgrades.includes('qora')) rate *= 0.6;
    const lost = Math.round(sheep * rate);
    sheep -= lost;
    hay = Math.max(0, hay - need);
    lines.push({ text: `${camp.name}: ${{ light: 'снег неглубокий', deep: 'глубокий снег', zhut: 'ЖҰТ — наст, трава под льдом' }[camp.snow]}${camp.shelter ? ', укрытие от ветра' : ''}`, delta: 0, kind: camp.snow === 'zhut' ? 'bad' : 'info' });
    add('Холод и бескормица', -lost, 'bad');
    if (cover < 1) lines.push({ text: `Сена хватило на ${Math.round(cover * 100)} %`, delta: 0, kind: 'bad' });
  }
  let wolvesLost = 0;
  if (camp.wolves) {
    wolvesLost = Math.round(sheep * 0.2 * (s.upgrades.includes('dogs') ? 0.33 : 1) * (s.season === 'winter' ? 1.4 : 1));
    sheep -= wolvesLost;
    add('Волки', -wolvesLost, 'bad');
  }

  // признаки проверяются исходом — так игрок учится им верить или нет
  const signStats = { ...s.signStats };
  const revealed = stay
    ? []
    : camp.signs.map((id) => {
        const sg = SIGNS.find((x) => x.id === id)!;
        const right = sg.truth(camp);
        const st = signStats[id] ?? { seen: 0, right: 0 };
        signStats[id] = { seen: st.seen + 1, right: st.right + (right ? 1 : 0) };
        return { sign: sg.text, right };
      });

  // задание
  let quest = s.quest;
  let questText: string | undefined;
  if (quest) {
    const done =
      (quest.id === 'winter' && s.season === 'winter' && sheep >= before * 0.9) ||
      (quest.id === 'grow' && s.season === 'autumn' && sheep >= 80);
    const failed = quest.id === 'winter' && s.season === 'winter' && !done;
    if (done) {
      sheep += quest.reward;
      questText = `Задание выполнено: ${quest.text} (+${quest.reward} овец)`;
      quest = null;
    } else if (failed) {
      questText = `Задание не вышло: ${quest.text}`;
      quest = null;
    }
  }

  const prevRank = rank(s);
  sheep = Math.max(0, sheep);
  const next = { sheep, horses };
  const newRank = rank(next);
  const season = NEXT[s.season];
  const year = season === 'spring' ? s.year + 1 : s.year;
  const result: Result = {
    campName: camp.name,
    lines,
    revealed,
    rankUp: RANKS.indexOf(newRank) > RANKS.indexOf(prevRank) ? newRank.title : undefined,
    quest: questText,
  };
  let phase: State['phase'] = 'result';
  if (value(next) >= RANKS[3].at) phase = 'won';
  else if (value(next) < 10) phase = 'lost';
  // после хода вид центрируется на ауле: он всегда посередине, новые стоянки — вокруг
  const known: Camp = { ...camp, known: true, x: 50, y: 58 };
  if (!quest && season === 'spring') quest = pick(QUESTS)();
  return {
    ...s,
    sheep,
    horses,
    hay,
    camp: known,
    season,
    year,
    signStats,
    result,
    phase,
    quest,
    turns: s.turns + 1,
    history: [...s.history, sheep],
    options: options({ season, upgrades: s.upgrades }),
    shop: season === 'spring' ? shopOffer(s.upgrades) : [],
  };
}

function shopOffer(owned: string[]): Upgrade[] {
  const pool = UPGRADES.filter((u) => u.id === 'horses' || !owned.includes(u.id));
  const out: Upgrade[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export function afterResult(s: State): State {
  if (s.phase !== 'result') return s;
  return { ...s, phase: s.shop.length ? 'shop' : 'choose', result: null };
}

export function buy(s: State, id: string | null): State {
  if (!id) return { ...s, phase: 'choose', shop: [] };
  const u = UPGRADES.find((x) => x.id === id)!;
  if (s.sheep < u.cost) return s;
  const sheep = s.sheep - u.cost;
  const horses = id === 'horses' ? s.horses + 2 : s.horses;
  const upgrades = id === 'horses' ? s.upgrades : [...s.upgrades, id];
  return { ...s, sheep, horses, upgrades, phase: 'choose', shop: [], options: id === 'camel' ? options({ season: s.season, upgrades }) : s.options };
}

/** Подсказки улучшений: беркутчи видит волков, аксакал — траву. */
export function hint(s: State, c: Camp): string[] {
  const out: string[] = [];
  if (s.upgrades.includes('berkut')) out.push(c.wolves ? 'Беркутчи: здесь волки!' : 'Беркутчи: волков не видно');
  if (s.upgrades.includes('elder') && s.season !== 'winter') out.push(`Аксакал: ${GRASS_RU[c.grass]}`);
  return out;
}
