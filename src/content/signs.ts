import type { HiddenRegion } from '../engine/types';
import type { Terrain } from './map';

export interface Sign {
  id: string;
  text: string;
  icon: 'grass' | 'water' | 'wolf' | 'bird' | 'salt';
  /** что признак значит — открывается в знаниях */
  meaning: string;
  /** вероятность появиться в области; признак честный, но неточный (≤ 0.85) */
  when(h: HiddenRegion, t: Terrain, ctx: { denNear: boolean }): number;
}

const meanGrass = (h: HiddenRegion) => (h.grass.spring + h.grass.summer + h.grass.autumn) / 3;

export const SIGNS: Sign[] = [
  {
    id: 'tall-grass', text: 'Ковыль по пояс', icon: 'grass',
    meaning: 'Высокий ковыль — пастбище богатое, стадо здесь сытое большую часть года.',
    when: (h) => (meanGrass(h) >= 900 ? 0.75 : meanGrass(h) >= 600 ? 0.3 : 0.1),
  },
  {
    id: 'wormwood', text: 'Полынь и типчак', icon: 'grass',
    meaning: 'Полынь растёт там, где травы мало: овцы прокормятся, большое стадо — нет.',
    when: (h) => (meanGrass(h) < 600 ? 0.6 : 0.15),
  },
  {
    id: 'salt', text: 'Белые пятна соли', icon: 'salt',
    meaning: 'Соль на земле — вода внизу горькая, колодец здесь почти не даст пресной воды.',
    when: (h, t) => (t === 'saltflat' ? 0.85 : h.groundwater < 0.3 ? 0.3 : 0.08),
  },
  {
    id: 'reeds', text: 'Камыш в низине', icon: 'water',
    meaning: 'Камыш пьёт неглубокую воду — колодец здесь, скорее всего, будет.',
    when: (h) => (h.groundwater >= 0.6 ? 0.7 : 0.12),
  },
  {
    id: 'dry-bed', text: 'Сухое русло', icon: 'water',
    meaning: 'Весной здесь бежала вода. Колодец — как повезёт, но шанс есть.',
    when: (h) => (h.groundwater >= 0.35 && h.groundwater < 0.7 ? 0.45 : 0.15),
  },
  {
    id: 'old-well', text: 'Старый колодец', icon: 'water',
    meaning: 'Колодец предков — вода есть без всякого копания.',
    when: (h) => (h.water === 'well' ? 0.8 : 0.05),
  },
  {
    id: 'spring', text: 'Родник в камнях', icon: 'water',
    meaning: 'Родник — вода круглый год, даже в сухое лето.',
    when: (h) => (h.water === 'spring' ? 0.85 : 0.05),
  },
  {
    id: 'birds', text: 'Птицы кружат над низиной', icon: 'bird',
    meaning: 'Птицы держатся у воды — где-то рядом она есть, на поверхности или неглубоко.',
    when: (h) => (h.water !== 'none' || h.groundwater >= 0.5 ? 0.5 : 0.12),
  },
  {
    id: 'tracks', text: 'Волчьи следы', icon: 'wolf',
    meaning: 'Следы — логово рядом. Без собак и пастухов стадо здесь будет редеть.',
    when: (h, _t, ctx) => (h.wolfDen ? 0.85 : ctx.denNear ? 0.5 : 0.1),
  },
  {
    id: 'bones', text: 'Обглоданные кости', icon: 'wolf',
    meaning: 'Кости у оврага — волки охотятся здесь не первый год.',
    when: (h, _t, ctx) => (h.wolfDen ? 0.6 : ctx.denNear ? 0.3 : 0.08),
  },
  {
    id: 'takyr', text: 'Такыр — растрескавшаяся глина', icon: 'salt',
    meaning: 'Такыр — вода уходит глубоко. Летом здесь сухо, колодец копать тяжело.',
    when: (h, t) => (h.groundwater < 0.3 ? (t === 'sand' || t === 'saltflat' ? 0.6 : 0.45) : 0.1),
  },
];
