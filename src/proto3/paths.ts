// Пути развития: во что вкладываешься. Правило: на верхнем уровне этого модуля
// не вызывать функции из sim.ts (модули ссылаются друг на друга) — только внутри функций.
import { STARTS, YEARS, chance, season, type Act, type Ev, type Obj, type State } from './sim';

export type PathId = 'otara' | 'tabun' | 'sauda' | 'ru';

/** отдача уровней — подобрана ботами (scripts/proto3-bot.ts) */
export const PAY = {
  shearMult: 3, // Отара 2: стрижка ×N
  koshmaPerSheep: 1, // Отара 3: 🪙 за овцу зимой
  kumysPerHorse: 2, // Табун 3: 🪙 за коня летом
  lavka: 10, // Торговля 3: 🪙 за сезон
  kinBonus: 5, // Род 1: +🐑 к помощи рода
  biSilver: 6, biSheep: 5, // Род 2: осенний суд
  elderSheep: 12, // Род 3: весной от соседей
};
export const PATH_IDS: PathId[] = ['otara', 'tabun', 'sauda', 'ru'];

export interface Level {
  name: string;
  cost: { silver?: number; sheep?: number; horses?: number };
  needBedel?: number;
  /** то же скотом — для того, у кого скот есть, а серебра нет */
  alt?: { sheep?: number; horses?: number };
  /** что даёт уровень */
  text: string;
}

export const PATHS: Record<PathId, { name: string; obj: Obj; levels: [Level, Level, Level] }> = {
  otara: {
    name: 'Отара', obj: 'herd',
    levels: [
      { name: 'Баран-производитель', cost: { silver: 30 }, alt: { sheep: 7 }, text: 'ягнят больше на пятую часть' },
      { name: 'Тонкорунная порода', cost: { silver: 40 }, alt: { sheep: 9 }, text: 'стрижка втрое дороже' },
      { name: 'Кошма', cost: { silver: 30 }, alt: { sheep: 7 }, text: 'зимой +1🪙 за каждую овцу, но одна рука зимой валяет войлок' },
    ],
  },
  tabun: {
    name: 'Табун', obj: 'horses',
    levels: [
      { name: 'Наставник-табунщик', cost: { silver: 20 }, alt: { horses: 1 }, text: 'жеребят вдвое больше' },
      { name: 'Скакун', cost: { horses: 1, silver: 20 }, alt: { horses: 3 }, text: 'с ним можно выиграть большую байгу' },
      { name: 'Кумыс', cost: { silver: 30 }, alt: { horses: 2 }, text: 'каждое лето +2🪙 за коня и +2🤝' },
    ],
  },
  sauda: {
    name: 'Торговля', obj: 'bazaar',
    levels: [
      { name: 'Знакомство с Әлімом', cost: { silver: 15 }, alt: { sheep: 4 }, text: 'овец продаёшь на 1🪙 дороже' },
      { name: 'Охрана каравана', cost: { silver: 20 }, alt: { sheep: 5 }, text: 'караван реже пропадает' },
      { name: 'Лавка на базаре', cost: { silver: 50 }, alt: { sheep: 12 }, text: 'каждый сезон +10🪙' },
    ],
  },
  ru: {
    name: 'Род', obj: 'family',
    levels: [
      { name: 'Аксакалы слушают', cost: { silver: 10 }, alt: { sheep: 3 }, text: 'помощь рода на 5🐑 больше и уже с 10🤝' },
      { name: 'Бий', cost: { silver: 25 }, alt: { sheep: 7 }, needBedel: 15, text: 'осенью судишь: +5🐑 +6🪙 +2🤝; свои споры решаешь даром' },
      { name: 'Старшина', cost: { silver: 40 }, alt: { sheep: 12 }, text: 'каждую весну соседи дают +12🐑 и +3🤝' },
    ],
  },
};

export const pathLevel = (s: State, p: PathId) => s.paths[p] ?? 0;
export const nextLevel = (s: State, p: PathId): Level | null => PATHS[p].levels[pathLevel(s, p)] ?? null;

export function costText(c: Level['cost']): string {
  return [c.silver && `${c.silver}🪙`, c.sheep && `${c.sheep}🐑`, c.horses && `${c.horses}🐎`].filter(Boolean).join(' + ');
}

function costWhy(s: State, c: Level['cost']): string | null {
  if ((c.silver ?? 0) > s.silver) return `нужно ${c.silver}🪙`;
  if ((c.sheep ?? 0) > s.sheep) return `нужно ${c.sheep}🐑`;
  if ((c.horses ?? 0) > s.horses) return `нужно ${c.horses}🐎`;
  return null;
}

/** почему нельзя поднять путь; withStock — платить скотом */
export function upgradeWhy(s: State, p: PathId, withStock = false): string | null {
  const l = nextLevel(s, p);
  if (!l) return 'путь пройден';
  if (withStock && !l.alt) return 'только за серебро';
  if (l.needBedel && s.bedel < l.needBedel) return `нужно ${l.needBedel}🤝`;
  return costWhy(s, withStock ? l.alt! : l.cost);
}

function pay(s: State, c: Level['cost']) {
  s.silver -= c.silver ?? 0;
  s.sheep -= c.sheep ?? 0;
  s.horses -= c.horses ?? 0;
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

function upAct(p: PathId, withStock: boolean): Act {
  return {
    id: `${withStock ? 'upx' : 'up'}_${p}`,
    obj: PATHS[p].obj,
    name: (s: State) => {
      const l = nextLevel(s, p);
      return l ? `${PATHS[p].name}: ${l.name}${withStock ? ' (скотом)' : ''}` : `${PATHS[p].name}: путь пройден`;
    },
    seasons: [0, 1, 2],
    dela: 1,
    why: (s: State) => upgradeWhy(s, p, withStock),
    hint: (s: State) => {
      const l = nextLevel(s, p);
      if (!l) return '';
      return `−${costText(withStock && l.alt ? l.alt : l.cost)} · ${l.text}`;
    },
    apply: (s: State) => {
      const l = nextLevel(s, p)!;
      pay(s, withStock ? l.alt! : l.cost);
      s.paths[p] = pathLevel(s, p) + 1;
      forkOnUpgrade(s, p, s.paths[p]);
    },
  };
}

/** подъём пути: за серебро и скотом */
export const PATH_ACTS: Act[] = (Object.keys(PATHS) as PathId[]).flatMap((p) => [upAct(p, false), upAct(p, true)]);

/** кошма (Отара 3): зимой одна рука занята */
export const winterBusy = (s: State) => (pathLevel(s, 'otara') >= 3 ? 1 : 0);

/** доход уровней путей за сезон */
export function pathSeasonIncome(s: State, add: (icon: string, text: string, n?: number) => void): void {
  const se = season(s);
  if (se === 3 && pathLevel(s, 'otara') >= 3) {
    const n = s.sheep * PAY.koshmaPerSheep;
    if (n) { s.silver += n; add('🧶', 'кошма продана', n); }
  }
  if (se === 1 && pathLevel(s, 'tabun') >= 3) {
    const n = s.horses * PAY.kumysPerHorse;
    s.silver += n; s.bedel += 2;
    add('🥛', 'кумыс (+2🤝)', n);
  }
  if (pathLevel(s, 'sauda') >= 3) { s.silver += PAY.lavka; add('🏪', 'лавка на базаре', PAY.lavka); }
  if (se === 2 && pathLevel(s, 'ru') >= 2) { s.silver += PAY.biSilver; s.sheep += PAY.biSheep; s.bedel += 2; add('⚖️', `суд бия (+${PAY.biSheep}🐑 +2🤝)`, PAY.biSilver); }
  if (se === 0 && pathLevel(s, 'ru') >= 3) { s.sheep += PAY.elderSheep; s.bedel += 3; add('👴', 'старшина: дары соседей (+3🤝)', PAY.elderSheep); }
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
export const CARAVAN = { sheep: 10, win: 240 };
export const BAIGA = { silver: 10, win: 30, horses: 2, bedel: 6 };
export const ZIMOVYE = { sheep: 8 };

export const hasBet = (s: State, id: BetId) => s.bets.some((b) => b.id === id);
/** через сколько ходов решается ставка */
const BET_TURNS: Record<BetId, number> = { caravan: 2, baiga: 2, zimovye: 1 };
/** ставка не решится до конца игры */
const tooLate = (s: State, id: BetId) => (s.turn + BET_TURNS[id] > YEARS * 4 - 1 ? 'не успеет до конца игры' : null);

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
      if (win) { s.silver += BAIGA.win; s.horses += BAIGA.horses; s.bedel += BAIGA.bedel; add('🏇', `байга: твой конь первый! (+${BAIGA.horses}🐎 +${BAIGA.bedel}🤝)`, BAIGA.win); }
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
      pathLevel(s, 'sauda') < 1 ? 'нужна Торговля 1' : hasBet(s, 'caravan') ? 'караван уже в пути' : tooLate(s, 'caravan') ?? (s.sheep < CARAVAN.sheep ? `нужно ${CARAVAN.sheep}🐑` : null),
    hint: (s) => `−${CARAVAN.sheep}🐑 → через 2 сезона +${CARAVAN.win}🪙 · шанс ${Math.round(betChance(s, { id: 'caravan', due: 0, stake: {}, bonus: 0 }) * 100)}%`,
    apply: (s) => { s.sheep -= CARAVAN.sheep; s.bets.push({ id: 'caravan', due: s.turn + BET_TURNS.caravan, stake: { sheep: CARAVAN.sheep }, bonus: 0 }); },
  },
  {
    id: 'bet_baiga', obj: 'horses', name: 'Записать коня на большую байгу', seasons: [0], dela: 0,
    why: (s) => (pathLevel(s, 'tabun') < 1 ? 'нужен Табун 1' : tooLate(s, 'baiga') ?? (s.silver < BAIGA.silver ? `нужно ${BAIGA.silver}🪙` : null)),
    hint: (s) =>
      `−${BAIGA.silver}🪙 → осенью +${BAIGA.horses}🐎 +${BAIGA.win}🪙 +${BAIGA.bedel}🤝 · шанс ${Math.round(betChance(s, { id: 'baiga', due: 0, stake: {}, bonus: 0 }) * 100)}%` +
      (pathLevel(s, 'tabun') < 2 ? ' · со скакуном 50%' : ''),
    apply: (s) => { s.silver -= BAIGA.silver; s.bets.push({ id: 'baiga', due: s.turn + BET_TURNS.baiga, stake: { silver: BAIGA.silver }, bonus: 0 }); },
  },
  {
    id: 'gift_aksakal', obj: 'family', name: 'Подарок аксакалам', seasons: [0, 1, 2, 3], dela: 0,
    why: (s) => (s.rel.aksakal >= 0 ? 'аксакалы не в обиде' : s.sheep < 5 ? 'нужно 5🐑' : null),
    hint: () => '−5🐑 → род снова поможет',
    apply: (s) => { s.sheep -= 5; s.rel.aksakal = 0; },
  },
  {
    id: 'train', obj: 'horses', name: 'Тренировать скакуна', seasons: [1], dela: 1,
    why: (s) => (hasBet(s, 'baiga') ? null : 'нет ставки на байгу'),
    hint: () => 'шанс на байге +10%',
    apply: (s) => { s.flags.trained = 1; },
  },
  {
    // летом: съезд решает осенью, до зимы
    id: 'bet_zimovye', obj: 'family', name: 'Спор за зимовье на съезде биев', seasons: [1], dela: 1,
    why: (s) =>
      pathLevel(s, 'ru') < 1 ? 'нужен Род 1' : s.flags.zimovye !== undefined ? 'уже спорил' : tooLate(s, 'zimovye') ?? (s.sheep < ZIMOVYE.sheep ? `нужно ${ZIMOVYE.sheep}🐑` : null),
    hint: (s) => `−${ZIMOVYE.sheep}🐑 подарков → лучшее зимовье до конца игры · шанс ${Math.round(betChance(s, { id: 'zimovye', due: 0, stake: {}, bonus: 0 }) * 100)}%`,
    apply: (s) => { s.sheep -= ZIMOVYE.sheep; s.flags.zimovye = s.turn; s.bets.push({ id: 'zimovye', due: s.turn + BET_TURNS.zimovye, stake: { sheep: ZIMOVYE.sheep }, bonus: 0 }); },
  },
];

// ---------- мягкие развилки и цепочки событий ----------
const relDown = (s: State, who: keyof State['rel']) => { s.rel[who] = Math.max(-2, s.rel[who] - 1); };

/** подъём одного пути задевает людей, нужных другому */
export function forkOnUpgrade(s: State, p: PathId, level: number): void {
  if (level !== 2) return;
  if (p === 'ru') relDown(s, 'alim');
  if (p === 'sauda') { relDown(s, 'aksakal'); relDown(s, 'tileu'); }
  if (p === 'tabun') relDown(s, 'tileu');
}

const busy = (s: State) => (s.used >= s.people.length ? 'нет рук' : null);

export const PATH_EVENTS: Ev[] = [
  {
    id: 'alimJudge', icon: '⚖️', title: 'Әлім пришёл на суд', urgent: true, once: true,
    text: () => 'Ты судил родню купца Әліма, он обижен. Теперь он сам судится с соседом и просит решить в его пользу.',
    when: (s) => pathLevel(s, 'ru') >= 2 && s.rel.alim < 0,
    choices: [
      { label: 'Подсудить Әліму (−6🤝)', apply: (s) => { s.rel.alim = 0; s.bedel -= 6; return 'Әлім снова друг. Люди шепчутся о бие. −6🤝'; } },
      { label: 'Судить честно (+3🤝)', apply: (s) => { s.bedel += 3; return 'Люди уважают. Әлім затаил обиду. +3🤝'; } },
    ],
  },
  {
    id: 'aksakalGrumble', icon: '👴', title: 'Аксакалы ворчат', urgent: true, once: true,
    text: () => '«Торгаш, а не степняк», — говорят старики. Помощи рода не жди.',
    when: (s) => s.rel.aksakal < 0,
    choices: [
      { label: 'Подарок аксакалам (−5🐑)', why: (s) => (s.sheep < 5 ? 'нужно 5🐑' : null), apply: (s) => { s.sheep -= 5; s.rel.aksakal = 0; return 'Старики смягчились.'; } },
      { label: 'Пусть ворчат', apply: () => 'Род отвернулся. Помощи не будет, пока не задобришь (подарок — в панели семьи).' },
    ],
  },
  {
    id: 'tileuRival', icon: '🏇', title: 'Тілеу вызывает', weight: 2,
    text: () => 'Тілеу злится, что твой конь обходит его рыжего. Зовёт на байгу один на один.',
    when: (s) => pathLevel(s, 'tabun') >= 2 && s.rel.tileu < 0,
    choices: [
      { label: 'Уступить нарочно (−3🤝)', apply: (s) => { s.rel.tileu = 0; s.bedel -= 3; return 'Тілеу доволен и забыл обиду. −3🤝'; } },
      {
        label: 'Мириться через бия', why: (s) => (pathLevel(s, 'ru') >= 2 ? null : 'нужен Род 2'),
        apply: (s) => { s.rel.tileu = 0; return 'Ты сам бий — рассудил миром.'; },
      },
      {
        label: 'Принять вызов',
        apply: (s) => {
          if (chance(s, 0.5)) { s.silver += 20; s.bedel += 4; return 'Твой конь первый! +20🪙 +4🤝. Тілеу злее прежнего.'; }
          s.horses = Math.max(0, s.horses - 1); return 'Рыжий первый. Конь — проигрыш. −1🐎';
        },
      },
    ],
  },
  {
    id: 'bandits', icon: '🗡', title: 'Разбойники на дороге', weight: 2,
    text: () => 'Слух: на бухарской дороге шайка. Твой караван ещё в пути.',
    when: (s) => hasBet(s, 'caravan'),
    choices: [
      { label: 'Послать джигита (1 рука)', why: busy, apply: (s) => { s.used++; bump(s, 'caravan', 0.15); return 'Джигит догнал караван. Шанс +15%.'; } },
      { label: 'Откупиться (−10🪙)', why: (s) => (s.silver < 10 ? 'нужно 10🪙' : null), apply: (s) => { s.silver -= 10; bump(s, 'caravan', 0.25); return 'Атаман взял серебро. Шанс +25%.'; } },
      { label: 'Пусть повезёт', apply: () => 'Остаётся ждать.' },
    ],
  },
  {
    id: 'alimScale', icon: '⚖️', title: 'Әлім и весы', weight: 1,
    text: () => 'Ты видел, как Әлім обвесил покупателя. Он просит промолчать и делится выручкой.',
    when: (s) => pathLevel(s, 'sauda') >= 1,
    choices: [
      { label: 'Промолчать (+10🪙, −3🤝)', apply: (s) => { s.silver += 10; s.bedel -= 3; s.rel.alim = Math.min(2, s.rel.alim + 1); return 'Әлім благодарен. Совесть ноет. −3🤝'; } },
      { label: 'Сказать людям (+4🤝)', apply: (s) => { s.bedel += 4; relDown(s, 'alim'); return 'Люди благодарны. Әлім обижен.'; } },
    ],
  },
  {
    id: 'emshi', icon: '🌿', title: 'Ученик емші', once: true, weight: 1,
    text: () => 'Молодой лекарь скота просится пожить в ауле.',
    when: (s) => pathLevel(s, 'otara') >= 1,
    choices: [
      { label: 'Приютить (−3🐑)', why: (s) => (s.sheep < 3 ? 'нужно 3🐑' : null), apply: (s) => { s.sheep -= 3; s.flags.emshi = s.turn; return 'Теперь мор лечим даром.'; } },
      { label: 'Не нужно', apply: () => 'Ушёл в другой аул.' },
    ],
  },
];

function bump(s: State, id: BetId, by: number) {
  for (const b of s.bets) if (b.id === id) b.bonus += by;
}
