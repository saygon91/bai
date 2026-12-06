import { describe, expect, it } from 'vitest';
import { ACTS, actState, doAct, newGame, value, type State, type StartId } from './sim';
import { pathsWorth, upgradeWhy } from './paths';

/** партия в фазе дел, с нужными полями */
export function at(start: StartId, patch: Partial<State> = {}): State {
  const s = newGame(start, 7);
  return { ...s, phase: 'act', event: null, eventResult: null, used: 0, done: [], ...patch };
}

describe('пути и уровни', () => {
  it('старт даёт свой путь', () => {
    expect(newGame('zhylqy', 1).paths).toEqual({ otara: 0, tabun: 1, sauda: 0, ru: 0 });
    expect(newGame('zhetim', 1).paths.otara).toBe(1);
    expect(newGame('mirza', 1).paths.ru).toBe(1);
  });

  it('подъём пути тратит цену и руку', () => {
    const s = at('zhetim', { silver: 40, turn: 0 });
    const t = doAct(s, 'up_otara');
    expect(t.paths.otara).toBe(2);
    expect(t.silver).toBe(0);
    expect(t.used).toBe(1);
  });

  it('нет денег — причина', () => {
    const s = at('zhetim', { silver: 10 });
    expect(upgradeWhy(s, 'sauda')).toBe('нужно 15🪙');
  });

  it('уровень в богатство', () => {
    const s = at('zhetim', { silver: 40, turn: 0 });
    const t = doAct(s, 'up_otara');
    expect(value(t)).toBe(value(s));
    expect(pathsWorth(t) - pathsWorth(s)).toBe(6); // 40🪙 ушли (−6), ур. 2 отары пришёл (+6)
  });

  it('зимой путь не поднять', () => {
    const s = at('zhetim', { silver: 40, turn: 3 });
    const up = ACTS.find((a) => a.id === 'up_otara')!;
    expect(actState(s, up).why).toBe('не сезон');
  });
});

import { endSeason, eventById, foalsExpected, kinHelp, lambsExpected, nextSeason, sheepBuyPrice, sheepPrice, shearSilver } from './sim';

const line = (s: State, word: string) => s.report.find((l) => l.text.includes(word));

describe('рутина сама и доход путей', () => {
  it('окота и случки как дел больше нет', () => {
    expect(ACTS.find((a) => a.id === 'lambing')).toBeUndefined();
    expect(ACTS.find((a) => a.id === 'foals')).toBeUndefined();
  });

  it('ягнята: норма и баран', () => {
    const base = at('zhylqy', { sheep: 20, fat: 0.5 });
    expect(lambsExpected(base)).toBe(16);
    expect(lambsExpected({ ...base, paths: { ...base.paths, otara: 1 } })).toBe(20); // 20 × 1.1 × 0.9
  });

  it('жеребята: норма и наставник', () => {
    const s = at('zhetim');
    expect(foalsExpected({ ...s, horses: 2, paths: { ...s.paths, tabun: 1 } })).toBe(1);
    expect(foalsExpected({ ...s, horses: 5 })).toBe(1);
    expect(foalsExpected({ ...s, horses: 5, paths: { ...s.paths, tabun: 1 } })).toBe(2);
  });

  it('тонкорунная порода: стрижка дороже', () => {
    const s = at('zhetim', { sheep: 30 });
    expect(shearSilver({ ...s, paths: { ...s.paths, otara: 2 } })).toBe(PAY.shearMult * Math.round(30 * 0.3));
  });

  it('кошма: зимой серебро и одна рука занята', () => {
    const s = at('zhetim', { sheep: 40, turn: 3, hay: 100 });
    s.paths.otara = 3;
    expect(line(endSeason(s), 'кошм')?.n).toBe(40 * PAY.koshmaPerSheep);
    const autumn = at('zhetim', { turn: 2, people: [{ name: 'Арман', role: 'hero' }] });
    autumn.paths.otara = 3;
    autumn.phase = 'report';
    const w = nextSeason(autumn);
    expect(w.used).toBe(1);
    const done = endSeason({ ...w, phase: 'act', event: null });
    expect(done.phase).toBe('report');
  });

  it('лавка, кумыс, бий, старшина', () => {
    const shop = at('zhetim', { turn: 1 });
    shop.paths.sauda = 3;
    expect(line(endSeason(shop), 'лавк')?.n).toBe(PAY.lavka);

    const kumys = at('zhetim', { turn: 1, horses: 6 });
    kumys.paths.tabun = 3;
    const k = endSeason(kumys);
    expect(line(k, 'кумыс')?.n).toBe(6 * PAY.kumysPerHorse);
    expect(k.bedel - kumys.bedel).toBe(2);

    const bi = at('zhetim', { turn: 2 });
    bi.paths.ru = 2;
    const b = endSeason(bi);
    expect(line(b, 'суд')?.n).toBe(PAY.biSilver);
    expect(b.bedel - bi.bedel).toBe(2);

    const elder = at('zhetim', { turn: 0, sheep: 0 });
    elder.paths.ru = 3;
    const e = endSeason(elder);
    expect(line(e, 'старшин')?.n).toBe(PAY.elderSheep);
    expect(e.bedel - elder.bedel).toBe(3);
  });

  it('знакомство с Әлімом: продаёшь на 1🪙 дороже, пока он не в обиде', () => {
    const s = at('zhetim', { turn: 1 });
    const sell = sheepPrice(s);
    const buy = sheepBuyPrice(s);
    s.paths.sauda = 1;
    expect(sheepPrice(s)).toBe(sell + 1);
    expect(sheepBuyPrice(s)).toBe(buy);
    expect(sheepBuyPrice(s)).toBeGreaterThanOrEqual(sheepPrice(s)); // купить и тут же продать не даёт серебра
    s.rel.alim = -1;
    expect(sheepPrice(s)).toBe(sell);
    expect(sheepBuyPrice(s)).toBe(buy);
  });

  it('аксакалы: помощь рода с 10🤝 и больше', () => {
    const s = at('zhetim', { bedel: 10 });
    const kin = ACTS.find((a) => a.id === 'kin')!;
    expect(actState(s, kin).ok).toBe(false);
    s.paths.ru = 1;
    expect(actState(s, kin).ok).toBe(true);
    expect(doAct(s, 'kin').sheep - s.sheep).toBe(kinHelp(s) + PAY.kinBonus);
    const m = at('mirza', { bedel: 20 });
    m.paths.ru = 0;
    expect(doAct(m, 'kin').sheep - m.sheep).toBe(kinHelp(m));
  });

  it('бий решает свои споры даром', () => {
    const s = at('zhetim', { sheep: 10, horses: 3 });
    s.paths.ru = 2;
    const c = eventById('thief').choices[1];
    expect(c.why?.({ ...s, sheep: 0 }) ?? null).toBeNull();
    const t = structuredClone(s);
    c.apply(t);
    expect(t.sheep).toBe(10);
  });
});

import { YEARS, winterForecast } from './sim';
import { CARAVAN, PAY, betChance, resolveBets, type Bet } from './paths';

const bet = (id: Bet['id'], due: number, stake: Bet['stake'] = {}): Bet => ({ id, due, stake, bonus: 0 });

describe('ставки', () => {
  it('шансы по уровням', () => {
    const s = at('zhetim');
    s.paths.sauda = 1;
    expect(betChance(s, bet('caravan', 2))).toBeCloseTo(0.6);
    s.paths.sauda = 2;
    expect(betChance(s, bet('caravan', 2))).toBeCloseTo(0.8);
    s.paths.sauda = 3;
    expect(betChance(s, bet('caravan', 2))).toBeCloseTo(0.85);
    s.paths.tabun = 1;
    expect(betChance(s, bet('baiga', 2))).toBeCloseTo(0.25);
    s.paths.tabun = 3;
    s.flags.trained = 1;
    expect(betChance(s, bet('baiga', 2))).toBeCloseTo(0.75);
    s.paths.ru = 2;
    expect(betChance(s, bet('zimovye', 2))).toBeCloseTo(0.7);
  });

  it('караван: мало овец — причина', () => {
    const s = at('zhetim', { sheep: 8 });
    s.paths.sauda = 1;
    expect(actState(s, ACTS.find((a) => a.id === 'bet_caravan')!).why).toBe('нужно 10🐑');
  });

  it('второй караван, пока первый в пути, — нельзя', () => {
    const s = at('zhetim', { sheep: 30 });
    s.paths.sauda = 1;
    const t = doAct(s, 'bet_caravan');
    expect(t.sheep).toBe(20);
    expect(t.bets).toHaveLength(1);
    const t2 = { ...t, used: 0, done: [] };
    expect(actState(t2, ACTS.find((a) => a.id === 'bet_caravan')!).why).toBe('караван уже в пути');
  });

  it('караван возвращается примерно с объявленным шансом', () => {
    let wins = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const s = at('zhetim', { seed: 1000 + i * 7919, turn: 2, silver: 0 });
      s.paths.sauda = 2;
      s.bets = [bet('caravan', 2, { sheep: 10 })];
      const rep: { text: string; n?: number }[] = [];
      resolveBets(s, (_icon, text, n) => rep.push({ text, n }));
      expect(s.bets).toHaveLength(0);
      if (s.silver === CARAVAN.win) { wins++; expect(rep[0].text).toContain('караван вернулся'); }
      else expect(rep[0].text).toContain('караван пропал');
    }
    expect(Math.abs(wins / N - 0.8)).toBeLessThan(0.08);
  });

  it('выигранное зимовье: зимой гибнет меньше и тебін больше', () => {
    const s = at('zhetim', { sheep: 60, hay: 0, turn: 2 });
    const before = winterForecast(s);
    s.flags.goodWinter = 1;
    const after = winterForecast(s);
    expect(after.pasture).toBeGreaterThan(before.pasture);
    expect(after.die).toBeLessThan(before.die);
  });

  it('ставка не успела к концу игры — вернули', () => {
    const s = at('zhetim', { turn: YEARS * 4 - 1, sheep: 5, hay: 100 });
    s.bets = [bet('caravan', YEARS * 4 + 1, { sheep: 10 })];
    const t = endSeason(s);
    expect(line(t, 'не успела')).toBeTruthy();
    expect(t.bets).toHaveLength(0);
    expect(t.sheep).toBeGreaterThanOrEqual(s.sheep + 10 - 3); // вернули 10🐑 (минус возможные зимние потери)
  });

  it('саун Есіма — ставка Отары', () => {
    const e = eventById('saunOffer');
    const s = at('zhylqy', { turn: 1 });
    expect(e.when(s)).toBe(false);
    s.paths.otara = 2;
    expect(e.when(s)).toBe(true);
    expect(e.when(at('zhetim', { turn: 0 }))).toBe(true);
    const t = structuredClone(s);
    e.choices[0].apply(t);
    expect(t.saun?.n).toBe(45);
  });
});

import { EVENTS } from './sim';

const weight = (s: State, id: string) => {
  const e = EVENTS.find((x) => x.id === id)!;
  return typeof e.weight === 'function' ? e.weight(s) : e.weight ?? 1;
};

describe('мягкие развилки и цепочки', () => {
  it('бий обижает Әліма: бонус Торговли пропадает', () => {
    const s = at('zhetim', { sheep: 30, silver: 30, bedel: 25, turn: 1 });
    s.paths.ru = 1;
    s.paths.sauda = 1;
    const price = sheepPrice(s);
    const t = doAct(s, 'up_ru');
    expect(t.paths.ru).toBe(2);
    expect(t.rel.alim).toBe(-1);
    expect(sheepPrice(t)).toBe(price - 1);
  });

  it('торговля обижает аксакалов: помощи рода нет', () => {
    const s = at('zhetim', { silver: 40, bedel: 30 });
    s.paths.sauda = 1;
    const t = doAct(s, 'up_sauda');
    expect(t.rel.aksakal).toBe(-1);
    expect(t.rel.tileu).toBe(-1);
    expect(actState({ ...t, used: 0 }, ACTS.find((a) => a.id === 'kin')!).why).toBe('аксакалы в обиде');
  });

  it('скакун злит Тілеу: конокрады вдвое чаще', () => {
    const s = at('zhylqy', { silver: 40, horses: 6 });
    const t = doAct(s, 'up_tabun'); // скакун стоит коня, поэтому сравниваем с тем же табуном без обиды
    expect(t.rel.tileu).toBe(-1);
    expect(weight(t, 'thief')).toBeCloseTo(weight({ ...t, rel: { ...t.rel, tileu: 0 } }, 'thief') * 2);
  });

  it('Тілеу вызывает на байгу, только если в обиде', () => {
    const s = at('zhylqy');
    s.paths.tabun = 2;
    const e = eventById('tileuRival');
    expect(e.when(s)).toBe(false);
    s.rel.tileu = -1;
    expect(e.when(s)).toBe(true);
  });

  it('разбойники: откупился — караван вернётся вернее', () => {
    const s = at('zhetim', { silver: 20 });
    s.paths.sauda = 1;
    s.bets = [{ id: 'caravan', due: 5, stake: { sheep: 10 }, bonus: 0 }];
    const e = eventById('bandits');
    expect(e.when(s)).toBe(true);
    const before = betChance(s, s.bets[0]);
    const t = structuredClone(s);
    e.choices[1].apply(t);
    expect(betChance(t, t.bets[0])).toBeCloseTo(before + 0.25);
  });

  it('емші в ауле: лечение от мора даром', () => {
    const s = at('zhetim', { silver: 0, sheep: 30 });
    const sick = eventById('sick').choices[0];
    expect(sick.why?.(s)).toBeTruthy();
    const t = structuredClone(s);
    eventById('emshi').choices[0].apply(t);
    expect(sick.why?.(t) ?? null).toBeNull();
    const u = structuredClone(t);
    sick.apply(u);
    expect(u.silver).toBe(0);
  });
});

describe('журнал', () => {
  it('подъём пути пишется тем уровнем, что взят', () => {
    const s = at('zhetim', { silver: 40, turn: 0 });
    const t = endSeason(doAct(s, 'up_ru'));
    const last = (t.journal ?? []).at(-1) ?? '';
    expect(last).toContain('Род: Аксакалы слушают');
    expect(last).not.toContain('Бий');
  });
});

import { doneLabel } from './sim';

describe('сделанное дело', () => {
  it('подписано тем, что сделали, а не следующим уровнем', () => {
    const s = at('zhylqy', { silver: 40, horses: 5 });
    const t = doAct(s, 'up_tabun');
    expect(doneLabel(t, 'up_tabun')).toBe('Табун: Скакун');
  });
});

import { jobs } from './sim';

describe('правки после ревью', () => {
  it('спор за зимовье — только летом, чтобы решился до зимы', () => {
    const s = at('mirza', { sheep: 20, turn: 2 });
    expect(actState(s, ACTS.find((a) => a.id === 'bet_zimovye')!).why).toBe('не сезон');
  });

  it('ставка, что не успеет до конца игры, закрыта', () => {
    const s = at('zhetim', { sheep: 30, turn: YEARS * 4 - 2 });
    s.paths.sauda = 1;
    expect(actState(s, ACTS.find((a) => a.id === 'bet_caravan')!).why).toBe('не успеет до конца игры');
  });

  it('рука на кошме видна как отдельное дело', () => {
    const s = at('zhetim', { turn: 3, used: 1 });
    s.paths.otara = 3;
    expect(jobs(s)[0]).toBe('koshma');
  });

  it('аксакалов можно задобрить подарком в любой сезон', () => {
    const s = at('zhetim', { sheep: 10 });
    s.rel.aksakal = -1;
    const t = doAct(s, 'gift_aksakal');
    expect(t.rel.aksakal).toBe(0);
    expect(t.sheep).toBe(5);
    expect(actState(at('zhetim'), ACTS.find((a) => a.id === 'gift_aksakal')!).ok).toBe(false);
  });
});

import { TOI_CAP, toiSlava } from './sim';

describe('оплата скотом и той', () => {
  it('скакуна можно взять тремя конями без серебра', () => {
    const s = at('zhylqy', { silver: 0, horses: 6 });
    const act = ACTS.find((a) => a.id === 'upx_tabun')!;
    expect(actState(s, act).ok).toBe(true);
    const t = doAct(s, 'upx_tabun');
    expect(t.paths.tabun).toBe(2);
    expect(t.horses).toBe(3);
    expect(t.silver).toBe(0);
  });

  it('скотом — причина, если скота мало', () => {
    const s = at('zhylqy', { silver: 0, horses: 2 });
    expect(actState(s, ACTS.find((a) => a.id === 'upx_tabun')!).why).toBe('нужно 3🐎');
  });

  it('барана можно взять овцами', () => {
    const s = at('zhylqy', { silver: 0, sheep: 10 });
    const t = doAct(s, 'upx_otara');
    expect(t.paths.otara).toBe(1);
    expect(t.sheep).toBe(3);
  });

  it('слава тоя не выше потолка', () => {
    const s = at('zhylqy', { fat: 1, yurt: 3, bedel: 90 });
    expect(toiSlava(s, false)).toBeLessThanOrEqual(TOI_CAP / 2);
    expect(toiSlava(s, true)).toBe(TOI_CAP);
  });
});

import { choiceLambCost, lambCost } from './sim';

describe('весенние траты овцами', () => {
  it('юрта весной уносит ягнят', () => {
    const s = at('zhylqy', { sheep: 30, yurt: 1, turn: 0, fat: 0.5 });
    expect(lambCost(s, 'yurt')).toBe(lambsExpected(s) - lambsExpected({ ...s, sheep: 5 }));
    expect(lambCost(s, 'yurt')).toBeGreaterThan(15);
  });
  it('летом ягнят не уносит', () => {
    const s = at('zhylqy', { sheep: 30, yurt: 1, turn: 1 });
    expect(lambCost(s, 'yurt')).toBe(0);
  });
  it('дело без овец — ноль', () => {
    const s = at('zhylqy', { sheep: 30, turn: 0 });
    expect(lambCost(s, 'guard')).toBe(0);
  });
  it('выбор в событии весной тоже считается', () => {
    const s = { ...at('zhylqy', { sheep: 20, turn: 0, phase: 'event' }), event: 'baby' };
    expect(choiceLambCost(s, 0)).toBeGreaterThan(0); // той стоит 4🐑
    expect(choiceLambCost(s, 1)).toBe(0);
  });
});
