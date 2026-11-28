import { expect, test } from 'vitest';
import { applyAction, listActions } from './actions';
import { REGIONS, regionById, stepsBetween, within } from './map';
import { createRng } from './rng';
import { askElder, digWell, revealAround, scout, visibleInfo } from './scouting';
import { makeState } from './testState';
import { GameError } from './types';

const far = (from: string, steps: number) => REGIONS.find((r) => r.passable && stepsBetween(from, r.id) === steps)!.id;

test('туман вокруг области открыт на радиус 1', () => {
  const s = revealAround(makeState({ revealed: [] }), 'arys');
  expect(s.revealed).toContain('arys');
  for (const n of regionById('arys').neighbors) expect(s.revealed).toContain(n);
  expect(s.revealed).not.toContain(far('arys', 3));
});

test('без разведки видны только признаки, после — скрытые свойства', () => {
  const s = revealAround(makeState({ revealed: [], scouted: [] }), 'arys');
  const n = within('arys', 1)[0];
  expect(visibleInfo(s, n).revealed).toBe(true);
  expect(visibleInfo(s, n).signs.length).toBeGreaterThan(0);
  expect(visibleInfo(s, n).hidden).toBeUndefined();
  const t = scout(s, n);
  expect(visibleInfo(t, n).hidden).toEqual(t.world.regions[n]);
});

test('разведка дальше 2 шагов и в горы — нельзя', () => {
  const s = makeState();
  expect(() => scout(s, far('arys', 3))).toThrow(GameError);
  const mountain = REGIONS.find((r) => !r.passable)!.id;
  expect(() => scout(s, mountain)).toThrow(GameError);
  expect(() => scout(s, far('arys', 2))).not.toThrow();
});

test('разведка через действие тратит дело и доступна малаю', () => {
  const s = makeState({ phase: 'malai', malai: { seasonsServed: 0, favor: 0 }, actionsLeft: 1 });
  expect(listActions(s).find((a) => a.id === 'scout')?.available).toBe(true);
  const n = applyAction(s, 'scout', { regionId: within('arys', 1)[0] }, createRng(1));
  expect(n.actionsLeft).toBe(0);
  expect(n.scouted.length).toBe(s.scouted.length + 1);
});

test('аксакал: нужен бедел, знание добавляется один раз', () => {
  expect(() => askElder(makeState({ bedel: 2 }), 'reeds', createRng(1))).toThrow(GameError);
  let learned = null;
  for (let seed = 1; seed < 50 && !learned; seed++) {
    const n = askElder(makeState({ bedel: 20, knowledge: [] }), 'reeds', createRng(seed));
    expect(n.bedel).toBe(17);
    if (n.knowledge.includes('reeds')) learned = n;
  }
  expect(learned).not.toBeNull();
  expect(() => askElder(learned!, 'reeds', createRng(1))).toThrow(GameError);
});

test('колодец: успех примерно с шансом подземной воды, дважды в одной области нельзя', () => {
  const base = makeState({ herd: { sheep: 500, horse: 0, camel: 0, cow: 0 } });
  const region = REGIONS.find((r) => r.passable && base.world.regions[r.id].water === 'none')!.id;
  const s = { ...base, regionId: region };
  const gw = s.world.regions[region].groundwater;
  let ok = 0;
  for (let seed = 1; seed <= 1000; seed++) if (digWell(s, createRng(seed)).wells.includes(region)) ok++;
  expect(ok / 1000).toBeGreaterThan(gw - 0.05);
  expect(ok / 1000).toBeLessThan(gw + 0.05);
  let dug = s;
  for (let seed = 1; !dug.wells.includes(region); seed++) dug = digWell(s, createRng(seed));
  expect(dug.world.regions[region].water).toBe('well');
  expect(() => digWell(dug, createRng(1))).toThrow(GameError);
});

test('колодец без скота на работу — нельзя, состояние не меняется', () => {
  const s = makeState({ herd: { sheep: 3, horse: 0, camel: 0, cow: 0 } });
  const region = REGIONS.find((r) => r.passable && s.world.regions[r.id].water === 'none')!.id;
  expect(() => digWell({ ...s, regionId: region }, createRng(1))).toThrow(GameError);
});
