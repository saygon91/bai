import { herdValue } from '../engine/herd';
import { children, wife } from '../engine/people';
import { computeTitle } from '../engine/titles';
import type { GameState } from '../engine/types';

export interface Milestone {
  id: string;
  title: string;
  text: string;
  check(prev: GameState, next: GameState): boolean;
}

const hadFeast = (s: GameState) => ['modest', 'grand', 'great'].some((k) => s.flags[`feast:${k}`]);

export const MILESTONES: Milestone[] = [
  { id: 'first-lamb', title: 'Первый свой ягнёнок', text: 'В отаре родился ягнёнок — и он твой.', check: (_p, n) => n.phase === 'own' && (n.lastReport?.births.sheep ?? 0) > 0 },
  { id: 'left-master', title: 'Своё хозяйство', text: 'Поклонился баю и откочевал своим аулом.', check: (p, n) => p.phase === 'malai' && n.phase === 'own' },
  { id: 'first-yurt', title: 'Своя юрта', text: 'Вместо лашық — настоящая юрта.', check: (p, n) => p.yurt === 0 && n.yurt >= 1 },
  { id: 'qystau', title: 'Своё зимовье', text: 'Выбрал место, куда возвращаться каждую зиму.', check: (p, n) => p.qystauRegion === null && n.qystauRegion !== null },
  { id: 'scouted-10', title: 'Знаток степи', text: 'Разведал десять урочищ.', check: (_p, n) => n.scouted.length >= 10 },
  { id: 'first-well', title: 'Свой колодец', text: 'Угадал воду под сухой степью.', check: (p, n) => n.wells.length > p.wells.length },
  { id: 'married', title: 'Свадьба', text: 'В юрту вошла хозяйка.', check: (p, n) => !wife(p) && !!wife(n) },
  { id: 'first-child', title: 'Первенец', text: 'В семье родился ребёнок.', check: (p, n) => children(p).length === 0 && children(n).length > 0 },
  { id: 'hard-winter', title: 'Выстоял зиму', text: 'Суровая зима прошла почти без потерь.', check: (p, n) => p.season === 'winter' && n.season === 'spring' && (p.weather.severity === 'harsh' || p.weather.severity === 'zhut') && herdValue(n.herd) >= herdValue(p.herd) * 0.9 && herdValue(p.herd) >= 30 },
  { id: 'dogs', title: 'Свора төбетов', text: 'Три ступени собак — волки обходят аул стороной.', check: (_p, n) => n.dogs === 3 },
  { id: 'berkutchi', title: 'Беркут в ауле', text: 'В ауле живёт беркутчи с ловчим беркутом.', check: (p, n) => !p.berkutchi && n.berkutchi },
  { id: 'tulpar', title: 'Свой тұлпар', text: 'Вырастил коня, о котором говорит вся округа.', check: (_p, n) => !!n.flags.tulpar },
  { id: 'sharua', title: 'Шаруа', text: 'Крепкое своё хозяйство.', check: (_p, n) => n.phase === 'own' && herdValue(n.herd) >= 50 },
  { id: 'auqatty', title: 'Ауқатты', text: 'Зажиточный человек.', check: (_p, n) => n.phase === 'own' && herdValue(n.herd) >= 300 },
  { id: 'ak-ui', title: 'Ақ үй', text: 'Большая белая юрта для гостей.', check: (_p, n) => n.yurt === 4 },
  { id: 'bai', title: 'Бай', text: 'Богатство и почёт — тебя называют баем.', check: (_p, n) => computeTitle(n) === 'bai' },
  { id: 'as', title: 'Ас по матери', text: 'Дал ас, о котором будут помнить.', check: (p, n) => !hadFeast(p) && hadFeast(n) },
];
