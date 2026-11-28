import type { CloudStorageLike } from './storage';

export interface TelegramWebApp {
  initData: string;
  CloudStorage?: CloudStorageLike;
  ready(): void;
  expand(): void;
}

/** Mini App — только если Telegram передал initData. В обычном браузере null. */
export function getTelegram(): TelegramWebApp | null {
  const tg = (globalThis as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
  return tg && tg.initData ? tg : null;
}
