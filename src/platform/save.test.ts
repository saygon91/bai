import { expect, test } from 'vitest';
import { dispatch, newGame } from '../engine/game';
import { chunk, deserialize, serialize, unchunk } from './save';

test('roundtrip сохранения посреди события: та же карточка, тот же rng', () => {
  const s = newGame({ seed: 3, heroName: 'А', heroRu: 'argyn' });
  expect(s.pending.length).toBeGreaterThan(0);
  const restored = deserialize(serialize(s))!;
  expect(restored).toEqual(s);
  expect(dispatch(restored, { type: 'resolveEvent', choiceIndex: 0 })).toEqual(dispatch(s, { type: 'resolveEvent', choiceIndex: 0 }));
});

test.each([null, '', '{', '{"v":2,"state":{}}', '{"v":1,"state":{"herd":null}}', '"строка"', '{"v":1}', '[]'])('мусор %s → null', (raw) => {
  expect(deserialize(raw as string | null)).toBeNull();
});

test('chunk/unchunk большого состояния без потерь, куски ≤ 4000', () => {
  const raw = 'қ'.repeat(25000) + 'x';
  const parts = chunk(raw);
  parts.forEach((p) => expect(p.length).toBeLessThanOrEqual(4000));
  expect(unchunk(parts)).toBe(raw);
  expect(chunk('')).toEqual(['']);
});
