import { expect, test } from 'vitest';
import { age, children, hero, heroAge, mother, motherDiesThisYear, rollBirth, wife } from './people';
import { createRng } from './rng';
import { makeState } from './testState';
import type { GameState, Person } from './types';

const withWife = (s: GameState, birthYear = -16): GameState => ({
  ...s,
  people: {
    ...s.people,
    w: { id: 'w', name: 'Айша', sex: 'f', birthYear, alive: true, deathTurn: null, ru: 'qypshaq', traits: [], role: 'wife' },
  },
});

test('возраст героя считается от года', () => {
  const s = makeState({ year: 10 });
  expect(heroAge(s)).toBe(26);
  expect(age(s, hero(s))).toBe(26);
  expect(mother(s).role).toBe('mother');
  expect(wife(s)).toBeNull();
  expect(children(s)).toEqual([]);
});

test('мать умирает между 6-м и 14-м годом', () => {
  for (let seed = 1; seed <= 200; seed++) {
    let s = makeState({ year: 0 });
    const r = createRng(seed);
    let died: number | null = null;
    for (let y = 0; y <= 14 && died === null; y++) {
      s = { ...s, year: y };
      if (motherDiesThisYear(s, r)) died = y;
    }
    expect(died).not.toBeNull();
    expect(died!).toBeGreaterThanOrEqual(6);
    expect(died!).toBeLessThanOrEqual(14);
  }
});

test('без жены детей нет', () => {
  const r = createRng(1);
  for (let i = 0; i < 50; i++) expect(rollBirth(makeState({ year: i, yurt: 4 }), r)).toBeNull();
});

test('с женой за 20 лет почти всегда рождается ребёнок рода героя', () => {
  let some = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const r = createRng(seed);
    let born: Person | null = null;
    for (let y = 0; y < 20 && !born; y++) born = rollBirth(withWife(makeState({ year: y, yurt: 4 })), r);
    if (born) {
      some++;
      expect(born.ru).toBe('argyn');
      expect(born.role).toBe('child');
    }
  }
  expect(some).toBeGreaterThanOrEqual(48);
});

test('жена старше 40 не рожает', () => {
  const r = createRng(3);
  for (let i = 0; i < 100; i++) expect(rollBirth(withWife(makeState({ year: 30, yurt: 4 }), -15), r)).toBeNull();
});

test('тесная юрта ограничивает семью', () => {
  const r = createRng(4);
  // лашық: герой, мать, жена — уже предел
  for (let i = 0; i < 100; i++) expect(rollBirth(withWife(makeState({ year: 2, yurt: 0 })), r)).toBeNull();
});
