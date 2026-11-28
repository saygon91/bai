import { expect, test } from 'vitest';
import { addHerd, herdCapacity, herdValue, seasonLosses, springBirths } from './herd';
import { createRng } from './rng';
import { GameError } from './types';

test('стоимость стада в овцах', () => {
  expect(herdValue({ sheep: 10, horse: 2, camel: 1, cow: 3 })).toBe(10 + 12 + 8 + 12);
});

test('addHerd не даёт уйти в минус и не меняет вход', () => {
  const h = { sheep: 3, horse: 0, camel: 0, cow: 0 };
  expect(() => addHerd(h, { sheep: -4 })).toThrow(GameError);
  expect(h.sheep).toBe(3);
  expect(addHerd(h, { sheep: -1, horse: 2 })).toEqual({ sheep: 2, horse: 2, camel: 0, cow: 0 });
  expect(h).toEqual({ sheep: 3, horse: 0, camel: 0, cow: 0 });
});

test('addHerd отвергает дробные дельты', () => {
  expect(() => addHerd({ sheep: 3, horse: 0, camel: 0, cow: 0 }, { sheep: 0.5 })).toThrow(GameError);
});

test('приплод целый и неотрицательный, при перевыпасе меньше', () => {
  const herd = { sheep: 100, horse: 20, camel: 5, cow: 10 };
  const full = springBirths(herd, createRng(1), 1);
  const poor = springBirths(herd, createRng(1), 0.3);
  for (const v of Object.values(full)) expect(Number.isInteger(v) && v! >= 0).toBe(true);
  expect(full.sheep!).toBeGreaterThan(poor.sheep!);
});

test('одна коза со временем приносит приплод (дробные ожидания не теряются)', () => {
  const r = createRng(2);
  let total = 0;
  for (let i = 0; i < 100; i++) total += springBirths({ sheep: 1, horse: 0, camel: 0, cow: 0 }, r, 1).sheep ?? 0;
  expect(total).toBeGreaterThan(40);
});

test('без пастухов и с волками потери больше', () => {
  const herd = { sheep: 200, horse: 0, camel: 0, cow: 0 };
  const calm = seasonLosses(herd, createRng(5), { wolves: 0.1, understaffed: 0, overgrazed: false });
  const bad = seasonLosses(herd, createRng(5), { wolves: 0.8, understaffed: 0.7, overgrazed: true });
  expect(-bad.sheep!).toBeGreaterThan(-(calm.sheep ?? 0));
  expect(-bad.sheep!).toBeLessThanOrEqual(200);
});

test('потери никогда не больше стада', () => {
  const r = createRng(9);
  for (let i = 0; i < 300; i++) {
    const herd = { sheep: r.int(0, 5), horse: r.int(0, 3), camel: r.int(0, 2), cow: r.int(0, 3) };
    const loss = seasonLosses(herd, r, { wolves: 1, understaffed: 1, overgrazed: true });
    for (const k of Object.keys(loss) as (keyof typeof herd)[]) {
      expect(-loss[k]!).toBeLessThanOrEqual(herd[k]);
      expect(Number.isInteger(loss[k])).toBe(true);
    }
  }
});

test('ёмкость пастухов растёт с людьми', () => {
  expect(herdCapacity(2)).toBeGreaterThan(herdCapacity(1));
});
