import type { Severity } from '../engine/types';

/** Приметы года. Показываются игроку с осени; верны примерно в 70 % случаев. */
export const OMENS: { id: string; points: Severity; text: string }[] = [
  { id: 'mild-geese', points: 'mild', text: 'Гуси улетели поздно и не спеша. Старики говорят: зима будет доброй.' },
  { id: 'mild-steppe', points: 'mild', text: 'Осень тёплая, трава стоит долго. Говорят, снега будет мало.' },
  { id: 'mild-moon', points: 'mild', text: 'Молодой месяц лежит на спине — к мягкой зиме, говорит аксакал.' },
  { id: 'normal-horses', points: 'normal', text: 'Кони обросли обычной шерстью. Зима будет как зима.' },
  { id: 'normal-wind', points: 'normal', text: 'Ветер с Каратау ровный, без злобы. Старики спокойны.' },
  { id: 'harsh-mice', points: 'harsh', text: 'Мыши рано натаскали зерно в норы. Говорят, к долгой холодной зиме.' },
  { id: 'harsh-wool', points: 'harsh', text: 'Овцы обросли густой шерстью раньше срока. Старики качают головой.' },
  { id: 'harsh-birds', points: 'harsh', text: 'Птицы улетели рано и все разом. Зима придёт до срока.' },
  { id: 'zhut-rain', points: 'zhut', text: 'Осенью шли дожди, а ночами уже подмораживает. Старики боятся гололёда.' },
  { id: 'zhut-dream', points: 'zhut', text: 'Старейшине приснилась белая степь без единого следа. Он велел косить больше сена.' },
];
