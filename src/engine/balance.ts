import type { Species } from './types';

/** Все числа баланса — здесь. Тюнятся по симуляции (`pnpm simulate`). */

/** Стоимость головы в овцах. */
export const SHEEP_VALUE: Record<Species, number> = { sheep: 1, horse: 6, camel: 8, cow: 4 };

export const TITLE_THRESHOLDS = { sharua: 50, auqatty: 300, bai: 2000 } as const;
export const KEDEI_BELOW = 10;
export const BAI_MIN_BEDEL = 60;

export const ACTIONS_OWN = 2;
export const ACTIONS_MALAI = 1;

export const HERO_START_AGE = 16;
export const HERO_END_AGE = 70;
