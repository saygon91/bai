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

/** Сколько голов (в овцах) тянет один пастух. */
export const HEADS_PER_HERDER = 60;
/** Годовой приплод (доля от поголовья), считается весной. */
export const BIRTH_RATE: Record<Species, number> = { sheep: 0.7, horse: 0.18, camel: 0.12, cow: 0.25 };
/** Базовые сезонные потери (доля) при спокойной обстановке. */
export const BASE_LOSS = 0.01;
/** Сколько добавляют волки (при wolves = 1) — бьют в первую очередь овец. */
export const WOLF_LOSS: Record<Species, number> = { sheep: 0.08, horse: 0.02, camel: 0.01, cow: 0.03 };
/** Сколько добавляет нехватка пастухов (при understaffed = 1). */
export const UNDERSTAFF_LOSS = 0.12;
/** Сколько добавляет перевыпас (скот худеет и болеет). */
export const OVERGRAZE_LOSS = 0.04;
