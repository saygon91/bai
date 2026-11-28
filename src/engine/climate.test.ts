import { expect, test } from 'vitest';
import { forecastWinterLoss, grassNow, regionClimate, regionSeverity, rollZhutRegions } from './climate';
import { regionById, REGIONS } from './map';
import { createRng } from './rng';
import { makeState } from './testState';
import { rollYearWeather, winterLosses } from './weather';
import { SPECIES } from './types';

const byTerrain = (t: string) => REGIONS.filter((r) => r.passable && r.terrain === t);
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

test('весной южная пойма зеленее северной степи', () => {
  const s = makeState({ season: 'spring' });
  const south = byTerrain('floodplain').filter((r) => r.y > 600);
  const north = byTerrain('steppe').filter((r) => r.y < 300);
  expect(avg(south.map((r) => regionClimate(s, r.id).green))).toBeGreaterThan(avg(north.map((r) => regionClimate(s, r.id).green)));
});

test('летом пески бледнее предгорий', () => {
  const s = makeState({ season: 'summer' });
  expect(avg(byTerrain('sand').map((r) => regionClimate(s, r.id).green))).toBeLessThan(avg(byTerrain('foothill').map((r) => regionClimate(s, r.id).green)));
});

test('зимой север снежнее юга', () => {
  const s = makeState({ season: 'winter' });
  const north = REGIONS.filter((r) => r.passable && r.terrain !== 'mountain' && r.y < 300);
  const south = REGIONS.filter((r) => r.passable && r.terrain !== 'mountain' && r.y > 700);
  expect(avg(north.map((r) => regionClimate(s, r.id).snow))).toBeGreaterThan(avg(south.map((r) => regionClimate(s, r.id).snow)));
});

test('трава сейчас — от скрытой травы сезона и климата, зимой меньше', () => {
  const summer = grassNow(makeState({ season: 'summer' }), 'arys');
  const winter = grassNow(makeState({ season: 'winter' }), 'arys');
  expect(summer).toBeGreaterThan(winter);
  expect(Number.isInteger(summer)).toBe(true);
});

test('жұт-области связаны, проходимы, 5–12 штук', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const ids = rollZhutRegions(makeState({ weather: { severity: 'zhut', omenId: null } }), createRng(seed));
    expect(ids.length).toBeGreaterThanOrEqual(5);
    expect(ids.length).toBeLessThanOrEqual(12);
    for (const id of ids) {
      expect(regionById(id).passable).toBe(true);
      if (ids.length > 1) expect(regionById(id).neighbors.some((n) => ids.includes(n))).toBe(true);
    }
  }
  expect(rollZhutRegions(makeState({ weather: { severity: 'normal', omenId: null } }), createRng(1))).toEqual([]);
});

test('тяжесть зимы на месте: в жұт-области — жұт, рядом — суровая', () => {
  const s = makeState({ weather: { severity: 'zhut', omenId: null }, zhutRegions: ['arys'] });
  expect(regionSeverity(s, 'arys')).toBe('zhut');
  expect(regionSeverity(s, 'sozak')).toBe('harsh');
  expect(regionSeverity(makeState({ weather: { severity: 'mild', omenId: null } }), 'arys')).toBe('mild');
});

test('прогноз: с сеном и на хорошем қыстау потерь меньше', () => {
  const herd = { sheep: 300, horse: 20, camel: 2, cow: 10 };
  const bare = forecastWinterLoss(makeState({ season: 'autumn', herd, stock: { hay: 0, food: 0, wool: 0, felt: 0 }, qystau: 0 }));
  const ready = forecastWinterLoss(makeState({ season: 'autumn', herd, stock: { hay: 1000, food: 0, wool: 0, felt: 0 }, qystau: 3 }));
  expect(ready.total).toBeLessThan(bare.total);
  expect(bare.reasons.length).toBeGreaterThan(0);
});

test('прогноз в среднем совпадает с фактом (±20 %)', () => {
  const herd = { sheep: 400, horse: 20, camel: 0, cow: 10 };
  let forecast = 0, actual = 0;
  for (let seed = 1; seed <= 2000; seed++) {
    const r = createRng(seed);
    const severity = rollYearWeather(r, null).severity; // погода из того же распределения, что видит прогноз
    const s = makeState({ season: 'autumn', herd, weather: { severity, omenId: null }, stock: { hay: 100, food: 0, wool: 0, felt: 0 } });
    forecast += forecastWinterLoss(s).total;
    const loss = winterLosses(herd, { severity, hay: 100, qystau: 0 }, r);
    actual += SPECIES.reduce((a, sp) => a - (loss[sp] ?? 0), 0);
  }
  expect(forecast / actual).toBeGreaterThan(0.8);
  expect(forecast / actual).toBeLessThan(1.2);
});
