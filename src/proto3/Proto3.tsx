import { useEffect, useState } from 'react';
import {
  ACTS, DOG_CAP, DOG_WOLF, FREE_HORSES, GOAL, HAY_PACK, DOG_PRICE, SEASONS, STARTS, TITLES, YEARS, YURT,
  actState, bazaarOpen, choose, doAct, endSeason, eventById, grassText, hayPrice, haySellPrice, herdInfo, horsesPerHerder, horsePrice, newGame, nextSeason,
  actName, choiceLabel, choiceLambCost, doneLabel, lambCost, isSave, sheepBuyPrice, riskIfMore, season, estate, sheepPrice, title, toAct, trade, raidChance, TOI_CAP, toiSlava, tradeWhy, wolfForecast, value, winterForecast, year,
  type Obj, type StartId, type State, type Trade,
} from './sim';
import { Person, Scene, SPOT, type Fx } from './Scene';
import { PATHS, PATH_IDS, betChance, pathLevel, pathsWorth, type Bet, type PathId } from './paths';

const KEY = 'bai-proto3';
const OBJ_NAME: Record<Obj, string> = { herd: 'Отара', horses: 'Табун', yurt: 'Юрта', family: 'Семья', steppe: 'Степь', bazaar: 'Базар' };

function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s: unknown = JSON.parse(raw);
    // сохранение от другой версии прототипа — начинаем заново
    return isSave(s) ? s : null;
  } catch {
    return null;
  }
}

export function Proto3() {
  const [s, setS] = useState<State | null>(load);
  const [sel, setSel] = useState<Obj | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  /** сделать дело и показать над сценой, что оно дало */
  const act = (id: string) => {
    const a = ACTS.find((x) => x.id === id)!;
    const sp = SPOT[id];
    const text = a.hint(s!).split(' · ')[0];
    const next = doAct(s!, id);
    if (next !== s) {
      setS(next);
      if (sp && text) setFx({ id: Date.now(), text, x: sp.x, y: sp.y });
    }
  };
  useEffect(() => {
    try {
      if (s) localStorage.setItem(KEY, JSON.stringify(s));
      else localStorage.removeItem(KEY);
    } catch { /* без сохранения */ }
  }, [s]);

  if (!s) return <StartScreen onPick={(id) => { setSel(null); setS(newGame(id)); }} />;
  if (s.phase === 'end') return <EndScreen s={s} onAgain={() => setS(null)} />;

  const badges = Object.fromEntries((Object.keys(OBJ_NAME) as Obj[]).map((o) => [o, 0])) as Record<Obj, number>;
  if (s.phase === 'act') {
    for (const a of ACTS) if (a.id !== 'fire' && actState(s, a).ok) badges[a.obj]++;
    if (bazaarOpen(s)) badges.bazaar = Math.max(badges.bazaar, 1);
  }

  return (
    <div className="p3">
      <TopBar s={s} onRestart={() => window.confirm('Начать заново с выбора героя?') && setS(null)} />
      <main className="p3-main">
        <Calendar s={s} />
        <PathStrip s={s} />
        <div className="p3-stage">
          <Scene s={s} sel={sel} badges={badges} onPick={(o) => setSel(sel === o ? null : o)} fx={fx} />
          {s.phase === 'event' && <EventCard s={s} onChoose={(i) => setS(choose(s, i))} onGo={() => setS(toAct(s))} />}
          {s.phase === 'report' && <Report s={s} onGo={() => { setSel(null); setS(nextSeason(s)); }} />}
        </div>
        {s.phase === 'act' && (
          <>
            <Hands s={s} />
            <Wolves s={s} />
            <Bets s={s} />
            <Winter s={s} />
            {sel ? <Panel s={s} obj={sel} set={setS} act={act} /> : <p className="p3-tip">Нажми на юрту, отару, табун, семью, степь или базар. Цифра на значке — сколько там дел.</p>}
            <button type="button" className="p3-go" onClick={() => setS(endSeason(s))}>
              Закончить {['весну', 'лето', 'осень', 'зиму'][season(s)]} →
            </button>
          </>
        )}
      </main>
    </div>
  );
}

function TopBar({ s, onRestart }: { s: State; onRestart(): void }) {
  const [open, setOpen] = useState(false);
  const v = value(s);
  const t = title(s);
  return (
    <header className="p3-top">
      <div>
        <b>{s.hero}</b> · {t} · Год {year(s)}/{YEARS} · {SEASONS[season(s)]}
      </div>
      <div className="p3-res">
        <span title="овцы">🐑 {s.sheep}</span>
        <span title="кони">🐎 {s.horses}</span>
        <span title="серебро">🪙 {s.silver}</span>
        <span title="сено">🌾 {s.hay}</span>
        <span title="уважение">🤝 {s.bedel}</span>
      </div>
      <div className="p3-goal">
        <button type="button" className="p3-goalbtn" onClick={() => setOpen(!open)} aria-expanded={open}>до Бая ⓘ</button>
        <div className="p3-bar"><i style={{ width: `${Math.min(100, (v / GOAL) * 100)}%` }} /></div>
        <b>{v}/{GOAL}</b>
        <button type="button" className="p3-restart" onClick={onRestart} title="Новая игра">↺</button>
      </div>
      {open && (
        <div className="p3-worth" onClick={() => setOpen(false)}>
          <b>Богатство {v}</b> = овцы {s.sheep} + кони {s.horses}×5 = {s.horses * 5} + серебро {s.silver}÷6 = {Math.floor(s.silver / 6)} + хозяйство {estate(s) - pathsWorth(s)} + пути {pathsWorth(s)}{s.atak ? <> + слава тоя {s.atak}</> : null}
          <small>Хозяйство — сколько вложено в юрту, кору, собак и беркута; пути — сколько вложено в уровни путей. Осенью {YEARS}-го года — итоговый той:
          жир отары, юрта и уважение дадут славу (сейчас скромный той дал бы {toiSlava(s, false)}, большой — {toiSlava(s, true)}, не больше {TOI_CAP}). Звания: {TITLES.map((x) => `${x.name} от ${x.from}`).join(' · ')}. Цель за {YEARS} года — Бай, {GOAL}.</small>
        </div>
      )}
    </header>
  );
}

function Hands({ s }: { s: State }) {
  const h = herdInfo(s);
  const dots = Array.from({ length: h.hands }, (_, i) => i < s.used);
  return (
    <div className="p3-hands">
      <span className="p3-dots" title="Руки: каждый человек — одно дело за сезон. Кто не занят делом — пасёт отару или табун.">
        {dots.map((d, i) => <i key={i} className={d ? 'on' : ''} />)}
      </span>
      <span>
        Свободно рук: <b>{h.left}</b> · пасти нужно {h.needed}
        {h.horseNeed > 0 && <> (отара {h.sheepNeed}, табун {h.horseNeed})</>}
      </span>
      {h.unattended > 0 && <span className="warn">⚠ без пастуха {h.unattended}🐑</span>}
      {h.horsesUnattended > 0 && <span className="warn">⚠ без табунщика {h.horsesUnattended}🐎</span>}
    </div>
  );
}

function Wolves({ s }: { s: State }) {
  if (!s.wolves && !s.mods.wolfFree) return null;
  const n = wolfForecast(s);
  const raid = raidChance(s);
  return (
    <p className={`p3-line${raid >= 0.24 ? ' warn' : ''}`} title="Дозор режет потери от волков втрое и не даёт стае напасть ночью. Собаки тоже помогают.">
      🐺 Волков рядом: {s.wolves} · унесут ~{n}🐑
      {raid > 0 ? <> · <b>ночной набег: {Math.round(raid * 100)}%</b> (−10% отары) — поставь дозор</> : s.done.includes('guard') ? ' · дозор стоит' : ''}
    </p>
  );
}

function Winter({ s }: { s: State }) {
  const se = season(s);
  if (se === 0) return <p className="p3-line">🌱 Весна: {grassText(s)}</p>;
  const w = winterForecast(s);
  return (
    <p className="p3-line" title="Зимой овцам нужен корм: тебін (подснежная трава) и сено. Голодные мрут.">
      ❄️ Зимой: 🌾{w.hay} + тебін ~{w.pasture} на {w.need}🐑 → {w.hungry ? <b className="warn">голодных {w.hungry}, умрёт ~{w.die}</b> : <>умрёт ~{w.die}</>} · в жұт ~{w.dieZhut}
      {se >= 2 && <> · <i>{s.omen}</i></>}
    </p>
  );
}

function Panel({ s, obj, set, act }: { s: State; obj: Obj; set(s: State): void; act(id: string): void }) {
  const se = season(s);
  // пройденный путь не показываем
  const acts = ACTS.filter((a) => a.obj === obj && a.seasons.includes(se) && !(/^upx?_/.test(a.id) && ['путь пройден', 'только за серебро'].includes(a.why?.(s) ?? '')));
  const risk = riskIfMore(s);
  return (
    <section className="p3-panel">
      <h3>{OBJ_NAME[obj]}</h3>
      <PathBlock s={s} obj={obj} />
      {obj === 'family' && (
        <p className="p3-people">
          {s.people.map((p) => p.name).join(' · ')}
          {s.kids ? ` · детей ${s.kids}` : ''} <span className="muted">(юрта вмещает {YURT[s.yurt].cap})</span>
        </p>
      )}
      {obj === 'horses' && (
        <p className="p3-explain">
          <b>Табун.</b> {FREE_HORSES} коня пасутся у юрты сами, остальным нужен табунщик: один на {horsesPerHerder(s)} коней.
          Без табунщика кони уходят в степь. Чем больше табун, тем чаще приходят конокрады.
        </p>
      )}
      {obj === 'yurt' && <p className="p3-people">{YURT[s.yurt].name}{s.qora ? ` · кора ${s.qora}` : ''}</p>}
      {obj === 'herd' && (
        <>
          <p className="p3-people">
            Жир {Math.round(s.fat * 100)}% · собак {s.dogs}
          </p>
          <p className="p3-explain">
            <b>Жир</b> — упитанность отары. Нагуливают летом, на дальнем жайляу втрое быстрее. Жирные овцы
            осенью дороже на базаре и легче переносят зиму. Кого зимой хватило сена, те весной приносят больше ягнят.
          </p>
          <p className="p3-explain">
            <b>Собаки</b> (тобеты, на базаре по {DOG_PRICE}🪙) — пастухи, которым не нужна рука: каждая пасёт ещё {DOG_CAP} овец
            и отгоняет волков, потери от них на {Math.round(DOG_WOLF * 100)}% меньше. Сейчас собак {s.dogs} из 3.
          </p>
        </>
      )}
      <div className="p3-acts">
        {acts.length === 0 && <p className="muted">В этот сезон здесь дел нет.</p>}
        {acts.map((a) => {
          const st = actState(s, a);
          const done = !a.repeat && s.done.includes(a.id);
          return (
            <button key={a.id} type="button" className={`p3-act${done ? ' done' : ''}`} disabled={!st.ok} onClick={() => act(a.id)}>
              <span className="n">{done ? `✓ ${doneLabel(s, a.id)}` : actName(s, a)}</span>
              {!done && <span className="h">{a.hint(s)}</span>}
              <span className="c">
                {st.why && !done ? st.why : a.dela ? '1 рука' : 'без руки'}
                {st.ok && a.dela && risk.sheep > 0 ? <em> · ⚠ {risk.sheep}🐑 без пастуха</em> : null}
                {st.ok && a.dela && risk.horses > 0 ? <em> · ⚠ {risk.horses}🐎 без табунщика</em> : null}
                {st.ok && lambCost(s, a.id) > 0 ? <em> · ⚠ ягнят будет на ~{lambCost(s, a.id)} меньше</em> : null}
              </span>
            </button>
          );
        })}
      </div>
      {obj === 'bazaar' && bazaarOpen(s) && <Bazaar s={s} set={set} />}
    </section>
  );
}

function Bazaar({ s, set }: { s: State; set(s: State): void }) {
  const b = (t: Trade, label: string, n = 1) => (
    <button type="button" disabled={!!tradeWhy(s, t, n)} title={tradeWhy(s, t, n) ?? undefined} onClick={() => set(trade(s, t, n))}>
      {t === 'sellHay' && tradeWhy(s, t, n)?.startsWith('нужно') ? `сено ${tradeWhy(s, t, n)}` : label}
    </button>
  );
  return (
    <div className="p3-bazaar">
      {season(s) === 0 && <p className="p3-line warn">⚠ Весна: проданная сейчас овца уносит и своего ягнёнка. Продавать выгоднее осенью, когда овцы жирные.</p>}
      <div><span>🐑 {sheepPrice(s)}🪙</span>{b('sellSheep', '−1')}{b('sellSheep', '−5', 5)}{b('buySheep', `+1 · ${sheepBuyPrice(s)}🪙`)}{b('buySheep', '+5', 5)}</div>
      <div><span>🐎 {horsePrice(s)}🪙</span>{b('sellHorse', '−1')}{b('buyHorse', `+1 · ${horsePrice(s) + 6}🪙`)}</div>
      <div><span>🌾 {hayPrice(s)}🪙</span>{b('buyHay', `+${HAY_PACK}🌾`)}{b('sellHay', `−${HAY_PACK}🌾 · +${haySellPrice(s)}🪙`)}</div>
      <div>
        <span>🐕 {DOG_PRICE}🪙</span>{b('buyDog', '+1 тобет')}
        <small className="muted">каждый пасёт ещё {DOG_CAP} овец и отгоняет волков (−{Math.round(DOG_WOLF * 100)}%) · у тебя {s.dogs}/3</small>
      </div>
    </div>
  );
}

function EventCard({ s, onChoose, onGo }: { s: State; onChoose(i: number): void; onGo(): void }) {
  const e = eventById(s.event!);
  return (
    <div className="p3-over">
      <div className="p3-card">
        <div className="p3-season">{SEASONS[season(s)]} · год {year(s)}</div>
        <h2><span>{e.icon}</span> {e.title}</h2>
        <p>{e.text(s)}</p>
        {s.eventResult ? (
          <>
            <p className="p3-result">{s.eventResult}</p>
            <button type="button" className="p3-go" onClick={onGo}>К делам →</button>
          </>
        ) : (
          <div className="p3-choices">
            {e.choices.map((c, i) => {
              const why = c.why?.(s) ?? null;
              return (
                <button key={i} type="button" disabled={!!why} onClick={() => onChoose(i)}>
                  {choiceLabel(s, c)}
                  {why && <small> — {why}</small>}
                  {!why && choiceLambCost(s, i) > 0 && <small className="warn"> — ⚠ ягнят будет на ~{choiceLambCost(s, i)} меньше</small>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Report({ s, onGo }: { s: State; onGo(): void }) {
  return (
    <div className="p3-over">
      <div className="p3-card">
        <h2>Итог: {SEASONS[season(s)].toLowerCase()}</h2>
        <ul className="p3-rep">
          {s.report.length === 0 && <li>Сезон прошёл спокойно.</li>}
          {s.report.map((l, i) => (
            <li key={i} className={l.n === undefined ? '' : l.n >= 0 ? 'plus' : 'minus'}>
              <span>{l.icon} {l.text}</span>
              {l.n !== undefined && <b>{l.n > 0 ? '+' : ''}{l.n}{l.icon === '🥩' ? '%' : ''}</b>}
            </li>
          ))}
        </ul>
        <p className="p3-sum">🐑 {s.sheep} · 🐎 {s.horses} · 🪙 {s.silver} · 🌾 {s.hay} → <b>{value(s)}/{GOAL}</b></p>
        <button type="button" className="p3-go" onClick={onGo}>Дальше →</button>
      </div>
    </div>
  );
}

function StartScreen({ onPick }: { onPick(id: StartId): void }) {
  const coat: Record<StartId, string> = { zhetim: '#7a6a52', zhylqy: '#3f6f9a', mirza: '#1f2b4d' };
  return (
    <main className="p3-start">
      <h1>Бай</h1>
      <p className="lead">Три года в степи. Разведи скот и стань баем.</p>
      <div className="p3-starts">
        {STARTS.map((st) => (
          <button key={st.id} type="button" className="p3-startcard" onClick={() => onPick(st.id)}>
            <svg viewBox="-40 -90 80 95" className="p3-portrait" aria-hidden>
              <Person x={0} y={0} k={1.1} coat={coat[st.id]} hat={st.id === 'zhetim' ? 'none' : 'kalpak'} />
            </svg>
            <b>{st.name} · {st.who}</b>
            <span>{st.line}</span>
            <small>🐑{st.sheep} 🐎{st.horses} 🪙{st.silver} · {YURT[st.yurt].name} · 👥{st.people.length}</small>
            <small className="perk">{st.perk}</small>
          </button>
        ))}
      </div>
    </main>
  );
}

function EndScreen({ s, onAgain }: { s: State; onAgain(): void }) {
  const h = s.history;
  const max = Math.max(...h, 10);
  const pts = h.map((v, i) => `${(i / Math.max(1, h.length - 1)) * 300},${100 - (v / max) * 90}`).join(' ');
  return (
    <main className="p3-start">
      <h1>{title(s)}</h1>
      <p className="lead">
        {s.hero} за {YEARS} года: 🐑 {s.sheep} · 🐎 {s.horses} · 🪙 {s.silver} · 🤝 {s.bedel} → <b>{value(s)}</b> (бай — от {GOAL})
      </p>
      <svg viewBox="0 0 300 100" className="p3-chart">
        <polyline points={pts} fill="none" stroke="#a3271f" strokeWidth="3" />
      </svg>
      <div className="p3-endbtns">
        <button type="button" className="p3-go" onClick={onAgain}>Сыграть ещё</button>
        {s.journal?.length ? <CopyJournal s={s} /> : null}
      </div>
    </main>
  );
}

function CopyJournal({ s }: { s: State }) {
  const [ok, setOk] = useState(false);
  const text = [`${s.hero} (${s.start}) → ${title(s)}, ${value(s)}`, ...(s.journal ?? [])].join('\n');
  return (
    <button type="button" className="p3-ghost" onClick={() => navigator.clipboard?.writeText(text).then(() => setOk(true), () => setOk(false))}>
      {ok ? 'Скопировано ✓' : 'Скопировать журнал партии'}
    </button>
  );
}

const CAL = [
  ['🐑 окот сам', '🐎 жеребята сами', '✂️ стрижка', '🏇 запись на байгу'],
  ['🥩 нагул жира', '🌾 сенокос', '⛰ жайляу', '🏇 тренировка'],
  ['🌾 сенокос', '🪙 жирные дороже', '🏇 байга', '⚖️ суд бия'],
  ['❄️ едят сено', '🐺 волки злее', '🦊 охота'],
];
/** что когда происходит в году — чтобы не запоминать */
function Calendar({ s }: { s: State }) {
  const cur = season(s);
  return (
    <ol className="p3-cal" aria-label="Год кочевника">
      {SEASONS.map((name, i) => (
        <li key={name} className={i === cur ? 'now' : i < cur ? 'past' : ''}>
          <b>{name}</b>
          <span>{(i === 2 && year(s) === YEARS ? [...CAL[i], '🎉 итоговый той'] : CAL[i]).join(' · ')}</span>
        </li>
      ))}
    </ol>
  );
}

const PATH_ICON: Record<PathId, string> = { otara: '🐑', tabun: '🐎', sauda: '🐫', ru: '👴' };
const BET_PATH: Record<Bet['id'], PathId> = { caravan: 'sauda', baiga: 'tabun', zimovye: 'ru' };

/** путь этого объекта: где ты сейчас и с кем испортил отношения */
function PathBlock({ s, obj }: { s: State; obj: Obj }) {
  const p = PATH_IDS.find((x) => PATHS[x].obj === obj);
  if (!p) return null;
  const lv = pathLevel(s, p);
  const got = PATHS[p].levels.slice(0, lv);
  const warn =
    p === 'sauda' && s.rel.alim < 0 ? 'Әлім в обиде: скидки на базаре нет.' :
    p === 'ru' && s.rel.aksakal < 0 ? 'Аксакалы в обиде: помощи рода нет.' :
    p === 'tabun' && s.rel.tileu < 0 ? 'Тілеу злится: конокрады приходят вдвое чаще.' : null;
  return (
    <div className="p3-path">
      <b>Путь «{PATHS[p].name}»</b> <span className="p3-pdots">{[0, 1, 2].map((i) => <i key={i} className={i < lv ? 'on' : ''} />)}</span>
      {got.length ? <small>{got.map((l) => `${l.name}: ${l.text}`).join(' · ')}</small> : <small>Ещё не вкладывался. Первый уровень — делом ниже.</small>}
      {warn && <small className="warn">⚠ {warn}</small>}
    </div>
  );
}

/** четыре пути: где ты в каждом */
function PathStrip({ s }: { s: State }) {
  return (
    <ul className="p3-paths" aria-label="Пути развития">
      {PATH_IDS.map((p) => (
        <li key={p} className={pathLevel(s, p) ? 'has' : ''}>
          <span>{PATH_ICON[p]} {PATHS[p].name}</span>
          <span className="p3-pdots">{[0, 1, 2].map((i) => <i key={i} className={i < pathLevel(s, p) ? 'on' : ''} />)}</span>
          {s.bets.some((b) => BET_PATH[b.id] === p) && <em title="ставка идёт">⏳</em>}
        </li>
      ))}
    </ul>
  );
}

const when = (n: number) => (n <= 0 ? 'в конце этого сезона' : n === 1 ? 'через сезон' : `через ${n} сезона`);

/** ставки в ожидании итога */
function Bets({ s }: { s: State }) {
  if (!s.bets.length) return null;
  return (
    <>
      {s.bets.map((b, i) => {
        const p = Math.round(betChance(s, b) * 100);
        const left = b.due - s.turn;
        const txt =
          b.id === 'caravan' ? `🐫 Караван вернётся ${when(left)} · шанс ${p}%` :
          b.id === 'baiga' ? `🏇 Большая байга ${when(left)} · шанс ${p}%${season(s) === 1 && !s.flags.trained ? ' · тренировка летом даст +10%' : ''}` :
          `⚖️ Съезд биев решит ${when(left)} · шанс ${p}%`;
        return <p key={i} className="p3-line">{txt}</p>;
      })}
    </>
  );
}
