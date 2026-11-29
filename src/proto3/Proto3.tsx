import { useEffect, useState } from 'react';
import {
  ACTS, GOAL, HAY_PACK, DOG_PRICE, RAM_PRICE, SEASONS, STARTS, TITLES, YEARS, YURT,
  actState, bazaarOpen, choose, doAct, endSeason, eventById, grassText, hayPrice, herdInfo, horsePrice, newGame, nextSeason,
  ramGain, riskIfMore, season, sheepPrice, title, toAct, trade, tradeWhy, value, winterForecast, year,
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
      <main className={`p3-main${s.phase === 'act' ? ' acting' : ''}`}>
        <div className="p3-left">
          <div className="p3-stage">
            <Scene s={s} sel={sel} badges={badges} onPick={(o) => setSel(sel === o ? null : o)} />
            {s.phase === 'event' && <EventCard s={s} onChoose={(i) => setS(toAct(choose(s, i)))} />}
            {s.phase === 'report' && <Report s={s} onGo={() => { setSel(null); setS(nextSeason(s)); }} />}
          </div>
          {s.phase === 'act' && (
            <>
              <LastReport s={s} />
              {s.event && s.eventResult && (
                <p className="p3-last"><b>{eventById(s.event).icon} {eventById(s.event).title}</b><span>{s.eventResult}</span></p>
              )}
              <Winter s={s} />
            </>
          )}
        </div>
        {s.phase === 'act' && (
          <div className="p3-right">
            <div className="p3-bar2">
              <Hands s={s} />
              <button type="button" className="p3-go" onClick={() => { setSel(null); setS(nextSeason(endSeason(s))); }}>
                Закончить {['весну', 'лето', 'осень', 'зиму'][season(s)]} →
              </button>
            </div>
            <Acts s={s} sel={sel} set={setS} />
          </div>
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

const OBJ_ORDER: Obj[] = ['herd', 'horses', 'steppe', 'yurt', 'family', 'bazaar'];

/** все дела сезона сразу; клик по сцене подсвечивает свою группу */
function Acts({ s, sel, set }: { s: State; sel: Obj | null; set(s: State): void }) {
  const se = season(s);
  const risk = riskIfMore(s);
  const note: Partial<Record<Obj, string>> = {
    herd: `жир ${Math.round(s.fat * 100)}% · порода ${s.breed}/2 · собак ${s.dogs}`,
    yurt: `${YURT[s.yurt].name}${s.qora ? ` · кора ${s.qora}` : ''}`,
    family: `${s.people.map((p) => p.name).join(', ')}${s.kids ? ` · детей ${s.kids}` : ''} · мест ${YURT[s.yurt].cap}`,
  };
  useEffect(() => {
    if (sel) document.getElementById(`p3g-${sel}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [sel]);
  return (
    <section className="p3-groups">
      {OBJ_ORDER.map((obj) => {
        const acts = ACTS.filter((a) => a.obj === obj && a.seasons.includes(se) && !(a.id === 'fire' && !s.people.some((p) => p.role === 'hired')));
        if (!acts.length) return null;
        return (
          <div key={obj} id={`p3g-${obj}`} className={`p3-group${sel === obj ? ' sel' : ''}`}>
            <h3>{OBJ_NAME[obj]} {note[obj] && <small>{note[obj]}</small>}</h3>
            <div className="p3-acts">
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
          </div>
        );
      })}
    </section>
  );
}

/** итог прошлого сезона — одной строкой над делами */
function LastReport({ s, last }: { s: State; last?: boolean }) {
  if (s.turn === 0) return null;
  const prev = SEASONS[last ? season(s) : (season(s) + 3) % 4].toLowerCase();
  return (
    <p className="p3-last">
      <b>Итог: {prev}</b>
      {s.report.length === 0 && <span>спокойно</span>}
      {s.report.map((l, i) => (
        <span key={i} className={l.n === undefined ? '' : l.n >= 0 ? 'plus' : 'minus'}>
          {l.icon} {l.text}{l.n !== undefined && <> {l.n > 0 ? '+' : ''}{l.n}{l.icon === '🥩' ? '%' : ''}</>}
        </span>
      ))}
    </p>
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
      <div>
        <span>🐏 {s.breed < 2 ? `${RAM_PRICE[s.breed]}🪙` : '—'}</span>{b('buyRam', 'породистый баран')}
        <small className="muted">{s.breed < 2 ? `каждую весну ягнят +20% (сейчас это +${ramGain(s)} в год)` : 'порода лучшая'}</small>
      </div>
    </div>
  );
}

function EventCard({ s, onChoose }: { s: State; onChoose(i: number): void }) {
  const e = eventById(s.event!);
  return (
    <div className="p3-over">
      <div className="p3-card">
        <LastReport s={s} />
        <div className="p3-season">{SEASONS[season(s)]} · год {year(s)}</div>
        <h2><span>{e.icon}</span> {e.title}</h2>
        <p>{e.text(s)}</p>
        <div className="p3-choices">
          {e.choices.map((c, k) => {
            const why = c.why?.(s) ?? null;
            return (
              <button key={k} type="button" disabled={!!why} onClick={() => onChoose(k)}>
                {c.label}
                {why && <small> — {why}</small>}
              </button>
            );
          })}
        </div>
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
      <LastReport s={s} last />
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
