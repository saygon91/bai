import { expect, test } from 'vitest';
import { applyAction, listActions } from './actions';
import { moveAnimals, regionWolfInfo, spawnAnimals, visibleWolves, wolfPressure, wolfTracks } from './animals';
import { regionById, stepsBetween, within } from './map';
import { createRng } from './rng';
import { makeState } from './testState';
import { GameError } from './types';

test('стаи появляются у логов, сайгаки — в песках', () => {
  const s = spawnAnimals(makeState({ wolves: [], saiga: null }), createRng(1));
  const dens = Object.entries(s.world.regions).filter(([, h]) => h.wolfDen).map(([id]) => id);
  expect(s.wolves.map((w) => w.regionId).sort()).toEqual(dens.sort());
  expect(regionById(s.saiga!.regionId).terrain).toBe('sand');
});

test('стая уходит не дальше шага и только в проходимое', () => {
  let s = spawnAnimals(makeState(), createRng(2));
  for (let i = 0; i < 40; i++) {
    const n = moveAnimals(s, createRng(i));
    n.wolves.forEach((w, k) => {
      expect(stepsBetween(s.wolves[k].regionId, w.regionId)).toBeLessThanOrEqual(1);
      expect(regionById(w.regionId).passable).toBe(true);
    });
    s = n;
  }
});

test('стая рядом со стадом чаще приближается, чем удаляется', () => {
  const near = within('arys', 2).find((id) => stepsBetween('arys', id) === 2)!;
  let closer = 0, further = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const s = makeState({ wolves: [{ id: 'w', regionId: near, hunger: 0.5 }], herd: { sheep: 100, horse: 0, camel: 0, cow: 0 } });
    const to = moveAnimals(s, createRng(seed)).wolves[0].regionId;
    const d = stepsBetween('arys', to);
    if (d < 2) closer++;
    if (d > 2) further++;
  }
  expect(closer).toBeGreaterThan(further * 2);
});

test('давление волков: стая в области, по соседству, собаки', () => {
  const n = regionById('arys').neighbors.find((id) => regionById(id).passable)!;
  expect(wolfPressure(makeState({ wolves: [{ id: 'w', regionId: 'arys', hunger: 0 }] }), 'arys')).toBe(1);
  expect(wolfPressure(makeState({ wolves: [{ id: 'w', regionId: n, hunger: 0 }] }), 'arys')).toBeCloseTo(0.4);
  expect(wolfPressure(makeState({ wolves: [{ id: 'w', regionId: 'arys', hunger: 0 }], dogs: 3 }), 'arys')).toBeCloseTo(0.4);
  expect(wolfPressure(makeState({ wolves: [] }), 'arys')).toBe(0);
});

test('следы видны вокруг стаи', () => {
  const s = makeState({ wolves: [{ id: 'w', regionId: 'arys', hunger: 0 }] });
  expect(wolfTracks(s)).toEqual(expect.arrayContaining(['arys', ...regionById('arys').neighbors.filter((id) => regionById(id).passable)]));
});

test('беркутчи видит стаи в радиусе 3, без него — только рядом', () => {
  const far3 = within('arys', 3).find((id) => stepsBetween('arys', id) === 3)!;
  const s = makeState({ wolves: [{ id: 'w', regionId: far3, hunger: 0 }] });
  expect(visibleWolves(s)).toEqual([]);
  expect(visibleWolves({ ...s, berkutchi: true })).toEqual([far3]);
});

test('собаки и беркутчи покупаются, охота без сайгаков рядом — нельзя', () => {
  const s = makeState({ season: 'autumn', herd: { sheep: 200, horse: 2, camel: 0, cow: 0 }, saiga: null });
  expect(applyAction(s, 'buyDogs', undefined, createRng(1)).dogs).toBe(1);
  expect(applyAction(s, 'hireBerkutchi', undefined, createRng(1)).berkutchi).toBe(true);
  expect(listActions(s).find((a) => a.id === 'hunt')!.available).toBe(false);
  expect(() => applyAction(s, 'hunt', undefined, createRng(1))).toThrow(GameError);
});

test('охота рядом с сайгаками даёт еду', () => {
  const s = makeState({ season: 'winter', saiga: { regionId: 'arys', size: 300 }, stock: { hay: 0, food: 0, wool: 0, felt: 0 } });
  const n = applyAction(s, 'hunt', undefined, createRng(1));
  expect(n.stock.food).toBeGreaterThan(0);
  expect(n.saiga!.size).toBeLessThan(300);
});

test('сведения о волках в области не выдают скрытых стай', () => {
  const far = within('arys', 4).find((id) => stepsBetween('arys', id) === 4)!;
  const s = makeState({ wolves: [{ id: 'w', regionId: far, hunger: 0 }], scouted: ['arys', far] });
  expect(regionWolfInfo(s, far)).not.toBe('pack'); // стая есть, но её не видно
  const near = regionById('arys').neighbors.find((id) => regionById(id).passable)!;
  expect(regionWolfInfo({ ...s, wolves: [{ id: 'w', regionId: near, hunger: 0 }], dogs: 3 }, near)).toBe('pack'); // собаки не прячут стаю
});
