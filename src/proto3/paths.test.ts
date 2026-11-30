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
