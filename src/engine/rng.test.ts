import { expect, test } from 'vitest';
import { createRng } from './rng';

test('одинаковый сид даёт одинаковую последовательность', () => {
  const a = createRng(42);
  const b = createRng(42);
  const xs = Array.from({ length: 5 }, () => a.next());
  expect(Array.from({ length: 5 }, () => b.next())).toEqual(xs);
});

test('state продолжает последовательность', () => {
  const a = createRng(7);
  a.next();
  a.next();
  const b = createRng(a.state);
  expect(b.next()).toBe(a.next());
});

test('int включает границы и не выходит за них', () => {
  const r = createRng(1);
  const seen = new Set<number>();
  for (let i = 0; i < 2000; i++) {
    const v = r.int(1, 3);
    expect(v).toBeGreaterThanOrEqual(1);
    expect(v).toBeLessThanOrEqual(3);
    seen.add(v);
  }
  expect(seen).toEqual(new Set([1, 2, 3]));
});

test('weighted не выбирает вариант с весом 0', () => {
  const r = createRng(3);
  for (let i = 0; i < 500; i++) {
    expect(
      r.weighted([
        { item: 'a', weight: 0 },
        { item: 'b', weight: 1 },
      ]),
    ).toBe('b');
  }
});

test('next всегда в [0, 1)', () => {
  const r = createRng(0);
  for (let i = 0; i < 1000; i++) {
    const v = r.next();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  }
});
