import { useState } from 'react';
import {
  ANIMALS,
  BAI,
  bazaarRumors,
  bid,
  bidUpTo,
  BID_STEP,
  buy,
  buyFair,
  buyHay,
  buyPrice,
  canReach,
  canSeePrices,
  chooseStart,
  closeAuction,
  endBazaar,
  endSummer,
  fairOffers,
  feedNow,
  finalTitle,
  gainFrom,
  goBazaar,
  HAY_PACK,
  hayPrice,
  HINTS,
  horseLead,
  leave,
  LEAVE,
  leaveOutlook,
  myBudget,
  newGame,
  nextYear,
  OMEN_TEXT,
  pledgeCost,
  rivalBudget,
  rivalMood,
  scout,
  SCOUTS,
  sell,
  sellPrice,
  setHerders,
  springNow,
  standings,
  STARTS,
  summerPlan,
  toFair,
  toi,
  value,
  winter,
  winterOptions,
  worthToMe,
  YEARS,
  type Animal,
  type Lot,
  type State,
} from './sim';

const SEASON = { start: 'Начало', auction: 'Көктем · сход у бия', summer: 'Жаз · жайлау', autumn: 'Күз · откочёвка', bazaar: 'Күз · базар', winter: 'Қыс · зимовка', report: 'Итог года', fair: 'Ярмарка', end: 'Конец пути' } as const;
const ANIMAL_LIST: Animal[] = ['sheep', 'horse', 'camel'];

function Top({ s }: { s: State }) {
  const count: Record<Animal, number> = { sheep: s.sheep, horse: s.horses, camel: s.camels };
  return (
    <header className="p2-top">
      <div>
        <b>{SEASON[s.phase]}</b> · год {s.year} из {YEARS}
        {s.qystau && <span className="p2-q"> · «{s.qystau.name}»</span>}
        {s.pledge > 0 && <span className="p2-q"> · бию {s.pledge}</span>}
      </div>
      <div className="p2-res">
        {ANIMAL_LIST.map((a) => (
          <span key={a} title={`${ANIMALS[a].name}: ${ANIMALS[a].role}`}>
            {ANIMALS[a].icon} {count[a]}
          </span>
        ))}
        <span title="Серебро">🪙 {s.silver}</span>
        <span className="p2-val">
          💰 {value(s)}/{BAI.wealth} · 🤝 {s.bedel}/{BAI.bedel}
        </span>
      </div>
    </header>
  );
}

function Hint({ s, on }: { s: State; on: boolean }) {
  const h = HINTS[s.phase];
  if (!on || !h) return null;
  return <p className="p2-hint">💡 {h}</p>;
}

const short = (name: string) => name.replace('аул ', '').replace('Есіма', 'Есім');

function Standings({ s, budgets }: { s: State; budgets?: boolean }) {
  return (
    <section className="p2-stand">
      <ol>
        {standings(s).map((x) => {
          const r = s.rivals.find((y) => y.name === x.name);
          const limit = budgets ? (r ? rivalBudget(r) : myBudget(s)) : null;
          return (
            <li key={x.name} className={x.me ? 'me' : ''} title={`богатство ${x.wealth} · уважение ${x.bedel}`}>
              <span>
                {short(x.name)} <small>🐑{x.sheep} 🐎{x.horses}</small>
              </span>
              <small>{limit !== null ? `ставит до ${limit}` : x.qystau ? `«${x.qystau}»` : 'без зимовки'}</small>
              <span>
                {x.wealth} · 🤝{x.bedel}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function LotCard({ s, l, i, up }: { s: State; l: Lot; i: number; up(f: (s: State) => State): void }) {
  const range = l.capLo === l.capHi ? `${l.cap}` : `${l.capLo}–${l.capHi}`;
  const reach = canReach(s, l);
  const leader = l.leader === 'me' ? 'ты' : l.leader === null ? '—' : short(s.rivals[l.leader].name);
  const g = gainFrom(s, l);
  const worth = worthToMe(s, l);
  const next = l.leader === null ? Math.max(BID_STEP, l.price) : l.price + BID_STEP;
  // торговаться так, чтобы осталась хотя бы половина выгоды
  const limit = Math.min(next + Math.floor((worth - next) / 2 / BID_STEP) * BID_STEP, myBudget(s));
  const wanting = rivalMood(s, l).filter((m) => /хочет|колеблется/.test(m.mood) && !/ведёт здесь/.test(m.mood));
  const price = l.leader === 'me' ? l.price : next;
  return (
    <article className={l.leader === 'me' ? 'p2-lot mine' : 'p2-lot'}>
      <h3>
        {l.name} {l.far && <small className="far">🐫</small>}
      </h3>
      <p className="p2-facts">
        <span title="сколько овец прокормит трава">🌾 {range}</span>
        <span title="укрытие от бурана">🏠 {l.shelterKnown ? ['нет', 'есть', 'отл.'][l.shelter] : '?'}</span>
        <span title="волки">🐺 {l.wolvesKnown ? (l.wolves ? 'есть' : 'нет') : '?'}</span>
      </p>
      <div className="p2-scouts">
        {SCOUTS.map((sc) => {
          const done = l.scouted.includes(sc.id) || l.scouted.includes('guide');
          if (done) return null;
          return (
            <button key={sc.id} type="button" title={`${sc.title}: ${sc.short}`} onClick={() => up((x) => scout(x, i, sc.id))}>
              🔍 {sc.id === 'boy' ? 'трава' : sc.id === 'elder' ? 'волки, укрытие' : 'всё'} · {sc.cost}
              {sc.unit === 'серебра' ? '🪙' : '🐑'}
            </button>
          );
        })}
      </div>
      <div className="p2-bidbox">
        <p>
          <b>{l.price}</b> ягнят · {leader}
          {wanting.length > 0 && <small> · хотят: {wanting.map((m) => short(m.name)).join(', ')}</small>}
        </p>
        {reach && (
          <p className="hint" title={`без зимовки к весне ~${g.without} овец`}>
            {l.leader === 'me' ? 'твоя' : `за ${next}`} → весной <b>{g.with - pledgeCost(s, price)}</b>🐑 <small>(без: {g.without})</small>
          </p>
        )}
        {!reach ? (
          <p className="warn">нужен верблюд</p>
        ) : l.leader === 'me' ? null : worth <= next ? (
          <p className="hint">уже не выгодно</p>
        ) : (
          <div className="row">
            <button type="button" className="go small" disabled={next > myBudget(s)} onClick={() => up((x) => bid(x, i))}>
              {next}
            </button>
            {limit > next && (
              <button type="button" className="ghost small" title="торговаться, пока выгодно" onClick={() => up((x) => bidUpTo(x, i, limit))}>
                до {limit}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Ledger({ s }: { s: State }) {
  const total = s.ledger.reduce((a, l) => a + l.value, 0);
  return (
    <ul className="p2-ledger">
      {s.ledger.map((l, i) => (
        <li key={i} className={l.value > 0 ? 'plus' : l.value < 0 ? 'minus' : ''}>
          <span>{l.label}</span>
          <b>{l.value > 0 ? `+${l.value}` : l.value || '·'}</b>
        </li>
      ))}
      <li className="total">
        <span>Итого, в овцах</span>
        <b>{total > 0 ? `+${total}` : total}</b>
      </li>
    </ul>
  );
}

function FeedBox({ s }: { s: State }) {
  const f = feedNow(s);
  const sp = springNow(s);
  return (
    <section className="p2-box p2-feed">
      <p title={`трава ${f.grass} · сено ${f.hay} · кони ${f.lead}`}>
        Жұт <b>{Math.round(s.zhutOmen * 100)} %</b> · корм <b>{f.total}</b> на {s.sheep}🐑
        {f.hungry > 0 ? <span className="warn"> · голодных {f.hungry}</span> : f.zhutHungry > 0 ? <span> · в жұт голодных {f.zhutHungry}</span> : <span className="ok"> · всех прокормишь</span>}
      </p>
      <p>
        Весной ~<b>{sp.normal}</b>🐑, в жұт ~<b>{sp.zhut}</b>
        {s.pledge ? <small> (−{s.pledge} бию)</small> : null}
      </p>
    </section>
  );
}

export function Proto2() {
  const [s, setS] = useState<State>(newGame);
  const [hints, setHints] = useState(true);
  const up = (f: (st: State) => State) => setS(f);
  const showHints = hints && s.year === 1;
  const mine = s.lots.find((l) => l.leader === 'me');

  return (
    <div className="p2">
      {s.phase !== 'start' && <Top s={s} />}
      <main className="p2-main">
        {s.phase === 'start' && (
          <>
            <h1>Бай</h1>
            <p className="lead">
              8 лет. Стань баем: богатство {BAI.wealth} и уважение {BAI.bedel}.
            </p>
            <div className="p2-starts">
              {STARTS.map((st) => (
                <button key={st.id} type="button" className="p2-start" onClick={() => up((x) => chooseStart(x, st.id))}>
                  <h3>{st.title}</h3>
                  <p className="rule">{st.rule}</p>
                  <p className="weak">− {st.weak}</p>
                  <small>
                    🐑 {st.sheep} · 🐎 {st.horses} · 🐫 {st.camels} · 🪙 {st.silver} · 🤝 {st.bedel}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}

        {s.phase === 'auction' && (
          <>
            <h2>Торг за зимовку</h2>
            <Hint s={s} on={showHints} />
            <Standings s={s} budgets />
            <div className="p2-lots">
              {s.lots.map((l, i) => (
                <LotCard key={l.id} s={s} l={l} i={i} up={up} />
              ))}
            </div>
            {s.auctionLog.length > 0 && (
              <ul className="p2-log">
                {s.auctionLog.slice(-3).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            <button type="button" className="go" onClick={() => up(closeAuction)}>
              Бий, решай → {mine ? `«${mine.name}» за ${pledgeCost(s, mine.price)} ягнят` : 'без зимовки'}
            </button>
          </>
        )}

        {s.phase === 'summer' &&
          (() => {
            const p = summerPlan(s);
            return (
              <>
                <h2>Лето: кто пасёт</h2>
                <Hint s={s} on={showHints} />
                <section className="p2-box">
                  <div className="row p2-stepper">
                    <button type="button" onClick={() => up((x) => setHerders(x, x.herders - 1))} disabled={s.herders <= 0}>
                      −
                    </button>
                    <b>
                      пасут {s.herders} из {p.need}
                    </b>
                    <button type="button" onClick={() => up((x) => setHerders(x, x.herders + 1))}>
                      +
                    </button>
                  </div>
                  <p>
                    Весной ~<b>{springNow(s, p.fat).normal}</b>🐑
                    {p.stray > 0 && <span className="warn"> · разбредутся {p.stray}</span>}
                    {p.fat > 1 && <span className="ok"> · ягнят +{Math.round((p.fat - 1) * 100)} %</span>}
                  </p>
                  <p>
                    Серебро: +{p.wool + p.craft}🪙{p.crafters > 0 ? ` (промысел ${p.crafters} чел.)` : ''}
                    {p.hired > 0 && <span> · наём −{p.hireCost}🪙</span>}
                  </p>
                </section>
                <button type="button" className="go" onClick={() => up(endSummer)} disabled={s.silver + p.wool + p.craft < p.hireCost}>
                  Дальше →
                </button>
              </>
            );
          })()}

        {s.phase === 'autumn' && (
          <>
            <h2>Когда сниматься?</h2>
            <Hint s={s} on={showHints} />
            <p className="lead">{OMEN_TEXT[s.autumnOmen]}</p>
            <div className="p2-choices">
              {LEAVE.map((o, i) => {
                const out = leaveOutlook(s, i);
                return (
                  <button key={o.weeks} type="button" className="p2-choice" onClick={() => up((x) => leave(x, i))}>
                    <b>{o.weeks ? `через ${o.weeks} нед.` : 'сразу'}</b>
                    <span>
                      → <b>{out.calm}</b>🐑
                    </span>
                    {out.risk > 0 ? (
                      <span className="warn">
                        снег {Math.round(out.risk * 100)} % → {out.snow}
                      </span>
                    ) : (
                      <span>без риска</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {s.phase === 'bazaar' && !s.bazaar && (
          <>
            <h2>Какой базар?</h2>
            <Hint s={s} on={showHints} />
            <FeedBox s={s} />
            <div className="p2-choices">
              {s.bazaars.map((b) => {
                const blocked = b.far && s.camels < 1;
                return (
                  <button key={b.id} type="button" className="p2-choice" disabled={blocked} onClick={() => up((x) => goBazaar(x, b.id))}>
                    <b>{b.name}</b>
                    <span>{canSeePrices(s) ? `🐑${sellPrice(s, b, 'sheep')} 🐎${sellPrice(s, b, 'horse')} 🐫${sellPrice(s, b, 'camel')} 🪙` : bazaarRumors(s)[b.id]}</span>
                    {b.far && <small>{blocked ? 'нужен верблюд' : 'далеко: −4 % в пути'}</small>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {s.phase === 'bazaar' &&
          s.bazaar &&
          (() => {
            const b = s.bazaars.find((x) => x.id === s.bazaar)!;
            return (
              <>
                <h2>Базар: {b.name}</h2>
                <Hint s={s} on={showHints} />
                <FeedBox s={s} />
                <section className="p2-trade">
                  {ANIMAL_LIST.map((a) => (
                    <div key={a} className="p2-tradecard" title={ANIMALS[a].role}>
                      <b>
                        {ANIMALS[a].icon} {a === 'sheep' ? s.sheep : a === 'horse' ? s.horses : s.camels}
                      </b>
                      <small>{a === 'horse' ? `кормит ${horseLead(1, s.start)}🐑` : a === 'camel' ? 'ведёт далеко' : ''}</small>
                      <div className="row">
                        <button type="button" title="продать" onClick={() => up((x) => sell(x, a, 1))}>
                          −1 · {sellPrice(s, b, a)}🪙
                        </button>
                        {a === 'sheep' && (
                          <button type="button" title="продать пять" onClick={() => up((x) => sell(x, a, 5))}>
                            −5
                          </button>
                        )}
                        <button type="button" title="купить" disabled={s.silver < buyPrice(s, b, a)} onClick={() => up((x) => buy(x, a, 1))}>
                          +1 · {buyPrice(s, b, a)}🪙
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="p2-tradecard" title={`Вязанка кормит ${HAY_PACK} овец всю зиму, и в жұт тоже. Каждая следующая дороже.`}>
                    <b>🌾 {s.hay}</b>
                    <small>сено, кормит {HAY_PACK}🐑</small>
                    <div className="row">
                      <button type="button" disabled={s.silver < hayPrice(s)} onClick={() => up(buyHay)}>
                        +{HAY_PACK} · {hayPrice(s)}🪙
                      </button>
                    </div>
                  </div>
                </section>
                <button type="button" className="go" onClick={() => up(endBazaar)}>
                  На зимовку →
                </button>
              </>
            );
          })()}

        {s.phase === 'winter' && (
          <>
            <h2>Зима</h2>
            <Hint s={s} on={showHints} />
            <FeedBox s={s} />
            <div className="p2-choices">
              {winterOptions(s).map((o) => (
                <button key={`${o.id}-${o.n}`} type="button" className="p2-choice" disabled={!o.ok} onClick={() => up((x) => winter(x, o.id, o.n))}>
                  <b>{o.title}</b>
                  <small>{o.text}</small>
                  {o.ok && (
                    <span>
                      → <b>{o.normal}</b>🐑 · жұт {o.zhut}
                      {o.silver ? ` · +${o.silver}🪙` : ''}
                    </span>
                  )}
                  {!o.ok && <small className="warn">{o.reason}</small>}
                </button>
              ))}
            </div>
          </>
        )}

        {s.phase === 'report' && (
          <>
            <h2>
              Год {s.year}: {s.log.includes('zhut') ? 'был жұт' : 'зима прошла'}
            </h2>
            <Hint s={s} on={showHints} />
            <Ledger s={s} />
            <section className="p2-box p2-neigh">
              {s.rivals.map((r) => (
                <p key={r.name}>
                  <b>{short(r.name)}</b>: {r.note || '—'}
                </p>
              ))}
            </section>
            <Standings s={s} />
            <button type="button" className="go" onClick={() => up(toFair)}>
              {s.ruined ? 'Скота не осталось →' : 'На ярмарку →'}
            </button>
          </>
        )}

        {s.phase === 'fair' && (
          <>
            <h2>Ярмарка</h2>
            <Hint s={s} on={showHints} />
            <div className="p2-choices">
              {fairOffers(s).map((u) => (
                <button key={u.id} type="button" className="p2-choice" disabled={s.silver < u.cost} onClick={() => up((x) => buyFair(x, u.id))}>
                  <b>{u.title}</b>
                  <small>{u.text}</small>
                  <span>{u.cost}🪙</span>
                </button>
              ))}
            </div>
            <section className="p2-box">
              <p>
                Той · 🤝 {s.bedel} / {BAI.bedel}
              </p>
              <div className="row">
                <button type="button" disabled={s.sheep < 20} onClick={() => up((x) => toi(x, 10))}>
                  −10🐑 → +{s.start === 'rod' ? 10 : 5}🤝
                </button>
                <button type="button" disabled={s.sheep < 50} onClick={() => up((x) => toi(x, 40))}>
                  −40🐑 → +{s.start === 'rod' ? 40 : 20}🤝
                </button>
              </div>
              {s.log
                .filter((t) => t.startsWith('Той'))
                .slice(-2)
                .map((t, i) => (
                  <p key={i} className="hint">
                    {t}
                  </p>
                ))}
            </section>
            <button type="button" className="go" onClick={() => up(nextYear)}>
              {s.year >= YEARS ? 'Курултай: подвести итог →' : 'Следующий год →'}
            </button>
          </>
        )}

        {s.phase === 'end' && (
          <>
            <h2>{finalTitle(s)}</h2>
            <p className="lead">
              Богатство {value(s)} · уважение {s.bedel}. Баем становятся при богатстве {BAI.wealth} и уважении {BAI.bedel}.
            </p>
            <Standings s={s} />
            <ul className="p2-ledger">
              {s.history.map((h) => (
                <li key={h.year}>
                  <span>Год {h.year}</span>
                  <b>
                    богатство {h.value} · уважение {h.bedel}
                  </b>
                </li>
              ))}
            </ul>
            <button type="button" className="go" onClick={() => setS(newGame())}>
              Ещё раз
            </button>
          </>
        )}

        {s.phase !== 'start' && s.year === 1 && (
          <label className="hint">
            <input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} /> подсказки
          </label>
        )}
      </main>
    </div>
  );
}
