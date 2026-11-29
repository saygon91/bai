import { useEffect, useState } from 'react';
import {
  ACTS, GOAL, HAY_PACK, DOG_PRICE, RAM_PRICE, SEASONS, STARTS, TITLES, YEARS, YURT,
  actState, bazaarOpen, choose, doAct, endSeason, eventById, grassText, hayPrice, herdInfo, horsePrice, newGame, nextSeason,
  riskIfMore, season, sheepPrice, title, toAct, trade, tradeWhy, value, winterForecast, year,
  type Obj, type StartId, type State, type Trade,
} from './sim';
import { Person, Scene } from './Scene';

const KEY = 'bai-proto3';
const OBJ_NAME: Record<Obj, string> = { herd: 'Отара', horses: 'Табун', yurt: 'Юрта', family: 'Семья', steppe: 'Степь', bazaar: 'Базар' };

function load(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as State;
    // сохранение от другой версии прототипа — начинаем заново
    if (!s || typeof s.turn !== 'number' || !Array.isArray(s.people) || !s.phase) return null;
    return s;
  } catch {
    return null;
  }
}

export function Proto3() {
  const [s, setS] = useState<State | null>(load);
  const [sel, setSel] = useState<Obj | null>(null);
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
        <div className="p3-stage">
          <Scene s={s} sel={sel} badges={badges} onPick={(o) => setSel(sel === o ? null : o)} />
          {s.phase === 'event' && <EventCard s={s} onChoose={(i) => setS(choose(s, i))} onGo={() => setS(toAct(s))} />}
          {s.phase === 'report' && <Report s={s} onGo={() => { setSel(null); setS(nextSeason(s)); }} />}
        </div>
        {s.phase === 'act' && (
          <>
            <Hands s={s} />
            <Winter s={s} />
            {sel ? <Panel s={s} obj={sel} set={setS} /> : <p className="p3-tip">Нажми на юрту, отару, табун, семью, степь или базар. Цифра на значке — сколько там дел.</p>}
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
      <div className="p3-goal" title={`Богатство: овцы + кони×5 + серебро/6 + хозяйство (юрта, кора, порода). ${TITLES.map((x) => `${x.name} от ${x.from}`).join(', ')}`}>
        <span>до Бая</span>
        <div className="p3-bar"><i style={{ width: `${Math.min(100, (v / GOAL) * 100)}%` }} /></div>
        <b>{v}/{GOAL}</b>
        <button type="button" className="p3-restart" onClick={onRestart} title="Новая игра">↺</button>
      </div>
    </header>
  );
}

function Hands({ s }: { s: State }) {
  const h = herdInfo(s);
  const dots = Array.from({ length: h.hands }, (_, i) => i < s.used);
  return (
    <div className="p3-hands">
      <span className="p3-dots" title="Руки: каждый человек — одно дело за сезон. Кто не занят делом — пасёт отару.">
        {dots.map((d, i) => <i key={i} className={d ? 'on' : ''} />)}
      </span>
      <span>
        Свободно рук: <b>{h.left}</b> · пасти нужно {h.needed}
      </span>
      {h.unattended > 0 && <span className="warn">⚠ без пастуха {h.unattended}🐑</span>}
    </div>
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

function Panel({ s, obj, set }: { s: State; obj: Obj; set(s: State): void }) {
  const se = season(s);
  const acts = ACTS.filter((a) => a.obj === obj && a.seasons.includes(se));
  const risk = riskIfMore(s);
  return (
    <section className="p3-panel">
      <h3>{OBJ_NAME[obj]}</h3>
      {obj === 'family' && (
        <p className="p3-people">
          {s.people.map((p) => p.name).join(' · ')}
          {s.kids ? ` · детей ${s.kids}` : ''} <span className="muted">(юрта вмещает {YURT[s.yurt].cap})</span>
        </p>
      )}
      {obj === 'yurt' && <p className="p3-people">{YURT[s.yurt].name}{s.qora ? ` · кора ${s.qora}` : ''}</p>}
      {obj === 'herd' && (
        <p className="p3-people">
          Жир {Math.round(s.fat * 100)}% · порода {s.breed} · собак {s.dogs}
        </p>
      )}
      <div className="p3-acts">
        {acts.length === 0 && <p className="muted">В этот сезон здесь дел нет.</p>}
        {acts.map((a) => {
          const st = actState(s, a);
          const done = !a.repeat && s.done.includes(a.id);
          return (
            <button key={a.id} type="button" className={`p3-act${done ? ' done' : ''}`} disabled={!st.ok} onClick={() => set(doAct(s, a.id))}>
              <span className="n">{done ? '✓ ' : ''}{a.name}</span>
              <span className="h">{a.hint(s)}</span>
              <span className="c">
                {st.why && !done ? st.why : a.dela ? '1 рука' : 'без руки'}
                {st.ok && a.dela && risk > 0 ? <em> · ⚠ {risk}🐑 без пастуха</em> : null}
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
    <button type="button" disabled={!!tradeWhy(s, t, n)} onClick={() => set(trade(s, t, n))}>
      {label}
    </button>
  );
  return (
    <div className="p3-bazaar">
      <div><span>🐑 {sheepPrice(s)}🪙</span>{b('sellSheep', '−1')}{b('sellSheep', '−5', 5)}{b('buySheep', `+1 · ${sheepPrice(s) + 1}🪙`)}{b('buySheep', '+5', 5)}</div>
      <div><span>🐎 {horsePrice(s)}🪙</span>{b('sellHorse', '−1')}{b('buyHorse', `+1 · ${horsePrice(s) + 6}🪙`)}</div>
      <div><span>🌾 {hayPrice(s)}🪙</span>{b('buyHay', `+${HAY_PACK}🌾`)}</div>
      <div><span>🐕 {DOG_PRICE}🪙</span>{b('buyDog', '+1 собака')}</div>
      <div><span>🐏 {s.breed < 2 ? `${RAM_PRICE[s.breed]}🪙` : '—'}</span>{b('buyRam', 'баран-производитель')}</div>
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
                  {c.label}
                  {why && <small> — {why}</small>}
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
      <button type="button" className="p3-go" onClick={onAgain}>Сыграть ещё</button>
    </main>
  );
}
