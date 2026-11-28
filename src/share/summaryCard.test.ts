import { expect, test } from 'vitest';
import type { Summary } from '../engine/game';
import { summaryLines } from './summaryCard';

const base: Summary = {
  heroName: 'Асан',
  heroRu: 'argyn',
  title: 'bai',
  outcome: 'retired',
  years: 27,
  age: 43,
  generations: 1,
  herd: { sheep: 1800, horse: 200, camel: 20, cow: 50 },
  value: 3360,
  peakValue: 3500,
  bedel: 78,
  zhutCount: 2,
  children: 4,
  highlights: ['Дал богатый ас по матери', 'Пережил 2 жұта', 'Вырастил тұлпара'],
};

test('победа: заголовок с именем, родом и годами', () => {
  const t = summaryLines(base);
  expect(t.headline).toContain('Асан');
  expect(t.headline).toContain('Арғын');
  expect(t.headline).toContain('27');
  expect(t.lines.some((l) => l.includes('1800'))).toBe(true);
  expect(t.lines).toContain('Дал богатый ас по матери');
});

test('старость: без слова «бай» в заголовке, если не дошёл', () => {
  const t = summaryLines({ ...base, outcome: 'old_age', title: 'auqatty', years: 54, age: 70 });
  expect(t.headline).not.toMatch(/\bбаем\b|\bбай\b/i);
  expect(t.headline).toContain('70');
  expect(t.headline.toLowerCase()).toContain('ауқатты');
});

test('годы склоняются', () => {
  expect(summaryLines({ ...base, years: 21 }).headline).toContain('21 год');
  expect(summaryLines({ ...base, years: 23 }).headline).toContain('23 года');
  expect(summaryLines({ ...base, years: 25 }).headline).toContain('25 лет');
});
