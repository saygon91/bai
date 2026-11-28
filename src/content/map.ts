/**
 * Карта юга Казахстана. Вид сверху, север наверху.
 * Координаты 1600×1000 получены из долготы 65–71.5° и широты 41.3–44.3° (равнопромежуточная проекция).
 * Точки областей стоят по настоящим местам; границы областей строит Вороной (engine/map.ts).
 */
export type Terrain = 'steppe' | 'foothill' | 'floodplain' | 'sand' | 'saltflat' | 'mountain';

export interface Site {
  id: string;
  name: string;
  x: number;
  y: number;
  terrain: Terrain;
  pass?: boolean;
  city?: 'turkestan' | 'sairam' | 'otyrar' | 'sauran';
  range?: 'karatau' | 'talas_alatau';
}

export const MAP_W = 1600;
export const MAP_H = 1000;

const LON0 = 65, LON1 = 71.5, LAT0 = 41.3, LAT1 = 44.3;
export function geo(lon: number, lat: number): { x: number; y: number } {
  const x = ((lon - LON0) / (LON1 - LON0)) * MAP_W;
  const y = ((LAT1 - lat) / (LAT1 - LAT0)) * MAP_H;
  return { x: Math.round(Math.min(MAP_W - 10, Math.max(10, x))), y: Math.round(Math.min(MAP_H - 10, Math.max(10, y))) };
}

const s = (id: string, name: string, lon: number, lat: number, terrain: Terrain, extra: Partial<Site> = {}): Site => ({
  id,
  name,
  ...geo(lon, lat),
  terrain,
  ...extra,
});

export const SITES: Site[] = [
  // Города
  s('turkestan', 'Туркестан', 68.25, 43.3, 'steppe', { city: 'turkestan' }),
  s('sauran', 'Сауран', 67.9, 43.47, 'steppe', { city: 'sauran' }),
  s('otyrar', 'Отырар', 68.3, 42.85, 'floodplain', { city: 'otyrar' }),
  s('sairam', 'Сайрам', 69.77, 42.3, 'foothill', { city: 'sairam' }),
  // Хребет Каратау: с юго-востока на северо-запад
  s('kt-tulkibas', 'Каратау у Түлкібаса', 70.4, 42.75, 'mountain', { range: 'karatau' }),
  s('kt-east', 'Восточный Каратау', 69.85, 43.05, 'mountain', { range: 'karatau' }),
  s('kt-bogen', 'Перевал Бөген', 69.35, 43.35, 'mountain', { range: 'karatau', pass: true }),
  s('kt-middle', 'Средний Каратау', 68.95, 43.6, 'mountain', { range: 'karatau' }),
  s('kt-babata', 'Перевал Бабата', 68.55, 43.85, 'mountain', { range: 'karatau', pass: true }),
  s('kt-aksumbe', 'Ақсүмбе', 68.1, 44.05, 'mountain', { range: 'karatau' }),
  s('kt-west', 'Западный Каратау', 67.6, 44.25, 'mountain', { range: 'karatau' }),
  // Таласский Алатау и горы на юго-востоке
  s('ta-shakpak', 'Перевал Шақпақ', 70.75, 42.45, 'mountain', { range: 'talas_alatau', pass: true }),
  s('ta-ugam', 'Угам', 70.6, 41.95, 'mountain', { range: 'talas_alatau' }),
  s('ta-east', 'Таласский Алатау', 71.25, 42.15, 'mountain', { range: 'talas_alatau' }),
  s('ta-south', 'Каржантау', 70.3, 41.5, 'mountain', { range: 'talas_alatau' }),
  // Предгорья
  s('kentau', 'Кентау', 68.5, 43.5, 'foothill'),
  s('shayan', 'Шаян', 69.4, 42.95, 'foothill'),
  s('tulkibas', 'Түлкібас', 70.3, 42.45, 'foothill'),
  s('lenger', 'Ленгер', 69.9, 42.0, 'foothill'),
  s('kazygurt', 'Қазығұрт', 69.4, 41.7, 'foothill'),
  s('sholakkorgan', 'Шолаққорған', 69.2, 43.85, 'foothill'),
  // Пойма Сырдарьи и Арыса
  s('shardara', 'Шардара', 67.97, 41.4, 'floodplain'),
  s('syr-south', 'Сырдарья у Бадама', 68.1, 41.95, 'floodplain'),
  s('shauildir', 'Шәуілдір', 68.4, 42.6, 'floodplain'),
  s('arys', 'Арыс', 68.8, 42.43, 'floodplain'),
  s('temirlan', 'Темірлан', 69.25, 42.6, 'floodplain'),
  s('syr-sauran', 'Сырдарья у Саурана', 67.6, 43.2, 'floodplain'),
  s('zhanakorgan', 'Жаңақорған', 67.25, 43.9, 'floodplain'),
  // Степь
  s('bugun', 'Бөген даласы', 69.0, 43.05, 'steppe'),
  s('badam', 'Бадам', 69.3, 42.2, 'steppe'),
  s('kokterek', 'Көктерек', 68.75, 41.75, 'steppe'),
  s('sozak', 'Созақ', 68.9, 44.15, 'steppe'),
  s('karatau-north', 'Солтүстік бөктер', 69.95, 43.75, 'steppe'),
  s('taraz-road', 'Тараз жолы', 71.1, 42.95, 'steppe'),
  s('east-steppe', 'Ақтөбе даласы', 70.6, 43.35, 'steppe'),
  // Пески и солончаки
  s('kyzylkum-north', 'Қызылқұм шеті', 67.2, 42.6, 'sand'),
  s('kyzylkum', 'Қызылқұм', 66.5, 42.0, 'sand'),
  s('kyzylkum-south', 'Оңтүстік Қызылқұм', 67.2, 41.55, 'sand'),
  s('kyzylkum-west', 'Батыс Қызылқұм', 65.6, 42.7, 'sand'),
  s('moiynkum', 'Мойынқұм', 70.7, 44.1, 'sand'),
  s('sor-west', 'Тұзды сор', 66.3, 43.5, 'saltflat'),
  s('sor-north', 'Ақсор', 66.6, 44.1, 'saltflat'),
];

export const RIVERS: { id: string; name: string; points: [number, number][] }[] = [
  {
    id: 'syrdarya',
    name: 'Сырдарья',
    points: [
      [67.97, 41.3],
      [68.08, 41.9],
      [68.2, 42.5],
      [68.15, 42.95],
      [67.85, 43.25],
      [67.4, 43.7],
      [66.9, 44.1],
      [66.5, 44.3],
    ].map(([lon, lat]) => {
      const p = geo(lon, lat);
      return [p.x, p.y] as [number, number];
    }),
  },
  {
    id: 'arys',
    name: 'Арыс',
    points: [
      [70.1, 42.45],
      [69.6, 42.5],
      [69.0, 42.5],
      [68.4, 42.75],
    ].map(([lon, lat]) => {
      const p = geo(lon, lat);
      return [p.x, p.y] as [number, number];
    }),
  },
  {
    id: 'badam',
    name: 'Бадам',
    points: [
      [69.7, 41.85],
      [69.45, 42.15],
      [69.2, 42.5],
    ].map(([lon, lat]) => {
      const p = geo(lon, lat);
      return [p.x, p.y] as [number, number];
    }),
  },
];

const lm = (id: 'turkestan' | 'sairam' | 'otyrar' | 'sauran' | 'karatau' | 'talas_alatau' | 'kyzylkum', lon: number, lat: number) => ({
  id,
  ...geo(lon, lat),
});

export const LANDMARKS = [
  lm('turkestan', 68.25, 43.3),
  lm('sauran', 67.9, 43.47),
  lm('otyrar', 68.3, 42.85),
  lm('sairam', 69.77, 42.3),
  lm('karatau', 68.95, 43.6),
  lm('talas_alatau', 70.7, 42.1),
  lm('kyzylkum', 66.7, 42.1),
];
