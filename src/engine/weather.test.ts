import { expect, test } from 'vitest';
import { OMENS } from '../content/omens';
import { createRng } from './rng';
import type { Severity } from './types';
import { hayNeeded, omenFor, rollYearWeather, winterLosses } from './weather';

test('жұт два года подряд не выпадает', () => {
  const r = createRng(9);
  for (let i = 0; i < 1000; i++) expect(rollYearWeather(r, 'zhut').severity).not.toBe('zhut');
});

test('частота жұта около 5 %', () => {
  const r = createRng(11);
  let n = 0;
  let last: Severity | null = null;
  for (let i = 0; i < 10000; i++) {
    last = rollYearWeather(r, last).severity;
    if (last === 'zhut') n++;
  }
  expect(n / 10000).toBeGreaterThan(0.04);
  expect(n / 10000).toBeLessThan(0.08);
});

test('защита от жұта: сено + лошади + қыстау резко снижают потери', () => {
  const herd = { sheep: 1000, horse: 120, camel: 10, cow: 20 };
  const naked = winterLosses({ ...herd, horse: 0 }, { severity: 'zhut', hay: 0, qystau: 0 }, createRng(2));
  const guarded = winterLosses(herd, { severity: 'zhut', hay: hayNeeded(herd), qystau: 3 }, createRng(2));
  expect(-naked.sheep!).toBeGreaterThanOrEqual(600);
  expect(-guarded.sheep!).toBeLessThanOrEqual(250);
});

test('лошади ≥ 10 % от овец уменьшают потери овец', () => {
  const base = { sheep: 1000, horse: 0, camel: 0, cow: 0 };
  const without = winterLosses(base, { severity: 'harsh', hay: 0, qystau: 0 }, createRng(3));
  const withHorses = winterLosses({ ...base, horse: 100 }, { severity: 'harsh', hay: 0, qystau: 0 }, createRng(3));
  expect(-withHorses.sheep!).toBeLessThan(-without.sheep!);
});

test('мягкая зима почти без потерь', () => {
  const herd = { sheep: 100, horse: 10, camel: 0, cow: 0 };
  expect(-(winterLosses(herd, { severity: 'mild', hay: hayNeeded(herd), qystau: 1 }, createRng(4)).sheep ?? 0)).toBeLessThanOrEqual(5);
});

test('примета существует и верна примерно в 70 % случаев', () => {
  const r = createRng(5);
  let right = 0;
  for (let i = 0; i < 2000; i++) {
    const id = omenFor({ severity: 'harsh', omenId: null }, r);
    const omen = OMENS.find((o) => o.id === id);
    expect(omen).toBeDefined();
    if (omen!.points === 'harsh') right++;
  }
  expect(right / 2000).toBeGreaterThan(0.62);
  expect(right / 2000).toBeLessThan(0.78);
});

test('на каждую тяжесть есть приметы', () => {
  for (const s of ['mild', 'normal', 'harsh', 'zhut'] as const) expect(OMENS.filter((o) => o.points === s).length).toBeGreaterThanOrEqual(2);
});
