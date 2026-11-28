import { chunk, savedAtOf, unchunk } from './save';
import { getTelegram } from './telegram';

export interface SaveStore {
  load(): Promise<string | null>;
  save(raw: string): Promise<void>;
  clear(): Promise<void>;
}

type Cb<T> = (err: unknown, value: T) => void;
export interface CloudStorageLike {
  setItem(key: string, value: string, cb?: Cb<boolean>): void;
  getItem(key: string, cb: Cb<string>): void;
  getItems(keys: string[], cb: Cb<Record<string, string>>): void;
  removeItems(keys: string[], cb?: Cb<boolean>): void;
}

const LOCAL_KEY = 'bai_save';

export function localStore(key = LOCAL_KEY): SaveStore {
  return {
    async load() {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    async save(raw) {
      try {
        localStorage.setItem(key, raw);
      } catch {
        /* хранилище недоступно — играем без сохранения */
      }
    },
    async clear() {
      try {
        localStorage.removeItem(key);
      } catch {
        /* нечего чистить */
      }
    },
  };
}

type Slot = 'a' | 'b';
interface Meta {
  slot: Slot;
  parts: number;
}

/**
 * Облако Telegram: значения до 4096 символов, поэтому сохранение режется на части.
 * Пишем в свободный слот, затем meta, и только потом удаляем прошлый слот —
 * сбой посреди записи оставляет прошлое целое сохранение.
 */
export function telegramStore(cloud: CloudStorageLike, timeoutMs = 3000, prefix = 'bai'): SaveStore {
  const META_KEY = `${prefix}_meta`;
  const partKeys = (m: Meta) => Array.from({ length: m.parts }, (_, i) => `${prefix}_${m.slot}${i}`);
  const call = <T>(fn: (cb: Cb<T>) => void): Promise<T> =>
    new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('CloudStorage не ответил')), timeoutMs);
      fn((err, v) => {
        clearTimeout(t);
        if (err) reject(err);
        else resolve(v);
      });
    });

  const readMeta = async (): Promise<Meta | null> => {
    const raw = await call<string>((cb) => cloud.getItem(META_KEY, cb));
    if (!raw) return null;
    const m = JSON.parse(raw);
    return (m.slot === 'a' || m.slot === 'b') && Number.isInteger(m.parts) && m.parts > 0 ? m : null;
  };

  return {
    async load() {
      try {
        const meta = await readMeta();
        if (!meta) return null;
        const keys = partKeys(meta);
        const items = await call<Record<string, string>>((cb) => cloud.getItems(keys, cb));
        return unchunk(keys.map((k) => items[k] ?? ''));
      } catch {
        return null;
      }
    },
    async save(raw) {
      try {
        const prev = await readMeta().catch(() => null);
        const next: Meta = { slot: prev?.slot === 'a' ? 'b' : 'a', parts: 0 };
        const parts = chunk(raw);
        next.parts = parts.length;
        const keys = partKeys(next);
        for (let i = 0; i < parts.length; i++) await call<boolean>((cb) => cloud.setItem(keys[i], parts[i], cb));
        await call<boolean>((cb) => cloud.setItem(META_KEY, JSON.stringify(next), cb));
        if (prev) await call<boolean>((cb) => cloud.removeItems(partKeys(prev), cb)).catch(() => undefined);
      } catch {
        /* облако недоступно — остаётся localStorage */
      }
    },
    async clear() {
      try {
        const meta = await readMeta();
        await call<boolean>((cb) => cloud.removeItems([META_KEY, ...(meta ? partKeys(meta) : [])], cb));
      } catch {
        /* нечего чистить */
      }
    },
  };
}

/** Пишет в localStorage и, внутри Telegram, в облако (по очереди); читает запись, сделанную позже. */
/** ns: 'save' — партия, 'legacy' — наследие (отдельные ключи). */
export function createStore(cloud: CloudStorageLike | null = getTelegram()?.CloudStorage ?? null, ns: 'save' | 'legacy' = 'save'): SaveStore {
  const stores = ns === 'save' ? [localStore(), ...(cloud ? [telegramStore(cloud)] : [])] : [localStore('bai_legacy'), ...(cloud ? [telegramStore(cloud, 3000, 'bai_legacy') ] : [])];
  let queue: Promise<unknown> = Promise.resolve();
  return {
    async load() {
      const raws = await Promise.all(stores.map((s) => s.load()));
      return raws.reduce<string | null>((best, r) => ((best === null && r !== null) || savedAtOf(r) > savedAtOf(best) ? r : best), null);
    },
    save(raw) {
      const run = queue.then(() => Promise.all(stores.map((s) => s.save(raw))));
      queue = run.catch(() => undefined);
      return run.then(() => undefined);
    },
    async clear() {
      await queue;
      await Promise.all(stores.map((s) => s.clear()));
    },
  };
}
