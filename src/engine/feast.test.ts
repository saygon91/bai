import { expect, test } from 'vitest';
import { canHoldFeast, FEAST_COST, holdFeast } from './feast';
import { createRng } from './rng';
import { makeState } from './testState';
import type { GameState } from './types';

const ready = (patch: Partial<GameState> = {}): GameState => {
  const base = makeState({
    turn: 40,
    season: 'summer',
    yurt: 4,
    bedel: 70,
    herd: { sheep: 2500, horse: 0, camel: 0, cow: 0 },
    stock: { hay: 0, food: 50, wool: 0, felt: 0 },
  });
  return {
    ...base,
    people: { ...base.people, p2: { ...base.people.p2, alive: false, deathTurn: 30 } },
    ...patch,
  };
};

test('ас недоступен, пока мать жива — с причиной', () => {
  const s = ready();
  const alive = { ...s, people: { ...s.people, p2: { ...s.people.p2, alive: true, deathTurn: null } } };
  const r = canHoldFeast(alive);
  expect(r.ok).toBe(false);
  expect(r.reason).toBeTruthy();
});

test('ас не раньше чем через год после смерти', () => {
  const s = ready();
  expect(canHoldFeast({ ...s, people: { ...s.people, p2: { ...s.people.p2, deathTurn: 38 } } }).ok).toBe(false);
});

test('ас только в ақ үй и только баю', () => {
  expect(canHoldFeast(ready({ yurt: 3 })).ok).toBe(false);
  expect(canHoldFeast(ready({ bedel: 50 })).ok).toBe(false);
  expect(canHoldFeast(ready()).ok).toBe(true);
});

test('цены аса', () => {
  expect(FEAST_COST).toEqual({ modest: 300, grand: 600, great: 1000 });
});

test('неудачный ас: бедел −15, скот потрачен, повтор не раньше чем через 4 хода', () => {
  let failed: GameState | null = null;
  for (let seed = 1; seed < 200 && !failed; seed++) {
    const n = holdFeast(ready({ bedel: 60 }), 'great', createRng(seed));
    if (!n.outcome) failed = n;
  }
  expect(failed).not.toBeNull();
  expect(failed!.bedel).toBe(45);
  expect(failed!.herd.sheep).toBe(1500);
  expect(failed!.feast.lastAttemptTurn).toBe(40);
  const rich = { ...failed!, bedel: 70, herd: { sheep: 2500, horse: 0, camel: 0, cow: 0 } };
  expect(canHoldFeast({ ...rich, turn: 43 }).ok).toBe(false);
  expect(canHoldFeast({ ...rich, turn: 44 }).ok).toBe(true);
});

test('удачный ас — веха и бедел, жизнь продолжается', () => {
  let won: GameState | null = null;
  for (let seed = 1; seed < 200 && !won; seed++) {
    const n = holdFeast(ready({ bedel: 80 }), 'modest', createRng(seed));
    if (n.flags['feast:modest']) won = n;
  }
  expect(won!.outcome).toBeNull();
  expect(won!.phase).toBe('own');
  expect(won!.bedel).toBe(85);
});

test('малай ас не даёт', () => {
  expect(canHoldFeast(ready({ phase: 'malai' })).ok).toBe(false);
});

test('ас по матери дают один раз', () => {
  let s: GameState | null = null;
  for (let seed = 1; seed < 200 && !s; seed++) {
    const n = holdFeast(ready({ bedel: 90 }), 'modest', createRng(seed));
    if (n.flags['feast:modest']) s = n;
  }
  const after = { ...s!, turn: s!.turn + 8, herd: { sheep: 2500, horse: 0, camel: 0, cow: 0 }, bedel: 90 };
  const c = canHoldFeast(after);
  expect(c.ok).toBe(false);
  expect(c.reason).toMatch(/уже/);
});
