import type { Season } from '../engine/types';

export interface Pasture {
  id: string;
  name: string;
  season: Season;
  /** ёмкость в овцах */
  grass: number;
  water: 1 | 2 | 3;
  /** 0..1 */
  wolves: number;
  distance: 1 | 2 | 3;
  text: string;
}

/** Зимой стоянка всегда своя қыстау — у неё нет записи здесь. */
export const PASTURES: Pasture[] = [
  // көктеу — весна
  { id: 'sp-sairam', name: 'Сайрам-су', season: 'spring', grass: 600, water: 3, wolves: 0.2, distance: 1, text: 'Ближняя речка у предгорий. Трава встаёт рано, но здесь же весной стоят соседи.' },
  { id: 'sp-boralday', name: 'Боралдай', season: 'spring', grass: 1500, water: 2, wolves: 0.35, distance: 2, text: 'Широкая долина, где окот проходит спокойно. По оврагам рыщут волки.' },
  { id: 'sp-kyzylkum', name: 'Край Қызылқұма', season: 'spring', grass: 3500, water: 1, wolves: 0.15, distance: 3, text: 'Весной пески цветут, и травы хватает на огромные стада. Вода только в колодцах.' },
  { id: 'sp-arys', name: 'Устье Арыса', season: 'spring', grass: 2200, water: 3, wolves: 0.25, distance: 2, text: 'Камыш и сочная трава у воды. Комары злые, зато скот быстро набирает вес.' },
  { id: 'sp-shoqpar', name: 'Шоқпар', season: 'spring', grass: 300, water: 2, wolves: 0.1, distance: 1, text: 'Небольшая ложбина за холмом. Тесно, но волки сюда редко заходят.' },
  { id: 'sp-kokbulaq', name: 'Көкбұлақ', season: 'spring', grass: 900, water: 3, wolves: 0.4, distance: 2, text: 'Родник с холодной водой. Хорошее место, только по ночам слышен вой.' },
  // жайлау — лето
  { id: 'su-karatau', name: 'Жайлау Қаратау', season: 'summer', grass: 2500, water: 3, wolves: 0.3, distance: 2, text: 'Высокие луга Каратау. Прохладно, трава по колено, бьют родники.' },
  { id: 'su-zhetysu', name: 'Луга Жетысу', season: 'summer', grass: 4500, water: 3, wolves: 0.35, distance: 3, text: 'Далеко, за семью реками. Но травы там столько, что хватит любому баю.' },
  { id: 'su-talas', name: 'Долина Таласа', season: 'summer', grass: 1800, water: 3, wolves: 0.2, distance: 2, text: 'Река широкая и спокойная. Здесь летуют многие роды — будут и гости, и споры.' },
  { id: 'su-aqsu', name: 'Ақсу', season: 'summer', grass: 700, water: 2, wolves: 0.15, distance: 1, text: 'Недалеко от зимовья. Травы немного, зато перекочёвка короткая.' },
  { id: 'su-kenkol', name: 'Кеңкөл', season: 'summer', grass: 1200, water: 2, wolves: 0.5, distance: 2, text: 'Озеро в горах. Скот сыт, но в окрестных скалах живёт волчья стая.' },
  { id: 'su-moiynqum', name: 'Мойынқұм', season: 'summer', grass: 400, water: 1, wolves: 0.1, distance: 1, text: 'Сухая степь у песков. Летом здесь тяжело, но пастбище никто не оспаривает.' },
  // күзеу — осень
  { id: 'au-syrdarya', name: 'Берег Сырдарьи', season: 'autumn', grass: 3000, water: 3, wolves: 0.25, distance: 2, text: 'Тугаи и камыши вдоль Сыра. Скот нагуливает жир перед зимой.' },
  { id: 'au-otyrar', name: 'Под Отыраром', season: 'autumn', grass: 1400, water: 2, wolves: 0.15, distance: 2, text: 'Рядом город и базар. Можно присмотреться к ценам на скот.' },
  { id: 'au-baidibek', name: 'Бәйдібек-тау', season: 'autumn', grass: 800, water: 2, wolves: 0.3, distance: 1, text: 'Пологие холмы недалеко от зимовья. Трава уже жёсткая, но её хватает.' },
  { id: 'au-shieli', name: 'Шиелі', season: 'autumn', grass: 2000, water: 3, wolves: 0.4, distance: 3, text: 'Далеко вниз по реке. Осенью там богатая трава и много волков.' },
  { id: 'au-sozaq', name: 'Созақ', season: 'autumn', grass: 500, water: 1, wolves: 0.1, distance: 1, text: 'Тихое место у подножия гор. Мало воды, мало хлопот.' },
  { id: 'au-qaraqum', name: 'Қарақұм', season: 'autumn', grass: 3800, water: 1, wolves: 0.2, distance: 3, text: 'Бескрайние осенние пески. Колодцы редки, но пастбище огромное.' },
];
