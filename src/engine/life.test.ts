import { expect, test } from 'vitest';
import { MILESTONES } from '../content/milestones';
import { ORIGINS } from '../content/origins';
import { checkRuin } from './actions';
import { dispatch, newGame } from './game';
import { canRetire, lifeRecord } from './life';
import { checkMilestones } from './milestones';
import { createRng } from './rng';
import { digWell } from './scouting';
import { makeState } from './testState';
import { GameError } from './types';
import { REGIONS } from './map';

test('вех не меньше 12, id уникальны', () => {
  expect(MILESTONES.length).toBeGreaterThanOrEqual(12);
  expect(new Set(MILESTONES.map((m) => m.id)).size).toBe(MILESTONES.length);
});

test('веха выдаётся один раз и пишется в отчёт', () => {
  const prev = makeState({ yurt: 0, milestones: [] });
  const next = checkMilestones(prev, { ...prev, yurt: 1, lastReport: { births: {}, wolves: {}, cold: {}, hunger: {}, wages: {}, other: [] } });
  expect(next.milestones).toContain('first-yurt');
  expect(next.lastReport!.other.some((t) => t.includes(MILESTONES.find((m) => m.id === 'first-yurt')!.title))).toBe(true);
  const again = checkMilestones(next, { ...next, yurt: 2 });
  expect(again.milestones.filter((m) => m === 'first-yurt')).toHaveLength(1);
});

test('уход от бая через dispatch даёт веху', () => {
  const s = makeState({ phase: 'malai', malai: { seasonsServed: 8, favor: 0 }, actionsLeft: 1, milestones: [] });
  expect(dispatch(s, { type: 'action', action: 'leaveMaster' }).milestones).toContain('left-master');
});

test('первое разорение — в малаи, второе — конец жизни', () => {
  const poor = makeState({ phase: 'own', herd: { sheep: 1, horse: 0, camel: 0, cow: 0 } });
  const first = checkRuin(poor);
  expect(first.phase).toBe('malai');
  expect(first.outcome).toBeNull();
  const second = checkRuin({ ...first, phase: 'own', malai: null });
  expect(second.outcome).toBe('ruin');
  expect(second.phase).toBe('ended');
});

test('передать шаңырақ можно с 40 лет', () => {
  const young = makeState({ year: 20 }); // 36 лет
  expect(canRetire(young)).toBe(false);
  expect(() => dispatch(young, { type: 'retire' })).toThrow(GameError);
  const old = makeState({ year: 24 });
  expect(canRetire(old)).toBe(true);
  const n = dispatch(old, { type: 'retire' });
  expect(n.outcome).toBe('retired');
  expect(n.phase).toBe('ended');
});

test('запись жизни', () => {
  const s = makeState({ year: 24, milestones: ['left-master', 'first-yurt'], outcome: 'retired', origin: 'orphan' });
  const r = lifeRecord(s);
  expect(r).toMatchObject({ name: 'Асан', origin: 'orphan', age: 40, milestones: ['left-master', 'first-yurt'], outcome: 'retired' });
});

test('происхождения: сирота всегда, табунщик — с лошадьми, колодезник копает удачливее', () => {
  expect(ORIGINS.find((o) => o.id === 'orphan')!.unlockedBy).toBeNull();
  const herder = newGame({ seed: 1, heroName: 'А', heroRu: 'argyn', origin: 'herder' });
  expect(herder.herd.horse).toBeGreaterThan(0);
  expect(herder.origin).toBe('herder');
  const dig = newGame({ seed: 1, heroName: 'А', heroRu: 'argyn', origin: 'welldigger', knowledge: ['tracks'] });
  expect(dig.knowledge).toEqual(expect.arrayContaining(['tracks', 'reeds']));
  const base = makeState({ herd: { sheep: 500, horse: 0, camel: 0, cow: 0 } });
  const region = REGIONS.find((r) => r.passable && base.world.regions[r.id].water === 'none')!.id;
  let plain = 0, digger = 0;
  for (let seed = 1; seed <= 600; seed++) {
    if (digWell({ ...base, regionId: region, origin: 'orphan' }, createRng(seed)).wells.length) plain++;
    if (digWell({ ...base, regionId: region, origin: 'welldigger' }, createRng(seed)).wells.length) digger++;
  }
  expect(digger).toBeGreaterThan(plain);
});
