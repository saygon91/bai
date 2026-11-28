import { expect, test } from 'vitest';
import type { LifeRecord } from '../engine/life';
import { lifeLines } from './summaryCard';

const rec = (p: Partial<LifeRecord>): LifeRecord => ({ name: 'Асан', origin: 'orphan', bornYear: -16, age: 55, milestones: ['left-master', 'first-yurt', 'bai'], outcome: 'retired', peakValue: 2400, ...p });

test('три исхода — три разных заголовка с именем и родом', () => {
  const heads = (['ruin', 'old_age', 'retired'] as const).map((o) => lifeLines(rec({ outcome: o }), 'argyn').headline);
  expect(new Set(heads).size).toBe(3);
  for (const h of heads) {
    expect(h).toContain('Асан');
    expect(h).toContain('Арғын');
  }
});

test('в строках — вехи по названию и возраст', () => {
  const t = lifeLines(rec({}), 'argyn');
  expect(t.lines.join(' ')).toContain('Своя юрта');
  expect(t.lines.join(' ')).toContain('Бай');
  expect(t.headline).toContain('55');
});

test('годы склоняются', () => {
  expect(lifeLines(rec({ age: 21 }), 'argyn').headline).toContain('21 год');
  expect(lifeLines(rec({ age: 23 }), 'argyn').headline).toContain('23 года');
  expect(lifeLines(rec({ age: 25 }), 'argyn').headline).toContain('25 лет');
});
