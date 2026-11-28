import type { ActionId, FeastScale, Season, Severity, Species, Title, Trait } from '../engine/types';

export const SEASON_KK: Record<Season, string> = { spring: 'Көктеу', summer: 'Жайлау', autumn: 'Күзеу', winter: 'Қыстау' };
export const SEASON_RU: Record<Season, string> = { spring: 'весна', summer: 'лето', autumn: 'осень', winter: 'зима' };
export const SPECIES_KK: Record<Species, string> = { sheep: 'Қой', horse: 'Жылқы', camel: 'Түйе', cow: 'Сиыр' };
export const SPECIES_RU: Record<Species, string> = { sheep: 'овцы и козы', horse: 'лошади', camel: 'верблюды', cow: 'коровы' };
export const TITLE_KK: Record<Title, string> = { kedei: 'Кедей', malai: 'Малай', sharua: 'Шаруа', auqatty: 'Ауқатты', bai: 'Бай' };
export const TRAIT_RU: Record<Trait, string> = { hardworking: 'трудолюбивая', craftswoman: 'мастерица', healer: 'знахарка', noble: 'из уважаемой семьи' };
export const SEVERITY_RU: Record<Severity, string> = { mild: 'мягкая', normal: 'обычная', harsh: 'суровая', zhut: 'жұт' };
export const FEAST_RU: Record<FeastScale, string> = { modest: 'Скромный ас', grand: 'Богатый ас', great: 'Великий ас' };

export const ACTION_TEXT: Record<ActionId, { title: string; hint: string }> = {
  trade: { title: 'Обменять скот', hint: 'Меняют по стоимости в овцах, сосед берёт десятую часть.' },
  makeHay: { title: 'Косить сено', hint: 'Сено спасает скот зимой. Косят все рабочие руки.' },
  makeFelt: { title: 'Валять войлок', hint: 'Из шерсти — войлок для юрты и убранства.' },
  sogym: { title: 'Соғым', hint: 'Забить скот на мясо к зиме. Каждому человеку нужно 2 овцы еды.' },
  buildYurt: { title: 'Поставить юрту побольше', hint: 'Больше семья, больше гостей, меньше болезней.' },
  improveQystau: { title: 'Укрепить қыстау', hint: 'Тёплое зимовье бережёт скот в холода и жұт.' },
  hireHerder: { title: 'Нанять пастуха', hint: 'Один пастух управляется примерно с 60 овцами. Плата — 5 овец каждую осень.' },
  startCourtship: { title: 'Послать сватов', hint: 'Құда түсу: сваты привезут вести о трёх невестах.' },
  hostGuests: { title: 'Позвать гостей', hint: 'Угощение поднимает бедел. Чем больше юрта, тем больше гостей.' },
  decorate: { title: 'Сделать убранство', hint: 'Сырмақ и тұскиіз — красота юрты и уважение к дому.' },
  workHard: { title: 'Работать на совесть', hint: 'Бай запомнит старание — и заплатит щедрее.' },
  askWage: { title: 'Попросить плату', hint: 'Чем больше бай доволен, тем вернее даст ягнят.' },
  sideJob: { title: 'Подработать у соседей', hint: 'Пара овец — тоже начало.' },
  leaveMaster: { title: 'Уйти своим хозяйством', hint: 'Своё хозяйство — от 20 овец или после 8 сезонов службы.' },
  scout: { title: 'Послать джигита', hint: 'Джигит съездит в урочище до двух переходов и расскажет, сколько там травы, есть ли вода и волки.' },
  askElder: { title: 'Спросить аксакала', hint: 'Аксакал объяснит, что значит признак. Разговор стоит немного уважения.' },
  buyDogs: { title: 'Завести төбетов', hint: 'Каждая ступень собак снижает потери от волков на пятую часть.' },
  hireBerkutchi: { title: 'Позвать беркутчи', hint: 'Беркутчи видит волков далеко и делает охоту богаче.' },
  hunt: { title: 'Охота на сайгаков', hint: 'Если сайгаки рядом — мясо на зиму без забоя своего скота.' },
  digWell: { title: 'Копать колодец', hint: 'Если угадаешь воду — у тебя будет своё пастбище в сухой степи.' },
};
