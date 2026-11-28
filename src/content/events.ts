import type { EventCard } from '../engine/events';

/**
 * Колода этапа 1. Тон тёплый и серьёзный, с лёгким юмором.
 * Обычаи показываются через последствия, без оценок. Все люди выдуманные.
 */
export const EVENTS: EventCard[] = [
  // ——— Малаи ———
  {
    id: 'malai-wolves',
    title: 'Волки у байской отары',
    text: 'Ночью собаки зашлись лаем. В темноте у отары бая Есіма мелькают серые тени.',
    when: { phases: ['malai'], seasons: ['autumn', 'winter'], nearWolves: true },
    weight: 3,
    choices: [
      {
        label: 'Броситься с куруком',
        result: 'Вы отогнали стаю. Утром бай пересчитал овец и молча кивнул — это дорогого стоит.',
        effects: [{ type: 'chance', p: 0.6, then: [{ type: 'favor', delta: 2 }], else: [{ type: 'favor', delta: 1 }] }],
      },
      { label: 'Поднять крик, звать аул', result: 'Сбежались люди с факелами, волки ушли. Овцы целы.', effects: [{ type: 'favor', delta: 1 }] },
      { label: 'Переждать в шалаше', result: 'Утром недосчитались двух ягнят. Бай Есім долго смотрел на вас.', effects: [{ type: 'favor', delta: -1 }] },
    ],
  },
  {
    id: 'malai-son',
    title: 'Байский сынок',
    text: 'Младший сын бая, Нұржан, при всех смеётся над вашим рваным чапаном.',
    when: { phases: ['malai'] },
    weight: 2,
    choices: [
      { label: 'Стерпеть', result: 'Вы промолчали. Бай заметил вашу выдержку, а вот девушки у колодца — вашу покорность.', effects: [{ type: 'favor', delta: 1 }, { type: 'bedel', delta: -1 }] },
      {
        label: 'Ответить острым словом',
        result: 'Нұржан покраснел. Аул смеялся до вечера — не над вами.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'bedel', delta: 3 }, { type: 'favor', delta: -1 }], else: [{ type: 'favor', delta: -2 }] }],
      },
    ],
  },
  {
    id: 'malai-lamb',
    title: 'Ягнёнок-сирота',
    text: 'Овца не приняла ягнёнка. Он дрожит у ваших ног и тычется носом в ладонь.',
    when: { phases: ['malai'], seasons: ['spring'] },
    weight: 3,
    choices: [
      {
        label: 'Выходить его',
        result: 'Бай махнул рукой: «Выходишь — твой».',
        effects: [{ type: 'chance', p: 0.7, then: [{ type: 'herd', species: 'sheep', delta: 1 }], else: [] }],
      },
      { label: 'Вернуть в отару', result: 'Бай одобрил: хозяйское добро на месте.', effects: [{ type: 'favor', delta: 1 }] },
    ],
  },
  {
    id: 'malai-advance',
    title: 'Плата вперёд',
    text: 'Бай Есім в хорошем настроении: «Возьми пару овец сейчас, отработаешь потом».',
    when: { phases: ['malai'] },
    weight: 2,
    once: true,
    choices: [
      { label: 'Взять', result: 'Две овцы — уже своё стадо. Правда, бай теперь считает, что вы ему обязаны.', effects: [{ type: 'herd', species: 'sheep', delta: 2 }, { type: 'favor', delta: -2 }] },
      { label: 'Поблагодарить и отказаться', result: '«Гордый», — сказал бай. Но сказал с уважением.', effects: [{ type: 'favor', delta: 1 }] },
    ],
  },
  {
    id: 'malai-toi',
    title: 'Той у бая',
    text: 'Бай Есім женит старшего сына. Котлы кипят, со всей округи съезжаются гости и скакуны.',
    when: { phases: ['malai'], seasons: ['summer', 'autumn'] },
    weight: 2,
    choices: [
      { label: 'Помогать у котлов', result: 'Вы таскали дрова до рассвета. Байбише сунула вам кусок казы.', effects: [{ type: 'favor', delta: 2 }] },
      { label: 'Сбегать посмотреть бәйге', result: 'Скачки были что надо. А котлы — без вас.', effects: [{ type: 'bedel', delta: 1 }, { type: 'favor', delta: -1 }] },
    ],
  },
  {
    id: 'malai-lost-horse',
    title: 'Пропала кобылица',
    text: 'Из байского табуна ушла рыжая кобылица. Бай мрачнее тучи.',
    when: { phases: ['malai'] },
    weight: 2,
    choices: [
      {
        label: 'Искать всю ночь',
        result: 'К утру вы нашли её в дальнем овраге — или не нашли, но бай видел, как вы старались.',
        effects: [{ type: 'chance', p: 0.6, then: [{ type: 'favor', delta: 3 }], else: [{ type: 'favor', delta: 1 }] }],
      },
      { label: 'Сказать, что не видели', result: 'Кобылицу нашли другие. Про вас никто не вспомнил.', effects: [] },
    ],
  },
  {
    id: 'malai-mother-sick',
    title: 'Мать захворала',
    text: 'Мать кашляет третью ночь. Говорит: «Пустяки», — но глаза её говорят другое.',
    when: { phases: ['malai'], motherAlive: true },
    weight: 2,
    choices: [
      { label: 'Позвать емші за овцу', cost: { sheep: 1 }, result: 'Емші напоила мать отваром и прочитала молитву. К утру ей полегчало.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Ухаживать самому', result: 'Вы сидели у очага, пока ей не стало лучше. Бай ворчал, что отара была без присмотра.', effects: [{ type: 'favor', delta: -1 }] },
    ],
  },
  {
    id: 'malai-matchmaker',
    title: 'Соседка-сваха',
    text: 'Старая Күләш-апа щурится: «Разбогатеешь — отдам за тебя внучку. Не разбогатеешь — тоже, может, отдам».',
    when: { phases: ['malai'] },
    weight: 1,
    once: true,
    choices: [
      { label: 'Рассмеяться', result: 'Посмеялись вместе. В ауле решили, что вы парень весёлый.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Серьёзно пообещать', result: 'Күләш-апа запомнила. Она всё запоминает.', effects: [{ type: 'bedel', delta: 1 }, { type: 'flag', key: 'promised-kulash' }] },
    ],
  },
  {
    id: 'malai-storm',
    title: 'Буран',
    text: 'Небо побелело за минуту. Отара бая уходит по ветру в степь.',
    when: { phases: ['malai'], seasons: ['winter'] },
    weight: 3,
    choices: [
      { label: 'Гнать в укрытие всю ночь', result: 'Вы обморозили щёки, но привели отару к зимовью. Бай сам налил вам горячего.', effects: [{ type: 'favor', delta: 2 }] },
      { label: 'Ждать, пока стихнет', result: 'Утром полстепи искали байских овец.', effects: [{ type: 'favor', delta: -1 }] },
    ],
  },

  // ——— Своё хозяйство ———
  {
    id: 'guest-door',
    title: 'Гость на пороге',
    text: 'К юрте подъехал путник в пыльном чапане. Солнце садится, до ближнего аула далеко.',
    when: { phases: ['own'] },
    weight: 4,
    choices: [
      { label: 'Зарезать барана', cost: { sheep: 1 }, result: 'Гость ел, хвалил и уехал на рассвете. Через месяц о вашем дастархане рассказывали за три перевала.', effects: [{ type: 'bedel', delta: 4 }] },
      { label: 'Угостить чем есть', result: 'Чай, құрт, лепёшки. Гость поблагодарил — скромно, но по-людски.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Сослаться на бедность', result: 'Гость молча уехал в ночь. Степь всё слышит.', effects: [{ type: 'bedel', delta: -3 }] },
    ],
  },
  {
    id: 'wolves-camp',
    title: 'Волки у стоянки',
    text: 'Третью ночь подряд вокруг стада ходит волчья стая.',
    when: { phases: ['own'], seasons: ['spring', 'summer', 'autumn'], nearWolves: true },
    weight: 4,
    choices: [
      { label: 'Выставить ночной караул', result: 'Не спали до рассвета, но отогнали стаю. Потеряли пару слабых.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.02 }] },
      { label: 'Собрать соседей на облаву', result: 'Облава удалась, вожака взяли. Соседи запомнили, кто их созвал.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.02 }, { type: 'bedel', delta: 2 }] },
      {
        label: 'Понадеяться на собак',
        result: 'Собаки старались, но волки умнее.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'herdPct', species: 'sheep', pct: -0.08 }], else: [] }],
      },
    ],
  },
  {
    id: 'cattle-plague',
    title: 'Мор у соседей',
    text: 'В соседнем ауле падёж: скот хромает и не ест. Ветер дует в вашу сторону.',
    when: { phases: ['own'], seasons: ['summer', 'autumn'] },
    weight: 2,
    choices: [
      { label: 'Откочевать подальше', result: 'Ушли от беды. Дорога далась тяжело, но мор обошёл стороной.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.02 }, { type: 'herdPct', species: 'cow', pct: -0.02 }] },
      {
        label: 'Понадеяться на удачу',
        result: 'Удача — дама капризная.',
        effects: [
          {
            type: 'chance',
            p: 0.5,
            then: [{ type: 'herdPct', species: 'sheep', pct: -0.15 }, { type: 'herdPct', species: 'cow', pct: -0.15 }],
            else: [],
          },
        ],
      },
    ],
  },
  {
    id: 'water-dispute',
    title: 'Спор у водопоя',
    text: 'Соседний аул пригнал скот к вашему колодцу и не собирается уходить.',
    when: { phases: ['own'], seasons: ['summer'], minValue: 50, atRiver: true },
    weight: 2,
    choices: [
      { label: 'Уступить', result: 'Соседи напоили скот первыми. Говорят, вы мягкий человек.', effects: [{ type: 'bedel', delta: -2 }] },
      {
        label: 'Позвать аксакалов рассудить',
        result: 'Аксакалы выслушали обе стороны и сказали своё слово.',
        effects: [{ type: 'chance', p: 0.6, then: [{ type: 'bedel', delta: 3 }], else: [{ type: 'bedel', delta: -1 }] }],
      },
      {
        label: 'Настоять на своём',
        result: 'Дело дошло до криков и камчы.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'bedel', delta: 1 }], else: [{ type: 'bedel', delta: -5 }] }],
      },
    ],
  },
  {
    id: 'neighbor-wedding',
    title: 'Свадьба у соседа',
    text: 'Сосед отдаёт дочь замуж и зовёт всех на проводы.',
    when: { phases: ['own'], seasons: ['summer', 'autumn'] },
    weight: 2,
    choices: [
      { label: 'Подарить барана', cost: { sheep: 1 }, result: 'Сосед обнял вас при всех. Такое не забывают.', effects: [{ type: 'bedel', delta: 3 }] },
      { label: 'Прийти с песней', result: 'Ваша песня понравилась, но баран понравился бы больше.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Сослаться на дела', result: 'Сосед ничего не сказал. Но запомнил.', effects: [{ type: 'bedel', delta: -2 }] },
    ],
  },
  {
    id: 'aqyn-horse',
    title: 'Ақын просит коня',
    text: 'Странствующий ақын сложил песню о вашем ауле и намекает, что пешком петь тяжело.',
    when: { phases: ['own'], minValue: 100 },
    weight: 2,
    choices: [
      { label: 'Подарить коня', cost: { horse: 1 }, result: 'Песня о щедром хозяине пошла гулять по степи.', effects: [{ type: 'bedel', delta: 6 }] },
      { label: 'Угостить и проводить', result: 'Ақын поел, спел ещё раз и ушёл пешком.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Отказать', result: 'Через месяц в соседних аулах пели куплет о скупом хозяине. Очень смешной куплет.', effects: [{ type: 'bedel', delta: -3 }] },
    ],
  },
  {
    id: 'poor-relative',
    title: 'Бедный родственник',
    text: 'Дальний родич потерял стадо и просит помочь — хоть немного, на развод.',
    when: { phases: ['own'], minValue: 80 },
    weight: 2,
    choices: [
      { label: 'Дать пять овец', cost: { sheep: 5 }, result: 'Родич плакал и благословлял. Род помнит такие поступки.', effects: [{ type: 'bedel', delta: 5 }] },
      { label: 'Дать одну', cost: { sheep: 1 }, result: 'Немного, но от сердца.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Отказать', result: 'Родич ушёл, не оглядываясь. Родня обсуждала это всю зиму.', effects: [{ type: 'bedel', delta: -4 }] },
    ],
  },
  {
    id: 'elder-hay',
    title: 'Совет аксакала',
    text: 'Седой аксакал смотрит на небо: «Сено, сынок, лишним не бывает».',
    when: { phases: ['own'], seasons: ['summer', 'autumn'] },
    weight: 2,
    choices: [
      { label: 'Послушать и косить ещё', result: 'Накосили лишнего. Спина болит, а на душе спокойнее.', effects: [{ type: 'stock', key: 'hay', delta: 30 }] },
      { label: 'Вежливо покивать', result: 'Аксакал вздохнул. Он видел много зим.', effects: [] },
    ],
  },
  {
    id: 'merchant',
    title: 'Купец из Туркестана',
    text: 'Купец с верблюдами раскладывает чай, железные котлы и цветные ткани.',
    when: { phases: ['own'], seasons: ['summer', 'autumn'], minValue: 30 },
    weight: 2,
    choices: [
      { label: 'Купить котёл', cost: { sheep: 4 }, result: 'Большой медный котёл — гостей теперь есть чем угощать.', effects: [{ type: 'bedel', delta: 2 }] },
      {
        label: 'Поторговаться за шерсть',
        result: 'Купец торговался, как лев.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'herd', species: 'sheep', delta: 2 }, { type: 'stock', key: 'wool', delta: -6 }], else: [{ type: 'bedel', delta: -1 }] }],
      },
      { label: 'Просто напоить чаем', result: 'Купец рассказал новости из Туркестана. Тоже товар.', effects: [] },
    ],
  },
  {
    id: 'tulpar-foal',
    title: 'Тонконогий жеребёнок',
    text: 'Кобылица принесла жеребёнка с тонкими ногами и горячим глазом. Старики переглядываются: тұлпар.',
    when: { phases: ['own'], seasons: ['spring'], minValue: 100 },
    weight: 1,
    once: true,
    choices: [
      { label: 'Растить бережно', result: 'Вы сами будете поить его кобыльим молоком. Кто знает, на каком тое он прибежит первым.', effects: [{ type: 'herd', species: 'horse', delta: 1 }, { type: 'flag', key: 'tulpar' }] },
      { label: 'Продать купцу', result: 'Купец дал хорошую цену и долго оглядывался, уезжая.', effects: [{ type: 'herd', species: 'sheep', delta: 12 }] },
    ],
  },
  {
    id: 'first-snow',
    title: 'Первый снег',
    text: 'Утром степь белая. Пора готовиться к долгой зиме.',
    when: { phases: ['own'], seasons: ['winter'] },
    weight: 2,
    choices: [
      { label: 'Позвать соседей на соғым', cost: { sheep: 1 }, result: 'Варили мясо всю ночь. Соседи ушли сытыми и довольными.', effects: [{ type: 'bedel', delta: 2 }, { type: 'stock', key: 'food', delta: 1 }] },
      { label: 'Тихо переждать', result: 'Зима пришла. Вы её встретили.', effects: [] },
    ],
  },
  {
    id: 'theft',
    title: 'Кража из загона',
    text: 'Утром загон открыт, следы копыт уходят к реке.',
    when: { phases: ['own'], minValue: 50, nearWolves: false },
    weight: 2,
    choices: [
      {
        label: 'Идти по следу',
        result: 'Погоня по камышам.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'bedel', delta: 2 }], else: [{ type: 'herdPct', species: 'sheep', pct: -0.03 }] }],
      },
      { label: 'Пожаловаться бию', result: 'Бий обещал разобраться. Овец не вернули, но о вашей беде знает вся округа.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.03 }, { type: 'bedel', delta: 1 }] },
      { label: 'Махнуть рукой', result: 'Что ушло, то ушло.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.05 }] },
    ],
  },
  {
    id: 'toi-invite',
    title: 'Приглашение на той',
    text: 'Гонец прискакал с вестью: в большом ауле за рекой той, зовут всю округу.',
    when: { phases: ['own'], seasons: ['summer', 'autumn'] },
    weight: 2,
    choices: [
      { label: 'Поехать с подарком', cost: { sheep: 2 }, result: 'Вас посадили ближе к торү, чем в прошлый раз.', effects: [{ type: 'bedel', delta: 3 }] },
      { label: 'Поехать налегке', result: 'Наелись, наслушались, вернулись.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Остаться дома', result: 'Пропустили той. Зато дома всё в порядке.', effects: [] },
    ],
  },
  {
    id: 'child-fever',
    title: 'Жар у ребёнка',
    text: 'Младший горит в лихорадке, жена не отходит от колыбели.',
    when: { phases: ['own'], married: true },
    weight: 1,
    choices: [
      { label: 'Привезти емші за две овцы', cost: { sheep: 2 }, result: 'Емші просидела всю ночь. Под утро жар спал.', effects: [] },
      { label: 'Попросить бата у аксакала', result: 'Аксакал благословил ребёнка. Болезнь отступила — медленно, но отступила.', effects: [{ type: 'bedel', delta: 1 }] },
    ],
  },
  {
    id: 'steppe-fire',
    title: 'Степной пожар',
    text: 'На горизонте дым. Сухая трава горит и ветер гонит огонь к стоянкам.',
    when: { phases: ['own'], seasons: ['summer', 'autumn'], terrain: ['steppe', 'foothill'] },
    weight: 1,
    choices: [
      { label: 'Тушить всем аулом', result: 'Опахали огонь и отстояли соседские стога. Часть своего сена сгорела.', effects: [{ type: 'stock', key: 'hay', delta: -20 }, { type: 'bedel', delta: 3 }] },
      { label: 'Спасать своё', result: 'Ваше сено цело. Соседям повезло меньше, и они это запомнили.', effects: [{ type: 'bedel', delta: -2 }] },
    ],
  },
  {
    id: 'blizzard-own',
    title: 'Буран у зимовья',
    text: 'Ветер сбивает с ног. Овцы жмутся друг к другу у стены қора.',
    when: { phases: ['own'], seasons: ['winter'], terrain: ['steppe', 'foothill', 'saltflat'] },
    weight: 3,
    choices: [
      { label: 'Загнать всех в қора', result: 'Тесно, но тепло. Потеряли немного.', effects: [{ type: 'herdPct', species: 'sheep', pct: -0.02 }] },
      {
        label: 'Переждать в юрте',
        result: 'Буран выл всю ночь.',
        effects: [{ type: 'chance', p: 0.5, then: [{ type: 'herdPct', species: 'sheep', pct: -0.1 }], else: [] }],
      },
    ],
  },
  {
    id: 'mother-kin',
    title: 'Мать вспоминает родню',
    text: '«Давно не были у моих братьев, — говорит мать. — Нехорошо забывать нағашы».',
    when: { phases: ['own'], motherAlive: true },
    weight: 1,
    choices: [
      { label: 'Съездить с гостинцем', cost: { sheep: 2 }, result: 'Нағашы встретили как дорогих гостей. Мать светилась всю дорогу.', effects: [{ type: 'bedel', delta: 3 }] },
      { label: 'Пообещать — позже', result: 'Мать кивнула. Она умеет ждать.', effects: [] },
    ],
  },
  {
    id: 'mother-grandchildren',
    title: '«Внуков бы увидеть»',
    text: 'Мать штопает ваш чапан и как бы между делом вздыхает о внуках.',
    when: { phases: ['own'], motherAlive: true, married: false, minHeroAge: 19 },
    weight: 2,
    choices: [
      { label: 'Пообещать подумать о сватах', result: 'Мать довольна. Соседкам она уже рассказала.', effects: [{ type: 'bedel', delta: 1 }] },
      { label: 'Отшутиться', result: '«Шути-шути», — сказала мать и улыбнулась.', effects: [] },
    ],
  },
  {
    id: 'elders-respect',
    title: 'Разговор аксакалов',
    text: 'До вас дошло: аксакалы говорят, что стадо у вас большое, а почёта пока маловато.',
    when: { phases: ['own'], titles: ['auqatty'] },
    weight: 2,
    choices: [
      { label: 'Устроить угощение для аксакалов', cost: { sheep: 10 }, result: 'Аксакалы ели, пили кумыс и дали бата. Теперь говорят иначе.', effects: [{ type: 'bedel', delta: 6 }] },
      { label: 'Не обращать внимания', result: 'Пусть говорят. Скот считает себя сам.', effects: [] },
    ],
  },
  {
    id: 'local-baige',
    title: 'Бәйге в соседнем ауле',
    text: 'На тое будет бәйге. Можно выставить своего коня.',
    when: { phases: ['own'], seasons: ['summer'], minValue: 100, notFlags: ['tulpar'] },
    weight: 2,
    choices: [
      {
        label: 'Выставить коня',
        result: 'Мальчишка-наездник гикнул, и кони сорвались с места.',
        effects: [{ type: 'chance', p: 0.3, then: [{ type: 'herd', species: 'sheep', delta: 10 }, { type: 'bedel', delta: 3 }], else: [{ type: 'bedel', delta: 1 }] }],
      },
      { label: 'Смотреть со стороны', result: 'Хорошие были скачки.', effects: [] },
    ],
  },
  {
    id: 'tulpar-baige',
    title: 'Тұлпар на бәйге',
    text: 'Ваш тонконогий вырос. Весь аул уговаривает выставить его на большой бәйге.',
    when: { phases: ['own'], seasons: ['summer'], flags: ['tulpar'] },
    weight: 3,
    choices: [
      {
        label: 'Выставить тұлпара',
        result: 'Он пришёл первым, далеко впереди всех.',
        effects: [{ type: 'chance', p: 0.7, then: [{ type: 'herd', species: 'horse', delta: 3 }, { type: 'bedel', delta: 6 }], else: [{ type: 'bedel', delta: 2 }] }],
      },
      { label: 'Поберечь коня', result: 'Конь целее. Аул разочарован.', effects: [{ type: 'bedel', delta: -1 }] },
    ],
  },
  {
    id: 'hard-lambing',
    title: 'Тяжёлый окот',
    text: 'Окот пошёл ночью, разом у многих овец. Каждые руки на счету.',
    when: { phases: ['own'], seasons: ['spring'] },
    weight: 3,
    choices: [
      { label: 'Не спать ночами', result: 'Вы спасли почти всех ягнят. Глаза слипаются, зато загон полон.', effects: [{ type: 'herdPct', species: 'sheep', pct: 0.05 }] },
      { label: 'Как будет, так будет', result: 'Природа справилась сама. Почти.', effects: [] },
    ],
  },
  {
    id: 'shearing-asar',
    title: 'Асар на стрижку',
    text: 'Пора стричь овец. Можно позвать соседей — асаром быстрее и веселее.',
    when: { phases: ['own'], seasons: ['summer'] },
    weight: 2,
    choices: [
      { label: 'Позвать асар', cost: { sheep: 1 }, result: 'Стригли с песнями, вечером — бешбармак. Шерсти вышло больше.', effects: [{ type: 'stock', key: 'wool', delta: 10 }, { type: 'bedel', delta: 1 }] },
      { label: 'Стричь самим', result: 'Медленно, но своё.', effects: [{ type: 'stock', key: 'wool', delta: 4 }] },
    ],
  },
  {
    id: 'dervish',
    title: 'Дервиш',
    text: 'У юрты остановился дервиш в лоскутном халате. Просит воды и предлагает бата.',
    when: { phases: ['own'] },
    weight: 1,
    choices: [
      { label: 'Зарезать для него ягнёнка', cost: { sheep: 1 }, result: 'Дервиш долго молился за ваш дом. Люди говорят, такая бата — к достатку.', effects: [{ type: 'bedel', delta: 3 }] },
      { label: 'Напоить кумысом', result: 'Дервиш благословил дом и ушёл своей дорогой.', effects: [{ type: 'bedel', delta: 1 }] },
    ],
  },
  {
    id: 'widow-neighbor',
    title: 'Вдова соседа',
    text: 'Вдова из соседнего аула просит помочь сеном — иначе её скот не переживёт зиму.',
    when: { phases: ['own'], seasons: ['autumn'], minValue: 150 },
    weight: 1,
    choices: [
      { label: 'Отдать сено', result: 'Вдова благодарила со слезами. В округе об этом знают.', effects: [{ type: 'stock', key: 'hay', delta: -30 }, { type: 'bedel', delta: 5 }] },
      { label: 'Дать двух овец на соғым', cost: { sheep: 2 }, result: 'Хоть мясо на зиму будет.', effects: [{ type: 'bedel', delta: 3 }] },
      { label: 'Отказать', result: 'Своё бы сберечь.', effects: [{ type: 'bedel', delta: -3 }] },
    ],
  },
  {
    id: 'spring-thaw',
    title: 'Половодье',
    text: 'Река вышла из берегов. Нижние пастбища под водой.',
    when: { phases: ['own'], seasons: ['spring'], atRiver: true },
    weight: 3,
    choices: [
      { label: 'Сразу уводить скот наверх', result: 'Успели. Только промокли до костей.', effects: [] },
      {
        label: 'Подождать, вдруг спадёт',
        result: 'Вода спадала медленно.',
        effects: [{ type: 'chance', p: 0.4, then: [{ type: 'herdPct', species: 'sheep', pct: -0.05 }, { type: 'herdPct', species: 'cow', pct: -0.05 }], else: [] }],
      },
    ],
  },
];
