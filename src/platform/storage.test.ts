import { afterEach, expect, test, vi } from 'vitest';
import { newGame } from '../engine/game';
import { serialize } from './save';
import { createStore, localStore, telegramStore, type CloudStorageLike } from './storage';

afterEach(() => vi.unstubAllGlobals());

function fakeCloud(): CloudStorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    setItem: (k, v, cb) => {
      if (v.length > 4096) return cb?.(new Error('too long'), false);
      data[k] = v;
      cb?.(null, true);
    },
    getItem: (k, cb) => cb(null, data[k] ?? ''),
    getItems: (ks, cb) => cb(null, Object.fromEntries(ks.map((k) => [k, data[k] ?? '']))),
    removeItems: (ks, cb) => {
      ks.forEach((k) => delete data[k]);
      cb?.(null, true);
    },
  };
}

function memoryLocal() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

test('localStore не падает, если localStorage бросает', async () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new Error('denied'); },
    setItem: () => { throw new Error('denied'); },
    removeItem: () => { throw new Error('denied'); },
  });
  await expect(localStore().load()).resolves.toBeNull();
  await expect(localStore().save('x')).resolves.toBeUndefined();
  await expect(localStore().clear()).resolves.toBeUndefined();
});

test('localStore сохраняет и читает', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  await localStore().save('abc');
  await expect(localStore().load()).resolves.toBe('abc');
});

test('telegramStore режет на куски и собирает обратно', async () => {
  const cloud = fakeCloud();
  const raw = 'ә'.repeat(9000);
  await telegramStore(cloud).save(raw);
  expect(Object.keys(cloud.data).length).toBeGreaterThan(2);
  await expect(telegramStore(cloud).load()).resolves.toBe(raw);
  await telegramStore(cloud).clear();
  await expect(telegramStore(cloud).load()).resolves.toBeNull();
});

test('createStore берёт сохранение с большим turn', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const cloud = fakeCloud();
  const early = newGame({ seed: 1, heroName: 'А', heroRu: 'argyn' });
  const late = { ...early, turn: 9 };
  await localStore().save(serialize(early));
  await telegramStore(cloud).save(serialize(late));
  const store = createStore(cloud);
  expect(JSON.parse((await store.load())!).state.turn).toBe(9);
  await localStore().save(serialize({ ...early, turn: 12 }));
  expect(JSON.parse((await store.load())!).state.turn).toBe(12);
});

test('createStore без Telegram — только localStorage', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const store = createStore(null);
  await store.save('{"v":1}');
  await expect(store.load()).resolves.toBe('{"v":1}');
});
