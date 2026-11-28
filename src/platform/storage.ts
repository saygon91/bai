import { chunk, unchunk } from './save';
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
const META_KEY = 'bai_meta';
const partKey = (i: number) => `bai_${i}`;

export function localStore(): SaveStore {
  return {
    async load() {
      try {
        return localStorage.getItem(LOCAL_KEY);
      } catch {
        return null;
      }
    },
    async save(raw) {
      try {
        localStorage.setItem(LOCAL_KEY, raw);
      } catch {
        /* хранилище недоступно — играем без сохранения */
      }
    },
    async clear() {
      try {
        localStorage.removeItem(LOCAL_KEY);
      } catch {
        /* нечего чистить */
      }
    },
  };
}

const call = <T>(fn: (cb: Cb<T>) => void): Promise<T> =>
  new Promise((resolve, reject) => fn((err, v) => (err ? reject(err) : resolve(v))));

export function telegramStore(cloud: CloudStorageLike): SaveStore {
  return {
    async load() {
      try {
        const meta = await call<string>((cb) => cloud.getItem(META_KEY, cb));
        const n = meta ? Number(JSON.parse(meta).parts) : 0;
        if (!n) return null;
        const keys = Array.from({ length: n }, (_, i) => partKey(i));
        const items = await call<Record<string, string>>((cb) => cloud.getItems(keys, cb));
        return unchunk(keys.map((k) => items[k] ?? ''));
      } catch {
        return null;
      }
    },
    async save(raw) {
      try {
        const parts = chunk(raw);
        for (let i = 0; i < parts.length; i++) await call<boolean>((cb) => cloud.setItem(partKey(i), parts[i], cb));
        await call<boolean>((cb) => cloud.setItem(META_KEY, JSON.stringify({ parts: parts.length }), cb));
      } catch {
        /* облако недоступно — остаётся localStorage */
      }
    },
    async clear() {
      try {
        const meta = await call<string>((cb) => cloud.getItem(META_KEY, cb));
        const n = meta ? Number(JSON.parse(meta).parts) : 0;
        await call<boolean>((cb) => cloud.removeItems([META_KEY, ...Array.from({ length: n }, (_, i) => partKey(i))], cb));
      } catch {
        /* нечего чистить */
      }
    },
  };
}

function turnOf(raw: string | null): number {
  if (!raw) return -1;
  try {
    return Number(JSON.parse(raw)?.state?.turn ?? -1);
  } catch {
    return -1;
  }
}

/** Пишет в localStorage и, внутри Telegram, в облако; читает более свежее. */
export function createStore(cloud: CloudStorageLike | null = getTelegram()?.CloudStorage ?? null): SaveStore {
  const stores = [localStore(), ...(cloud ? [telegramStore(cloud)] : [])];
  return {
    async load() {
      const raws = await Promise.all(stores.map((s) => s.load()));
      return raws.reduce<string | null>((best, r) => ((best === null && r !== null) || turnOf(r) > turnOf(best) ? r : best), null);
    },
    async save(raw) {
      await Promise.all(stores.map((s) => s.save(raw)));
    },
    async clear() {
      await Promise.all(stores.map((s) => s.clear()));
    },
  };
}
