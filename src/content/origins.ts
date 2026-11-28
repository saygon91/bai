import type { Herd, Phase } from '../engine/types';

export type OriginId = 'orphan' | 'herder' | 'welldigger';

export interface Origin {
  id: OriginId;
  title: string;
  text: string;
  /** веха, открывающая происхождение; null — доступно всегда */
  unlockedBy: string | null;
  start: { phase: Exclude<Phase, 'ended'>; herd: Herd; bedel: number; knowledge?: string[]; wellBonus?: number };
}

export const ORIGINS: Origin[] = [
  {
    id: 'orphan',
    title: 'Сирота-малай',
    text: 'Отец умер прошлой зимой. Старая мать, лашық, одна коза — и служба у бая Есіма.',
    unlockedBy: null,
    start: { phase: 'malai', herd: { sheep: 1, horse: 0, camel: 0, cow: 0 }, bedel: 10 },
  },
  {
    id: 'herder',
    title: 'Сын табунщика',
    text: 'Отец пас чужие табуны и оставил сыну двух кобылиц и умение читать степь с седла. Своё хозяйство — с первого дня.',
    unlockedBy: 'tulpar',
    start: { phase: 'own', herd: { sheep: 6, horse: 2, camel: 0, cow: 0 }, bedel: 12 },
  },
  {
    id: 'welldigger',
    title: 'Сын колодезника',
    text: 'Отец копал колодцы по всей округе. Скота мало, зато ты знаешь, где под землёй вода.',
    unlockedBy: 'first-well',
    start: { phase: 'own', herd: { sheep: 10, horse: 0, camel: 0, cow: 0 }, bedel: 12, knowledge: ['reeds', 'dry-bed'], wellBonus: 0.15 },
  },
];

export function originById(id: OriginId): Origin {
  return ORIGINS.find((o) => o.id === id) ?? ORIGINS[0];
}
