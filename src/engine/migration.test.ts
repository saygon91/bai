import { expect, test } from 'vitest';
import { dispatch } from './game';
import { regionById, REGIONS, stepsBetween, within } from './map';
import { maxSteps, reachable, setQystau, winterSetup } from './migration';
import { createRng } from './rng';
import { endSeason } from './season';
import { makeState } from './testState';
import { GameError, SPECIES, type GameState } from './types';

const herd = (h: Partial<GameState['herd']>) => ({ sheep: 0, horse: 0, camel: 0, cow: 0, ...h });
const allRevealed = REGIONS.map((r) => r.id);

test('дальность: лашық 2, юрта без транспорта 1, с верблюдом 2, верблюдов ≥ юрты — 3', () => {
  expect(maxSteps(makeState({ yurt: 0 }))).toBe(2);
  expect(maxSteps(makeState({ yurt: 2, herd: herd({ sheep: 50 }) }))).toBe(1);
  expect(maxSteps(makeState({ yurt: 2, herd: herd({ camel: 1 }) }))).toBe(2);
  expect(maxSteps(makeState({ yurt: 2, herd: herd({ horse: 2 }) }))).toBe(2);
  expect(maxSteps(makeState({ yurt: 2, herd: herd({ camel: 2 }) }))).toBe(3);
});

test('кочевать можно только в открытые проходимые области в пределах дальности', () => {
  const s = makeState({ yurt: 1, revealed: allRevealed });
  const r = reachable(s);
  expect(r.length).toBeGreaterThan(0);
  for (const id of r) {
    expect(regionById(id).passable).toBe(true);
    expect(stepsBetween('arys', id)).toBeLessThanOrEqual(1);
  }
  const n = dispatch({ ...s, actionsLeft: 2 }, { type: 'migrate', regionId: r[0] });
  expect(n.regionId).toBe(r[0]);
  expect(n.actionsLeft).toBe(1);
  expect(n.scouted).toContain(r[0]);
});

test('кочёвка в туман, в горы и дальше дальности — нельзя', () => {
  const s = makeState({ yurt: 1, actionsLeft: 2 });
  const fogged = REGIONS.find((r) => r.passable && !s.revealed.includes(r.id))!.id;
  expect(() => dispatch(s, { type: 'migrate', regionId: fogged })).toThrow(GameError);
  const mountain = REGIONS.find((r) => !r.passable)!.id;
  expect(() => dispatch({ ...s, revealed: allRevealed }, { type: 'migrate', regionId: mountain })).toThrow(GameError);
  const two = within('arys', 2).find((id) => stepsBetween('arys', id) === 2)!;
  expect(() => dispatch({ ...s, revealed: allRevealed }, { type: 'migrate', regionId: two })).toThrow(GameError);
});

test('в тупике сезон всё равно заканчивается', () => {
  const s = makeState({ yurt: 1, revealed: ['arys'], season: 'summer' });
  expect(reachable(s)).toEqual([]);
  expect(() => dispatch(s, { type: 'endSeason' })).not.toThrow();
});

test('малай не кочует сам, его аул идёт с баем', () => {
  const s = makeState({ phase: 'malai', malai: { seasonsServed: 0, favor: 0 }, actionsLeft: 1, revealed: allRevealed });
  expect(() => dispatch(s, { type: 'migrate', regionId: reachable({ ...s, phase: 'own' })[0] })).toThrow(GameError);
  const moved = new Set<string>();
  for (let seed = 1; seed <= 30; seed++) {
    const n = endSeason({ ...s, rng: seed }, createRng(seed));
    expect(n.regionId).toBe(n.masterRegion);
    moved.add(n.regionId);
  }
  expect(moved.size).toBeGreaterThan(1);
});

test('қыстау: ставят летом и осенью, не зимой; перенос сбрасывает улучшения', () => {
  expect(() => setQystau(makeState({ season: 'winter', actionsLeft: 2 }))).toThrow(GameError);
  const a = setQystau(makeState({ season: 'autumn', actionsLeft: 2 }));
  expect(a.qystauRegion).toBe('arys');
  expect(a.actionsLeft).toBe(1);
  const moved = setQystau({ ...a, qystau: 2, regionId: within('arys', 1)[0] });
  expect(moved.qystau).toBe(0);
});

test('зима не на своём қыстау: сено осталось дома, қора нет', () => {
  const home = makeState({ qystauRegion: 'arys', qystau: 3, stock: { hay: 500, food: 0, wool: 0, felt: 0 } });
  expect(winterSetup(home)).toEqual({ hay: 500, qystau: 3 });
  expect(winterSetup({ ...home, regionId: within('arys', 1)[0] })).toEqual({ hay: 0, qystau: 0 });
  expect(winterSetup(makeState({ qystauRegion: null, stock: { hay: 80, food: 0, wool: 0, felt: 0 } }))).toEqual({ hay: 80, qystau: 0 });
});

test('первая зима без қыстау не падает и стоит дороже, чем на своём', () => {
  const base = makeState({ season: 'winter', phase: 'own', herd: herd({ sheep: 300, horse: 40 }), stock: { hay: 300, food: 50, wool: 0, felt: 0 }, weather: { severity: 'harsh', omenId: null } });
  let homeLoss = 0, awayLoss = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const total = (s: GameState) => SPECIES.reduce((a, sp) => a + s.herd[sp], 0);
    homeLoss += total(base) - total(endSeason({ ...base, qystauRegion: 'arys', qystau: 2 }, createRng(seed)));
    awayLoss += total(base) - total(endSeason({ ...base, qystauRegion: null }, createRng(seed)));
  }
  expect(awayLoss).toBeGreaterThan(homeLoss);
});
