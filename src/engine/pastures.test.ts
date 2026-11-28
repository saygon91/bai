import { expect, test } from 'vitest';
import { PASTURES } from '../content/pastures';
import { canMigrate, grassFactor, pastureOptions } from './pastures';
import { createRng } from './rng';
import { makeState } from './testState';

test('три разных урочища текущего сезона, зимой своя қыстау', () => {
  const ids = pastureOptions('summer', createRng(1));
  expect(new Set(ids).size).toBe(3);
  ids.forEach((id) => expect(PASTURES.find((p) => p.id === id)!.season).toBe('summer'));
  expect(pastureOptions('winter', createRng(1))).toEqual(['qystau']);
});

test('в каждом сезоне кроме зимы не меньше 5 урочищ, id уникальны, тексты есть', () => {
  for (const s of ['spring', 'summer', 'autumn'] as const) expect(PASTURES.filter((p) => p.season === s).length).toBeGreaterThanOrEqual(5);
  expect(new Set(PASTURES.map((p) => p.id)).size).toBe(PASTURES.length);
  for (const p of PASTURES) expect(p.name.trim() && p.text.trim()).toBeTruthy();
});

test('далёкое урочище без верблюда недоступно юрте', () => {
  const far = PASTURES.find((p) => p.distance === 3)!;
  const s = makeState({ yurt: 1, herd: { sheep: 20, horse: 1, camel: 0, cow: 0 } });
  const r = canMigrate(s, far);
  expect(r.ok).toBe(false);
  expect(r.reason).toBeTruthy();
  expect(canMigrate({ ...s, herd: { ...s.herd, camel: 1 } }, far).ok).toBe(true);
  expect(canMigrate({ ...s, herd: { ...s.herd, horse: 2 } }, far).ok).toBe(true);
});

test('лашық переносится на себе', () => {
  const far = PASTURES.find((p) => p.distance === 3)!;
  expect(canMigrate(makeState({ yurt: 0 }), far).ok).toBe(true);
});

test('перевыпас: трава меньше стада', () => {
  const p = { ...PASTURES[0], grass: 100 };
  expect(grassFactor(p, 50)).toBe(1);
  expect(grassFactor(p, 200)).toBe(0.5);
  expect(grassFactor(p, 0)).toBe(1);
});

test('среди вариантов всегда есть ближнее урочище — иначе без верблюда не уйти', () => {
  for (let seed = 1; seed <= 300; seed++) {
    for (const s of ['spring', 'summer', 'autumn'] as const) {
      const ids = pastureOptions(s, createRng(seed));
      expect(ids.some((id) => PASTURES.find((p) => p.id === id)!.distance === 1)).toBe(true);
    }
  }
});
