import { expect, test } from 'vitest';
import { herdersAvailable } from './herd';
import { makeState } from './testState';
import { computeTitle } from './titles';

test.each([
  [{ sheep: 5 }, 0, 'kedei'],
  [{ sheep: 30 }, 0, 'kedei'],
  [{ sheep: 60 }, 0, 'sharua'],
  [{ sheep: 400 }, 10, 'auqatty'],
  [{ sheep: 2100 }, 59, 'auqatty'],
  [{ sheep: 2100 }, 60, 'bai'],
] as const)('титул по стаду %o и беделу %i → %s', (herd, bedel, title) => {
  const s = makeState({ phase: 'own', bedel, herd: { sheep: 0, horse: 0, camel: 0, cow: 0, ...herd } });
  expect(computeTitle(s)).toBe(title);
});

test('в малаях титул malai при любом стаде', () => {
  expect(computeTitle(makeState({ phase: 'malai', herd: { sheep: 5000, horse: 0, camel: 0, cow: 0 }, bedel: 90 }))).toBe('malai');
});

test('пастухи: герой + сыновья от 10 лет + наёмные; в малаях один', () => {
  const s = makeState({
    year: 20,
    hiredHerders: 2,
    people: {
      ...makeState().people,
      c1: { id: 'c1', name: 'Бек', sex: 'm', birthYear: 9, alive: true, deathTurn: null, ru: 'argyn', traits: [], role: 'child' },
      c2: { id: 'c2', name: 'Ер', sex: 'm', birthYear: 15, alive: true, deathTurn: null, ru: 'argyn', traits: [], role: 'child' },
      c3: { id: 'c3', name: 'Аяу', sex: 'f', birthYear: 5, alive: true, deathTurn: null, ru: 'argyn', traits: [], role: 'child' },
    },
  });
  expect(herdersAvailable(s)).toBe(1 + 2 + 1);
  expect(herdersAvailable({ ...s, phase: 'malai' })).toBe(1);
});
