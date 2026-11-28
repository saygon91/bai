import { expect, test } from 'vitest';
import { choiceAffordable, drawEvents, eligibleCards, resolveEvent, type EventCard } from './events';
import { createRng } from './rng';
import { makeState } from './testState';
import { GameError } from './types';

const card = (p: Partial<EventCard>): EventCard => ({
  id: 'c',
  title: 't',
  text: 'x',
  when: {},
  weight: 1,
  choices: [{ label: 'ok', result: 'r', effects: [] }],
  ...p,
});

test('once-карточка не выпадает второй раз', () => {
  const c = card({ once: true });
  const s = drawEvents(makeState(), createRng(1), [c]);
  expect(s.pending).toEqual([{ cardId: 'c' }]);
  const later = { ...resolveEvent(s, 0, createRng(1), [c]), turn: 100 };
  expect(eligibleCards(later, [c])).toEqual([]);
});

test('кулдаун не даёт повторить карточку 12 ходов', () => {
  const c = card({});
  const s = resolveEvent(drawEvents(makeState({ turn: 5 }), createRng(1), [c]), 0, createRng(1), [c]);
  expect(eligibleCards({ ...s, turn: 16 }, [c])).toEqual([]);
  expect(eligibleCards({ ...s, turn: 17 }, [c])).toHaveLength(1);
});

test('условие по сезону и фазе соблюдается', () => {
  const c = card({ when: { seasons: ['winter'], phases: ['malai'] } });
  expect(eligibleCards(makeState({ season: 'winter', phase: 'own' }), [c])).toEqual([]);
  expect(eligibleCards(makeState({ season: 'summer', phase: 'malai' }), [c])).toEqual([]);
  expect(eligibleCards(makeState({ season: 'winter', phase: 'malai' }), [c])).toHaveLength(1);
});

test('условия по стаду, браку, матери и флагам', () => {
  const c = card({ when: { minValue: 10, married: false, motherAlive: true, flags: ['a'], notFlags: ['b'] } });
  const ok = makeState({ herd: { sheep: 10, horse: 0, camel: 0, cow: 0 }, flags: { a: true } });
  expect(eligibleCards(ok, [c])).toHaveLength(1);
  expect(eligibleCards({ ...ok, flags: { a: true, b: true } }, [c])).toEqual([]);
  expect(eligibleCards({ ...ok, herd: { ...ok.herd, sheep: 9 } }, [c])).toEqual([]);
});

test('выбор, который не по карману, отклоняется без изменений', () => {
  const c = card({ choices: [{ label: 'дать коня', result: 'r', cost: { horse: 1 }, effects: [] }] });
  const s = makeState({ pending: [{ cardId: 'c' }], herd: { sheep: 5, horse: 0, camel: 0, cow: 0 } });
  expect(choiceAffordable(s, c.choices[0])).toBe(false);
  expect(() => resolveEvent(s, 0, createRng(1), [c])).toThrow(GameError);
  expect(s.pending).toHaveLength(1);
});

test('нет события — resolveEvent отклоняется; неверный индекс тоже', () => {
  expect(() => resolveEvent(makeState(), 0, createRng(1), [card({})])).toThrow(GameError);
  expect(() => resolveEvent(makeState({ pending: [{ cardId: 'c' }] }), 5, createRng(1), [card({})])).toThrow(GameError);
});

test('цена списывается, эффекты применяются, результат в журнале', () => {
  const c = card({
    choices: [
      {
        label: 'да',
        result: 'Готово',
        cost: { horse: 1 },
        effects: [
          { type: 'bedel', delta: 20 },
          { type: 'stock', key: 'hay', delta: 5 },
          { type: 'flag', key: 'tulpar' },
        ],
      },
    ],
  });
  const s = makeState({ pending: [{ cardId: 'c' }], bedel: 95, herd: { sheep: 0, horse: 2, camel: 0, cow: 0 } });
  const n = resolveEvent(s, 0, createRng(1), [c]);
  expect(n.herd.horse).toBe(1);
  expect(n.bedel).toBe(100);
  expect(n.stock.hay).toBe(5);
  expect(n.flags.tulpar).toBe(true);
  expect(n.pending).toEqual([]);
  expect(n.log.at(-1)!.text).toBe('Готово');
});

test('herdPct: потери вниз до целого, скот не уходит в минус; herd не ниже 0', () => {
  const c = card({
    choices: [{ label: 'x', result: 'r', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.5 }, { type: 'herd', species: 'cow', delta: -5 }, { type: 'stock', key: 'food', delta: -9 }] }],
  });
  const s = makeState({ pending: [{ cardId: 'c' }], herd: { sheep: 3, horse: 0, camel: 0, cow: 1 } });
  const n = resolveEvent(s, 0, createRng(1), [c]);
  expect(n.herd.sheep).toBe(2);
  expect(n.herd.cow).toBe(0);
  expect(n.stock.food).toBe(0);
});

test('chance выбирает ветку по rng детерминированно', () => {
  const c = card({ choices: [{ label: 'x', result: 'r', effects: [{ type: 'chance', p: 0.5, then: [{ type: 'bedel', delta: 5 }], else: [{ type: 'bedel', delta: -5 }] }] }] });
  const s = makeState({ pending: [{ cardId: 'c' }], bedel: 50 });
  const a = resolveEvent(s, 0, createRng(7), [c]);
  expect([45, 55]).toContain(a.bedel);
  expect(resolveEvent(s, 0, createRng(7), [c]).bedel).toBe(a.bedel);
});

test('favor меняется только в малаях', () => {
  const c = card({ choices: [{ label: 'x', result: 'r', effects: [{ type: 'favor', delta: 2 }] }] });
  const m = resolveEvent(makeState({ phase: 'malai', malai: { seasonsServed: 0, favor: 1 }, pending: [{ cardId: 'c' }] }), 0, createRng(1), [c]);
  expect(m.malai!.favor).toBe(3);
  const o = resolveEvent(makeState({ pending: [{ cardId: 'c' }] }), 0, createRng(1), [c]);
  expect(o.malai).toBeNull();
});

test('drawEvents без подходящих карточек ничего не кладёт', () => {
  const s = drawEvents(makeState({ season: 'summer' }), createRng(1), [card({ when: { seasons: ['winter'] } })]);
  expect(s.pending).toEqual([]);
});
