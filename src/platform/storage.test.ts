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

test('createStore берёт сохранение, записанное позже', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const cloud = fakeCloud();
  const g = newGame({ seed: 1, heroName: 'А', heroRu: 'argyn' });
  await localStore().save(serialize({ ...g, turn: 3 }, 1000));
  await telegramStore(cloud).save(serialize({ ...g, turn: 9 }, 2000));
  const store = createStore(cloud);
  expect(JSON.parse((await store.load())!).state.turn).toBe(9);
  await localStore().save(serialize({ ...g, turn: 12 }, 3000));
  expect(JSON.parse((await store.load())!).state.turn).toBe(12);
});

test('createStore без Telegram — только localStorage', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const store = createStore(null);
  await store.save('{"v":1}');
  await expect(store.load()).resolves.toBe('{"v":1}');
});

test('облако: сбой записи meta не губит прошлое целое сохранение', async () => {
  const cloud = fakeCloud();
  const old = 'о'.repeat(9000); // 3 части
  await telegramStore(cloud).save(old);
  const failing: CloudStorageLike = {
    ...cloud,
    setItem: (k, v, cb) => (k === 'bai_meta' ? cb?.(new Error('сеть'), false) : cloud.setItem(k, v, cb)),
  };
  await telegramStore(failing).save('н'.repeat(5000)); // 2 части, meta не записалась
  await expect(telegramStore(cloud).load()).resolves.toBe(old);
});

test('облако: после сохранения покороче лишних ключей не остаётся', async () => {
  const cloud = fakeCloud();
  await telegramStore(cloud).save('о'.repeat(9000));
  await telegramStore(cloud).save('н'.repeat(5000));
  await telegramStore(cloud).save('к'.repeat(100));
  await expect(telegramStore(cloud).load()).resolves.toBe('к'.repeat(100));
  const partKeys = Object.keys(cloud.data).filter((k) => k !== 'bai_meta');
  expect(partKeys).toHaveLength(1);
});

test('облако: если Telegram не отвечает, load не висит', async () => {
  const silent: CloudStorageLike = { setItem: () => {}, getItem: () => {}, getItems: () => {}, removeItems: () => {} };
  await expect(telegramStore(silent, 50).load()).resolves.toBeNull();
});

test('createStore: сохранения пишутся по очереди, побеждает последнее', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const data: Record<string, string> = {};
  // облако отвечает с задержкой, обратной номеру записи — без очереди старая запись легла бы последней
  let n = 0;
  const slow: CloudStorageLike = {
    setItem: (k, v, cb) => {
      const delay = 30 - n++ * 5;
      setTimeout(() => {
        data[k] = v;
        cb?.(null, true);
      }, Math.max(1, delay));
    },
    getItem: (k, cb) => cb(null, data[k] ?? ''),
    getItems: (ks, cb) => cb(null, Object.fromEntries(ks.map((k) => [k, data[k] ?? '']))),
    removeItems: (ks, cb) => {
      ks.forEach((k) => delete data[k]);
      cb?.(null, true);
    },
  };
  const store = createStore(slow);
  const a = serialize({ ...newGame({ seed: 1, heroName: 'А', heroRu: 'argyn' }), turn: 1 }, 1000);
  const b = serialize({ ...newGame({ seed: 1, heroName: 'А', heroRu: 'argyn' }), turn: 2 }, 2000);
  void store.save(a);
  await store.save(b);
  await expect(telegramStore(slow).load()).resolves.toBe(b);
});

test('createStore: выбирает более позднюю запись, а не больший ход', async () => {
  vi.stubGlobal('localStorage', memoryLocal());
  const cloud = fakeCloud();
  const g = newGame({ seed: 1, heroName: 'А', heroRu: 'argyn' });
  await localStore().save(serialize({ ...g, turn: 150 }, 1000)); // старая партия на компьютере
  await telegramStore(cloud).save(serialize({ ...g, seed: 2, turn: 40 }, 5000)); // новая с телефона
  expect(JSON.parse((await createStore(cloud).load())!).state.turn).toBe(40);
});
