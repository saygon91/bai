import { expect, test } from 'vitest';
import { runSimulation } from './bot';

test('200 жизней ботом: инварианты, нет пустых ходов, вехи часто, жизни разные', () => {
  const r = runSimulation({ runs: 200, seed: 1 });
  expect(r.invariantViolations).toEqual([]);
  expect(r.emptyTurnShare).toBeLessThan(0.03);
  expect(r.medianTurnsToFirstMilestone).toBeLessThanOrEqual(6);
  expect(r.medianMilestonesPerLife).toBeGreaterThanOrEqual(6);
  expect(r.ruinRate).toBeGreaterThan(0.02); // бот почти безошибочен; живой игрок разоряется чаще
  expect(r.ruinRate).toBeLessThan(0.5);
  expect(r.reachedBaiRate).toBeGreaterThan(0.3);
  expect(r.distinctQystau).toBeGreaterThanOrEqual(10);
  expect(r.topQystauShare).toBeLessThan(0.25);
}, 120_000);
