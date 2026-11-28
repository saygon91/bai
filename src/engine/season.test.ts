import { expect, test } from 'vitest';
import { listActions } from './actions';
import { eligibleCards, type EventCard } from './events';
import { regionById } from './map';
import { createRng } from './rng';
import { endSeason } from './season';
import { makeState } from './testState';
import { SEASONS, SPECIES, type GameState, type Herd } from './types';

test('в каждом сезоне своего хозяйства есть хотя бы 2 доступных дела', () => {
  for (const season of SEASONS) {
    const s = makeState({ season, yurt: 1, herd: { sheep: 40, horse: 3, camel: 1, cow: 2 }, stock: { hay: 0, food: 0, wool: 10, felt: 2 }, year: 4 });
    const n = listActions(s).filter((a) => a.available).length;
    expect(n, season).toBeGreaterThanOrEqual(2);
  }
});

test('отчёт сезона: суммы равны изменению стада', () => {
  const sum = (h: Partial<Herd>) => SPECIES.reduce((a, sp) => a + (h[sp] ?? 0), 0);
  for (const season of SEASONS) {
    for (let seed = 1; seed <= 20; seed++) {
      const s = makeState({ season, herd: { sheep: 120, horse: 10, camel: 2, cow: 6 }, hiredHerders: 1, stock: { hay: 20, food: 0, wool: 0, felt: 0 }, wolves: [{ id: 'w', regionId: 'arys', hunger: 0.5 }], rng: seed });
      const n = endSeason(s, createRng(seed));
      const r = n.lastReport!;
      expect(r).toBeTruthy();
      const delta = SPECIES.reduce((a, sp) => a + n.herd[sp] - s.herd[sp], 0);
      expect(sum(r.births) + sum(r.wolves) + sum(r.cold) + sum(r.hunger) + sum(r.wages), `${season}/${seed}`).toBe(delta);
    }
  }
});

test('события с привязкой к месту: волки рядом, река, местность', () => {
  const card = (when: EventCard['when']): EventCard => ({ id: 'c', title: 't', text: 'x', weight: 1, when, choices: [{ label: 'a', result: 'r', effects: [] }, { label: 'b', result: 'r', effects: [] }] });
  const near = makeState({ wolves: [{ id: 'w', regionId: 'arys', hunger: 0 }] });
  const calm = makeState({ wolves: [] });
  expect(eligibleCards(near, [card({ nearWolves: true })])).toHaveLength(1);
  expect(eligibleCards(calm, [card({ nearWolves: true })])).toHaveLength(0);
  const river = makeState({ regionId: 'otyrar' });
  expect(regionById('otyrar').terrain).toBe('floodplain');
  expect(eligibleCards(river, [card({ atRiver: true })])).toHaveLength(river.world.regions.otyrar.water === 'river' ? 1 : 0);
  expect(eligibleCards(river, [card({ terrain: ['sand'] })])).toHaveLength(0);
  expect(eligibleCards(river, [card({ terrain: ['floodplain'] })])).toHaveLength(1);
});

test('зимой тоже можно сватать', () => {
  const s: GameState = makeState({ season: 'winter', year: 4, yurt: 1 });
  expect(listActions(s).find((a) => a.id === 'startCourtship')!.available).toBe(true);
});
