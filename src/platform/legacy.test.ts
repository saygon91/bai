import { afterEach, expect, test, vi } from 'vitest';
import { makeState } from '../engine/testState';
import { EMPTY_LEGACY, loadLegacy, parseLegacy, recordLife, saveLegacy } from './legacy';
import { localStore } from './storage';

afterEach(() => vi.unstubAllGlobals());

function memoryLocal() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

test('пустое, битое или недоступное наследие — сирота и пустые списки', async () => {
  for (const raw of [null, '', '{', '{"version":9}', '"x"']) expect(parseLegacy(raw)).toEqual(EMPTY_LEGACY);
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => {} });
  await expect(loadLegacy(null)).resolves.toEqual(EMPTY_LEGACY);
  expect(EMPTY_LEGACY.unlockedOrigins).toEqual(['orphan']);
});

test('запись жизни: шежіре, знания без дублей, открытые старты', () => {
  const s = makeState({ year: 30, outcome: 'old_age', origin: 'orphan', milestones: ['tulpar', 'first-well'], knowledge: ['reeds', 'tracks'] });
  const l = recordLife({ ...EMPTY_LEGACY, knowledge: ['reeds'] }, s);
  expect(l.shezhire).toHaveLength(1);
  expect(l.knowledge.sort()).toEqual(['reeds', 'tracks']);
  expect(l.unlockedOrigins.sort()).toEqual(['herder', 'orphan', 'welldigger']);
});

test('наследие хранится отдельно от сохранения партии', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  await localStore().save('партия');
  const l = recordLife(EMPTY_LEGACY, makeState({ outcome: 'ruin', milestones: [] }));
  await saveLegacy(l, null);
  await expect(loadLegacy(null)).resolves.toEqual(l);
  await expect(localStore().load()).resolves.toBe('партия');
});
