import type { Species } from './types';

/** Все числа баланса — здесь. Тюнятся по симуляции (`pnpm simulate`). */

/** Стоимость головы в овцах. */
export const SHEEP_VALUE: Record<Species, number> = { sheep: 1, horse: 6, camel: 8, cow: 4 };

export const TITLE_THRESHOLDS = { sharua: 50, auqatty: 300, bai: 2000 } as const;
export const BAI_MIN_BEDEL = 60;

export const ACTIONS_OWN = 2;
export const ACTIONS_MALAI = 1;

export const HERO_START_AGE = 16;
export const HERO_END_AGE = 70;

/** Сколько голов (в овцах) тянет один пастух. */
export const HEADS_PER_HERDER = 60;
/** Годовой приплод (доля от поголовья), считается весной. */
export const BIRTH_RATE: Record<Species, number> = { sheep: 0.95, horse: 0.22, camel: 0.15, cow: 0.3 };
/** Базовые сезонные потери (доля) при спокойной обстановке. */
export const BASE_LOSS = 0.008;
/** Сколько добавляют волки (при wolves = 1) — бьют в первую очередь овец. */
export const WOLF_LOSS: Record<Species, number> = { sheep: 0.05, horse: 0.02, camel: 0.01, cow: 0.03 };
/** Сколько добавляет нехватка пастухов (при understaffed = 1). */
export const UNDERSTAFF_LOSS = 0.12;
/** Сколько добавляет перевыпас (скот худеет и болеет). */
export const OVERGRAZE_LOSS = 0.04;

/** Веса погоды года. */
export const WEATHER_WEIGHTS = { mild: 25, normal: 50, harsh: 20, zhut: 5 } as const;
/** Вероятность, что примета года верна. */
export const OMEN_ACCURACY = 0.7;
/** Сколько сена нужно на голову на зиму. */
export const HAY_PER_HEAD: Record<Species, number> = { sheep: 0.5, horse: 1, camel: 1, cow: 3 };
/** Базовые зимние потери овец по тяжести зимы. */
export const WINTER_LOSS = { mild: 0.02, normal: 0.06, harsh: 0.2, zhut: 0.68 } as const;
/** Множитель потерь для вида относительно овец. */
export const WINTER_SPECIES_MULT: Record<Species, number> = { sheep: 1, horse: 0.5, camel: 0.5, cow: 1 };
/** Сено, покрывающее потребность, снижает потери на эту долю. */
export const HAY_PROTECTION = 0.5;
/** Если лошадей ≥ HORSE_RATIO от овец, потери овец умножаются на HORSE_PROTECTION (тебеневка). */
export const HORSE_RATIO = 0.1;
export const HORSE_PROTECTION = 0.6;
/** Каждый уровень қыстау снижает потери на эту долю. */
export const QYSTAU_PROTECTION = 0.1;

/** Мать умирает не раньше и не позже этих лет игры. */
export const MOTHER_DEATH_FROM = 6;
export const MOTHER_DEATH_BY = 14;
/** Вероятность рождения ребёнка за год, если есть жена моложе WIFE_MAX_AGE. */
export const BIRTH_CHANCE = 0.35;
export const WIFE_MAX_AGE = 40;
export const COURTSHIP_MIN_AGE = 18;
export const BRIDE_PRICE_MIN = 40;
export const BRIDE_PRICE_MAX = 120;
export const NOBLE_PRICE_MULT = 1.5;

/** Действия хозяйства. */
export const TRADE_LOSS = 0.1;
export const HAY_PER_WORKER = 40;
export const FELT_PER_ACTION = 12;
export const WOOL_PER_SHEEP = 0.08;
export const FOOD_PER_PERSON = 2;
export const QYSTAU_COST = [0, 30, 120, 400] as const;
export const HERDER_WAGE = 5;
export const GUEST_COST = 2;
export const DECOR_FELT = 4;
export const DECOR_WOOL = 4;
export const DECOR_BEDEL = 3;
export const DECOR_BEDEL_CRAFT = 5;
/** Малаи. */
export const MALAI_LEAVE_HERD = 20;
export const MALAI_MAX_SEASONS = 8;
export const RUIN_PER_PERSON = 2;

/** Плата хозяина малаю осенью: база + за расположение + за выслугу. */
export const MALAI_WAGE_BASE = 2;
export const MALAI_WAGE_PER_FAVOR = 0.5;
/** Ас. */
export const FEAST_WAIT_TURNS = 4;
export const FEAST_FAIL_BEDEL = 15;
export const FEAST_BASE_CHANCE = 0.35;
export const FEAST_SCALE_BONUS = { modest: 0.15, grand: 0.05, great: -0.05 } as const;
export const FEAST_WIN_BEDEL = { modest: 5, grand: 10, great: 15 } as const;
export const FEAST_FOOD_BONUS_AT = 30;

/** Скрытая степь: базовая трава (ёмкость в овцах) по местности и сезону; разброс ±40 %. */
export const GRASS_BASE: Record<'steppe' | 'foothill' | 'floodplain' | 'sand' | 'saltflat' | 'mountain', Record<'spring' | 'summer' | 'autumn' | 'winter', number>> = {
  steppe: { spring: 900, summer: 600, autumn: 500, winter: 150 },
  foothill: { spring: 700, summer: 1100, autumn: 600, winter: 100 },
  floodplain: { spring: 1300, summer: 1000, autumn: 900, winter: 250 },
  sand: { spring: 800, summer: 150, autumn: 300, winter: 250 },
  saltflat: { spring: 200, summer: 100, autumn: 150, winter: 100 },
  mountain: { spring: 100, summer: 900, autumn: 200, winter: 0 },
};
export const GRASS_SPREAD = 0.4;
export const GROUNDWATER_BASE = { steppe: 0.45, foothill: 0.6, floodplain: 0.9, sand: 0.3, saltflat: 0.15, mountain: 0.2 } as const;
export const SPRING_CHANCE = { steppe: 0.08, foothill: 0.35, floodplain: 0.05, sand: 0.02, saltflat: 0.02, mountain: 0.3 } as const;
export const OLD_WELL_CHANCE = { steppe: 0.2, foothill: 0.1, floodplain: 0.05, sand: 0.15, saltflat: 0.05, mountain: 0 } as const;
export const WOLF_DENS = [3, 6] as const;

/** Разведка и колодцы. */
export const SCOUT_RANGE = 2;
export const ELDER_BEDEL = 3;
export const ELDER_CHANCE = 0.6;
export const DIG_COST = 40;

/** Звери. */
export const DOG_COST = [0, 10, 25, 50] as const;
export const DOG_PROTECTION = 0.2;
export const BERKUTCHI_COST = 30;
export const WOLF_NEAR_PRESSURE = 0.4;
export const HUNT_FOOD = [4, 10] as const;
