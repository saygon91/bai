import { expect, test } from 'vitest';
import { runSimulation } from './bot';

// Баланс этапа 1 (жұт по всей степи). Заменяется балансом v2 в задаче 9 плана v2.
test.skip('200 партий ботом: инварианты и цели баланса', () => {
  const r = runSimulation({ runs: 200, seed: 1 });
  expect(r.invariantViolations).toEqual([]);
  expect(r.winRate).toBeGreaterThan(0.5);
  expect(r.medianTurnsToWin).toBeGreaterThanOrEqual(100);
  expect(r.medianTurnsToWin).toBeLessThanOrEqual(140);
  expect(r.medianMalaiSeasons).toBeGreaterThanOrEqual(4);
  expect(r.medianMalaiSeasons).toBeLessThanOrEqual(8);
  expect(r.avgZhut).toBeGreaterThanOrEqual(1);
  expect(r.avgZhut).toBeLessThanOrEqual(2.2);
}, 60_000);
