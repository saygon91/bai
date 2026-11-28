import { afterEach, expect, test, vi } from 'vitest';
import { makeState } from '../engine/testState';
import { EMPTY_LEGACY, loadLegacy, mergeLegacy, parseLegacy, recordLife, saveLegacy } from './legacy';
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

test('битые записи шежіре и неизвестные признаки отбрасываются', () => {
  const good = { name: 'А', origin: 'orphan', bornYear: -16, age: 40, milestones: ['bai'], outcome: 'retired', peakValue: 10 };
  const l = parseLegacy(JSON.stringify({ version: 1, knowledge: ['reeds', 'нет'], unlockedOrigins: ['orphan'], shezhire: [null, { name: 'Б' }, good] }));
  expect(l.shezhire).toEqual([good]);
  expect(l.knowledge).toEqual(['reeds']);
});

test('слияние наследия не теряет жизни и знания', () => {
  const rec = (name: string) => ({ name, origin: 'orphan' as const, bornYear: -16, age: 40, milestones: [], outcome: 'retired' as const, peakValue: 10 });
  const a = { ...EMPTY_LEGACY, knowledge: ['reeds'], shezhire: [rec('А'), rec('Б')] };
  const b = { ...EMPTY_LEGACY, knowledge: ['tracks'], unlockedOrigins: ['orphan', 'herder'] as const, shezhire: [rec('Б'), rec('В')] };
  const m = mergeLegacy(a, { ...b, unlockedOrigins: [...b.unlockedOrigins] });
  expect(m.shezhire.map((r) => r.name)).toEqual(['А', 'Б', 'В']);
  expect(m.knowledge.sort()).toEqual(['reeds', 'tracks']);
  expect(m.unlockedOrigins.sort()).toEqual(['herder', 'orphan']);
});
