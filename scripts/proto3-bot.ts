// Боты для баланса прототипа 3: для каждого героя — партии с упором на каждый путь.
// Запуск: npx tsx scripts/proto3-bot.ts [герой путь] — без аргументов печатает таблицу медиан.
import * as S from '../src/proto3/sim';
import { PATH_IDS, nextLevel, pathLevel, type PathId } from '../src/proto3/paths';

type St = S.State;
type Focus = PathId | 'none';
const N = 300;

const can = (s: St, id: string) => {
  const a = S.ACTS.find((x) => x.id === id);
  return !!a && S.actState(s, a).ok;
};
const free = (s: St) => S.hands(s) - s.used - S.herdInfo(s).needed;

function pickEvent(s: St): number {
  const e = S.eventById(s.event!);
  let best = 0;
  let bv = -1e9;
  e.choices.forEach((c, i) => {
    if (c.why?.(s)) return;
    const t = S.choose(s, i);
    let v = S.value(t) + t.bedel / 3 - t.used * 3 + (t.rel.alim + t.rel.tileu + t.rel.aksakal) * 3;
    if (e.id === 'saunOffer' && i === 0) v += 8;
    if (e.id === 'wolves' && i === 2) v -= 6;
    if (e.id === 'sick' && i === 2) v -= 4;
    if (e.id === 'ice' && i === 2) v -= 4;
    if (e.id === 'bride' && i === 0) v += 12;
    if (e.id === 'esimDaughter' && i === 0) v += 15;
    if (e.id === 'runaway' && i === 0) v += 3;
    if (e.id === 'berkut' && i === 0) v += 18;
    if (e.id === 'emshi' && i === 0) v += 4;
    if (e.id === 'bandits' && i === 1) v += 6;
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}

const BET: Record<PathId, string[]> = {
  otara: [],
  tabun: ['bet_baiga', 'train'],
  sauda: ['bet_caravan'],
  ru: ['bet_zimovye'],
};

function act(s0: St, focus: Focus): St {
  let s = s0;
  const se = S.season(s);
  for (let k = 0; k < 3; k++) {
    const hi = S.herdInfo(s);
    if (hi.free < 2 && can(s, 'hire') && s.sheep > 6) s = S.doAct(s, 'hire');
    else break;
  }
  const pri: string[] = [];
  if (focus !== 'none') pri.push(`up_${focus}`, `upx_${focus}`, ...BET[focus]);
  if (se !== 3 && (S.raidChance(s) >= 0.24 || S.wolfForecast(s) >= 3)) pri.push('guard');
  if (se === 0) pri.push('yurt', 'marry', 'shear');
  if (se === 1) pri.push(S.winterForecast(s).hungry > 0 ? 'hay' : 'jailau', 'jailau', 'qora', 'hay');
  if (se === 2) {
    if (S.winterForecast(s).hungry > 5) pri.push('hay');
    pri.push('marry', 'bazaar', 'qora', 'shear', 'hunt', 'hay');
  }
  if (se === 3) pri.push('guard', 'hunt', 'work');
  // второй путь — по случаю
  for (const p of PATH_IDS) if (p !== focus) pri.push(`up_${p}`);
  for (const id of pri) {
    if (free(s) < 1 && !id.startsWith('bet_baiga')) break;
    if (id === 'yurt' && s.yurt >= 2) continue;
    if (id === 'qora' && (s.sheep < 25 || s.qora >= 1)) continue;
    if (id.startsWith('up_') && id !== `up_${focus}` && s.silver < 60) continue;
    // скотом — только если отара и табун не оскудеют
    if (id.startsWith('upx_') && (s.sheep < 25 || s.horses < 6)) continue;
    if (can(s, id)) s = S.doAct(s, id);
  }
  // к бию нужно уважение: не тратить его на помощь рода, пока не стал бием
  const saveBedel = focus === 'ru' && pathLevel(s, 'ru') < 2 && s.bedel >= 12 && s.bedel < 21;
  if (can(s, 'kin') && s.sheep < 40 && !saveBedel) s = S.doAct(s, 'kin');
  // базар: продать овец под следующий уровень пути, сено на зиму, собаки
  if (focus !== 'none' && se === 2 && free(s) >= 1 && can(s, 'bazaar')) s = S.doAct(s, 'bazaar');
  if (S.bazaarOpen(s)) {
    for (let k = 0; k < 20; k++) {
      if (S.winterForecast(s).hungry > 0 && !S.tradeWhy(s, 'buyHay')) s = S.trade(s, 'buyHay'); else break;
    }
    if (focus !== 'none') {
      const l = nextLevel(s, focus);
      while (l && (l.cost.silver ?? 0) > s.silver && s.sheep > 30) s = S.trade(s, 'sellSheep');
    }
    if (s.dogs < 2 && !S.tradeWhy(s, 'buyDog') && s.silver > 30) s = S.trade(s, 'buyDog');
  }
  return s;
}

function play(start: S.StartId, seed: number, focus: Focus | 'lazy') {
  let s = S.newGame(start, seed);
  while (s.phase !== 'end') {
    if (s.phase === 'event') { s = S.choose(s, focus === 'lazy' ? S.eventById(s.event!).choices.length - 1 : pickEvent(s)); s = S.toAct(s); }
    if (s.phase === 'act') { if (focus !== 'lazy') s = act(s, focus); s = S.endSeason(s); }
    if (s.phase === 'report') s = S.nextSeason(s);
  }
  return s;
}

const [hero, path] = process.argv.slice(2);
if (hero) {
  let s = S.newGame(hero as S.StartId, 1234);
  while (s.phase !== 'end') {
    if (s.phase === 'event') { s = S.choose(s, pickEvent(s)); s = S.toAct(s); }
    if (s.phase === 'act') { s = act(s, (path ?? 'none') as Focus); s = S.endSeason(s); }
    if (s.phase === 'report') s = S.nextSeason(s);
  }
  console.log((s.journal ?? []).join('\n'));
  console.log(PATH_IDS.map((p) => `${p}${pathLevel(s, p)}`).join(' '), S.value(s));
} else {
  for (const st of S.STARTS) {
    const row: string[] = [];
    for (const focus of ['lazy', 'none', ...PATH_IDS] as const) {
      const vs: number[] = [];
      let bai = 0;
      for (let i = 0; i < N; i++) { const s = play(st.id, 1000 + i, focus); vs.push(S.value(s)); if (S.value(s) >= S.GOAL) bai++; }
      vs.sort((a, b) => a - b);
      row.push(`${focus}:${vs[N / 2]}(${Math.round((bai / N) * 100)}%)`);
    }
    console.log(st.id.padEnd(7), row.join('  '));
  }
}
