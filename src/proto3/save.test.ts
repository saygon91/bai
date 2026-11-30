import { describe, expect, it } from 'vitest';
import { isSave, newGame } from './sim';

describe('сохранение', () => {
  it('старое сохранение без путей не подходит', () => {
    expect(isSave({ turn: 1, people: [], phase: 'act' })).toBe(false);
  });
  it('новая партия подходит', () => {
    expect(isSave(newGame('mirza', 1))).toBe(true);
  });
  it('мусор не подходит', () => {
    expect(isSave(null)).toBe(false);
    expect(isSave('x')).toBe(false);
  });
});
