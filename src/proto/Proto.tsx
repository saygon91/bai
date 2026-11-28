import { useEffect, useState } from 'react';
import { afterResult, buy, hint, newGame, play, rank, RANKS, SEASON_RU, SIGNS, value, type Camp, type State } from './sim';

function Flock({ n, kind }: { n: number; kind: 'sheep' | 'horse' }) {
  const shown = Math.min(n, kind === 'sheep' ? 60 : 12);
  return (
    <div className={`flock ${kind}`}>
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} style={{ animationDelay: `${(i % 12) * 30}ms` }} />
      ))}
      {n > shown && <em>+{n - shown}</em>}
    </div>
  );
}

function SignChip({ id, stats }: { id: string; stats: State['signStats'] }) {
  const sg = SIGNS.find((s) => s.id === id)!;
  const st = stats[id];
  return (
    <li className="sign">
      <span className="sign-icon">{sg.icon}</span>
      <span>{sg.text}</span>
      {st && <small title="сколько раз признак подтвердился">верно {st.right} из {st.seen}</small>}
    </li>
  );
}

export function Proto() {
  const [s, setS] = useState<State>(newGame);
  const [sel, setSel] = useState<Camp | 'stay' | null>(null);
  const [moving, setMoving] = useState<Camp | null>(null);
  const r = rank(s);
  const nextRank = RANKS[RANKS.indexOf(r) + 1];
  const v = value(s);
  const pct = nextRank ? Math.min(100, ((v - r.at) / (nextRank.at - r.at)) * 100) : 100;

  useEffect(() => setSel(null), [s.turns]);

  const go = () => {
    if (!sel) return;
    if (sel !== 'stay') {
      setMoving(sel);
      setTimeout(() => {
        setS((st) => play(st, sel));
        setMoving(null);
      }, 650);
    } else setS((st) => play(st, 'stay'));
  };

  const home = moving ?? s.camp;
  const winter = s.season === 'winter';
  const need = Math.ceil(s.sheep * 0.5);

  return (
    <div className={`proto season-${s.season}`}>
      <header className="top">
        <div className="ladder">
          {RANKS.map((x, i) => (
            <span key={x.id} className={RANKS.indexOf(r) >= i ? 'rung done' : 'rung'}>
              {x.title}
              <small>{x.at}</small>
            </span>
          ))}
          <div className="bar">
            <div style={{ width: `${pct}%` }} />
          </div>
          <small className="bar-text">{nextRank ? `${v} / ${nextRank.at} до «${nextRank.title}»` : 'Ты бай!'}</small>
        </div>
        <div className="stats">
          <b>{SEASON_RU[s.season]}</b> · год {s.year}
          <span>🐑 {s.sheep}</span>
          <span>🐎 {s.horses}</span>
          <span className={winter || s.season === 'autumn' ? (s.hay < need ? 'warn' : '') : ''}>🌾 сено {s.hay}{winter || s.season === 'autumn' ? ` / нужно ${need}` : ''}</span>
        </div>
        {s.quest && <div className="quest">🎯 {s.quest.text} <small>(+{s.quest.reward})</small></div>}
      </header>

      <main className="field">
        <svg className="map" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 70 Q30 60 50 72 T100 66 V100 H0Z" className="hill" />
          <path d="M0 30 Q20 22 40 32 T100 26" className="ridge" />
          {s.options.map((c) => (
            <line key={c.id} x1={s.camp.x} y1={s.camp.y} x2={c.x} y2={c.y} className={sel && sel !== 'stay' && sel.id === c.id ? 'route on' : 'route'} />
          ))}
        </svg>
        {s.options.map((c) => (
          <button key={c.id} type="button" className={sel && sel !== 'stay' && sel.id === c.id ? 'camp on' : 'camp'} style={{ left: `${c.x}%`, top: `${c.y}%` }} onClick={() => setSel(c)}>
            <span className="camp-name">{c.name}</span>
            <span className="camp-signs">{c.signs.map((id) => SIGNS.find((x) => x.id === id)!.icon).join(' ')}</span>
          </button>
        ))}
        <button type="button" className={sel === 'stay' ? 'aul on' : 'aul'} style={{ left: `${home.x}%`, top: `${home.y}%` }} onClick={() => setSel('stay')}>
          <span className="yurt" />
          <span className="camp-name">{s.camp.name}</span>
        </button>
        <div className="herd">
          <Flock n={s.sheep} kind="sheep" />
          <Flock n={s.horses} kind="horse" />
        </div>
      </main>

      <aside className="panel">
        {!sel && <p className="hint">{winter ? 'Где зимовать? Смотри на признаки снега и укрытия.' : 'Куда кочевать в этом сезоне? Нажми на стоянку.'}</p>}
        {sel === 'stay' && (
          <>
            <h2>Остаться: {s.camp.name}</h2>
            <p className="hint">Здесь всё знакомо, но трава уже вытоптана — станет хуже на ступень.</p>
          </>
        )}
        {sel && sel !== 'stay' && (
          <>
            <h2>{sel.name}</h2>
            <ul className="signs">{sel.signs.map((id) => <SignChip key={id} id={id} stats={s.signStats} />)}</ul>
            {hint(s, sel).map((h) => <p key={h} className="hint strong">{h}</p>)}
          </>
        )}
        <button type="button" className="go" disabled={!sel || !!moving} onClick={go}>
          {sel === 'stay' ? 'Остаться на сезон' : winter ? 'Зимовать здесь' : 'Кочевать'} →
        </button>
      </aside>

      {s.phase === 'result' && s.result && (
        <div className="overlay" onClick={() => setS(afterResult)}>
          <section className="card">
            <h2>{s.result.campName}</h2>
            <ul className="res">
              {s.result.lines.map((l, i) => (
                <li key={i} className={l.kind}>
                  {l.text}
                  {l.delta !== 0 && <b>{l.delta > 0 ? `+${l.delta}` : l.delta}</b>}
                </li>
              ))}
            </ul>
            {s.result.revealed.length > 0 && (
              <p className="check">
                Признаки: {s.result.revealed.map((x) => `${x.sign} — ${x.right ? 'не обманул' : 'обманул'}`).join('; ')}
              </p>
            )}
            {s.result.quest && <p className="quest-done">{s.result.quest}</p>}
            {s.result.rankUp && <p className="rankup">Теперь ты — {s.result.rankUp}!</p>}
            <button type="button" className="go">Дальше</button>
          </section>
        </div>
      )}

      {s.phase === 'shop' && (
        <div className="overlay">
          <section className="card">
            <h2>Весенняя ярмарка</h2>
            <p className="hint">Новый год. Во что вложить овец? Можно ничего не брать.</p>
            <div className="shop">
              {s.shop.map((u) => (
                <button key={u.id} type="button" className="offer" disabled={s.sheep < u.cost + 5} onClick={() => setS((st) => buy(st, u.id))}>
                  <b>{u.title}</b>
                  <span>{u.text}</span>
                  <em>{u.cost} овец</em>
                </button>
              ))}
            </div>
            <button type="button" className="go ghost" onClick={() => setS((st) => buy(st, null))}>
              Ничего не брать
            </button>
          </section>
        </div>
      )}

      {(s.phase === 'won' || s.phase === 'lost') && (
        <div className="overlay">
          <section className="card">
            <h2>{s.phase === 'won' ? 'Ты стал баем!' : 'Степь забрала всё'}</h2>
            <p>
              {s.phase === 'won' ? `За ${s.year} лет, ${s.turns} кочёвок.` : `На ${s.year}-м году. Скота не осталось.`} Улучшения: {s.upgrades.length || 'нет'}.
            </p>
            <button type="button" className="go" onClick={() => setS(newGame())}>
              Ещё раз
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
