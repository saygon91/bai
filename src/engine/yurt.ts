import type { YurtLevel } from './types';

export interface YurtInfo {
  level: YurtLevel;
  name: string;
  felt: number;
  sheep: number;
  maxFamily: number;
  guests: number;
}

/** Уровни жилья. felt/sheep — стоимость постройки этого уровня из предыдущего. */
export const YURT_LEVELS: YurtInfo[] = [
  { level: 0, name: 'Лашық', felt: 0, sheep: 0, maxFamily: 3, guests: 1 },
  { level: 1, name: 'Юрта в 4 қанат', felt: 6, sheep: 10, maxFamily: 5, guests: 2 },
  { level: 2, name: 'Юрта в 6 қанат', felt: 14, sheep: 40, maxFamily: 7, guests: 4 },
  { level: 3, name: 'Юрта в 12 қанат', felt: 30, sheep: 150, maxFamily: 10, guests: 8 },
  { level: 4, name: 'Ақ үй', felt: 60, sheep: 400, maxFamily: 14, guests: 16 },
];

export function nextYurtCost(level: YurtLevel): { felt: number; sheep: number } | null {
  const next = YURT_LEVELS[level + 1];
  return next ? { felt: next.felt, sheep: next.sheep } : null;
}
