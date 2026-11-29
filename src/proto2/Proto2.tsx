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
  HIRE_COST,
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
        {s.qystau && <span className="p2-q"> · зимовка «{s.qystau.name}»</span>}
        {s.pledge > 0 && <span className="p2-q"> · бию весной {s.pledge} ягнят</span>}
      </div>
      <div className="p2-res">
        {ANIMAL_LIST.map((a) => (
          <span key={a} title={`${ANIMALS[a].name}: ${ANIMALS[a].role}`}>
            {ANIMALS[a].icon} {count[a]}
          </span>
        ))}
        <span title="Серебро">🪙 {s.silver}</span>
        <span className="p2-val">
          богатство {value(s)} / {BAI.wealth} · уважение {s.bedel} / {BAI.bedel}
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

function Standings({ s, budgets }: { s: State; budgets?: boolean }) {
  return (
    <section className="p2-stand">
      <b>Округа: кто ближе к баям</b>
      <ol>
        {standings(s).map((x) => {
          const r = s.rivals.find((y) => y.name === x.name);
          return (
            <li key={x.name} className={x.me ? 'me' : ''}>
              <span>
                {x.name}
                <small>
                  {' '}
                  🐑 {x.sheep} · 🐎 {x.horses}
                  {budgets && r ? ` · на торг до ${rivalBudget(r)} ягнят` : ''}
                  {budgets && x.me ? ` · на торг до ${myBudget(s)} ягнят` : ''}
                  {!budgets && x.qystau ? ` · зимовка «${x.qystau}»` : ''}
                </small>
              </span>
              <span>
                богатство {x.wealth} · уважение {x.bedel}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Herd({ s }: { s: State }) {
  const count: Record<Animal, number> = { sheep: s.sheep, horse: s.horses, camel: s.camels };
  return (
    <section className="p2-herd">
      {ANIMAL_LIST.map((a) => (
        <div key={a}>
          <b>
            {ANIMALS[a].icon} {ANIMALS[a].name}
            {count[a] ? `: ${count[a]}` : ''}
          </b>
          <small>{ANIMALS[a].role}</small>
        </div>
      ))}
    </section>
  );
}

function LotCard({ s, l, i, up }: { s: State; l: Lot; i: number; up(f: (s: State) => State): void }) {
  const range = l.capLo === l.capHi ? `${l.cap}` : `${l.capLo}–${l.capHi}`;
  const reach = canReach(s, l);
  const leader = l.leader === 'me' ? 'ты' : l.leader === null ? 'никто' : s.rivals[l.leader].name;
  const g = gainFrom(s, l);
  const worth = worthToMe(s, l);
  const next = l.leader === null ? Math.max(BID_STEP, l.price) : l.price + BID_STEP;
  // торговаться так, чтобы осталась хотя бы половина выгоды
  const limit = Math.min(next + Math.floor((worth - next) / 2 / BID_STEP) * BID_STEP, myBudget(s));
  return (
    <article className={l.leader === 'me' ? 'p2-lot mine' : 'p2-lot'}>
      <h3>
        {l.name} {l.far && <small className="far">🐫 дальняя</small>}
      </h3>
      <ul>
        <li>
          Трава прокормит <b>{range}</b> овец
        </li>
        <li>Укрытие от бурана: {l.shelterKnown ? ['нет', 'есть', 'отличное'][l.shelter] : '?'}</li>
        <li>Волки: {l.wolvesKnown ? (l.wolves ? 'есть логово' : 'нет') : '?'}</li>
      </ul>
      <div className="p2-scouts">
        {SCOUTS.map((sc) => {
          const done = l.scouted.includes(sc.id) || l.scouted.includes('guide');
          return (
            <button key={sc.id} type="button" className={done ? 'done' : ''} disabled={done} onClick={() => up((x) => scout(x, i, sc.id))}>
              {done ? `✓ ${sc.title}: узнали` : `Послать: ${sc.title.toLowerCase()} (${sc.cost} ${sc.unit}) — ${sc.short}`}
            </button>
          );
        })}
      </div>
      <div className="p2-bidbox">
        <p>
          Ставка: <b>{l.price} ягнят</b> · ведёт: <b>{leader}</b>
        </p>
        <p className="hint">
          {l.leader === 'me' ? (
            <>
              К весне у тебя будет ~<b>{g.with - pledgeCost(s, l.price)}</b> овец (после платы бию), без зимовки было бы ~{g.without}.
            </>
          ) : (
            <>
              Если возьмёшь за {next}: к весне ~<b>{g.with - pledgeCost(s, next)}</b> овец после платы бию, без зимовки ~{g.without}.{' '}
              {worth > next ? `Выгодно, пока ставка ниже ${worth}.` : 'Уже не выгодно.'}
            </>
          )}
          {s.start === 'rod' ? ' Тебе ставка на треть дешевле.' : ''}
        </p>
        <ul className="moods">
          {rivalMood(s, l).map((m) => (
            <li key={m.name}>
              {m.name}: <i>{m.mood}</i>
            </li>
          ))}
        </ul>
        {!reach ? (
          <p className="warn">Нужен верблюд, чтобы туда откочевать</p>
        ) : l.leader === 'me' ? (
          <p className="ok">
            Ты ведёшь: отдашь бию {pledgeCost(s, l.price)} ягнят весной
          </p>
        ) : (
          <div className="row">
            <button type="button" className="go small" disabled={next > myBudget(s)} onClick={() => up((x) => bid(x, i))}>
              Поставить {next}
            </button>
            {limit > next && (
              <button type="button" className="ghost small" onClick={() => up((x) => bidUpTo(x, i, limit))}>
                Торговаться до {limit}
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
        <span>Итого за год (в пересчёте на овец)</span>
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
      <p>
        Старики говорят: <b>жұт этой зимой — {Math.round(s.zhutOmen * 100)} %</b>. В жұт трава под ледяной коркой, кони пробивают её копытами.
      </p>
      <p>
        <b>Корм на зиму:</b> трава {f.grass} + сено {f.hay} + кони на тебеневке {f.lead} = <b>{f.total}</b> на {s.sheep} овец
      </p>
      {f.hungry > 0 ? (
        <p className="warn">
          Голодных будет {f.hungry}, в жұт — {f.zhutHungry}
        </p>
      ) : f.zhutHungry > 0 ? (
        <p>
          Всех прокормишь. В жұт трава под льдом — голодных {f.zhutHungry}
        </p>
      ) : (
        <p className="ok">Всех прокормишь даже в жұт</p>
      )}
      <p>
        К весне с ягнятами: ~<b>{sp.normal}</b> овец в обычную зиму, ~<b>{sp.zhut}</b> в жұт
        {s.pledge ? ` (минус ${s.pledge} бию)` : ''}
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
              Восемь кочевых лет. Каждый год — торг у бия за зимовку, лето на жайлау, осенний базар и зима. Стань баем: богатство {BAI.wealth} и уважение {BAI.bedel}. Три соседних аула идут к тому же.
            </p>
            <div className="p2-starts">
              {STARTS.map((st) => (
                <button key={st.id} type="button" className="p2-start" onClick={() => up((x) => chooseStart(x, st.id))}>
                  <h3>{st.title}</h3>
                  <p className="rule">{st.rule}</p>
                  <p className="weak">Слабость: {st.weak}</p>
                  <small>
                    🐑 {st.sheep} · 🐎 {st.horses} · 🐫 {st.camels} · 🪙 {st.silver} · 🤝 {st.bedel}
                  </small>
                </button>
              ))}
            </div>
            <Herd s={{ ...s, sheep: 0, horses: 0, camels: 0 }} />
          </>
        )}

        {s.phase === 'auction' && (
          <>
            <h2>Сход у бия: право на зимовку</h2>
            <Hint s={s} on={showHints} />
            <section className="p2-rules">
              <b>Как идёт торг.</b> Бий выставил три зимовки, а аулов четыре — кто-то останется без. Ставка — ягнята, которые отдашь бию весной, шаг {BID_STEP}. Соседи перебивают, пока им выгодно; кого выбили, идёт на другую зимовку и выбивает слабого. Держать ставку можно только на одной. «Бий, решай» — и
              зимовки уходят тем, кто ведёт.
              {s.start === 'rod' && ' Тебе ставки обходятся на треть дешевле.'}
              {s.start === 'kedei' && ' Соседи тебя жалеют и уступают раньше.'}
            </section>
            <Standings s={s} budgets />
            <div className="p2-lots">
              {s.lots.map((l, i) => (
                <LotCard key={l.id} s={s} l={l} i={i} up={up} />
              ))}
            </div>
            {s.auctionLog.length > 0 && (
              <ul className="p2-log">
                {s.auctionLog.slice(-5).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            <button type="button" className="go" onClick={() => up(closeAuction)}>
              Бий, решай → {mine ? `(зимовка «${mine.name}» — твоя за ${pledgeCost(s, mine.price)} ягнят)` : '(без зимовки)'}
            </button>
          </>
        )}

        {s.phase === 'summer' &&
          (() => {
            const p = summerPlan(s);
            return (
              <>
                <h2>Лето на жайлау: кто пасёт, кто на промысле</h2>
                <Hint s={s} on={showHints} />
                <section className="p2-box">
                  <p>
                    Отара {s.sheep} 🐑, кони {s.horses}, верблюды {s.camels}: нужно пастухов <b>{p.need}</b>. Своих рук в ауле: {s.family}.
                  </p>
                  <div className="row p2-stepper">
                    <button type="button" onClick={() => up((x) => setHerders(x, x.herders - 1))} disabled={s.herders <= 0}>
                      −
                    </button>
                    <b>Пасут: {s.herders}</b>
                    <button type="button" onClick={() => up((x) => setHerders(x, x.herders + 1))}>
                      +
                    </button>
                  </div>
                  <p>
                    К весне при таком нагуле: ~<b>{springNow(s, p.fat).normal}</b> овец (обычная зима)
                  </p>
                  <ul className="p2-plan">
                    {p.stray > 0 ? (
                      <li className="warn">Пастухов не хватает: разбредутся ~{p.stray} овец, скот отощает — весной ягнят на четверть меньше</li>
                    ) : p.fat > 1 ? (
                      <li className="ok">Пастухов с запасом: скот нагуляет жир — весной ягнят больше на {Math.round((p.fat - 1) * 100)} %</li>
                    ) : (
                      <li>Пастухов ровно сколько нужно</li>
                    )}
                    {p.hired > 0 && <li>Наёмных: {p.hired} — заплатишь {p.hireCost} 🪙 ({HIRE_COST} каждому)</li>}
                    <li>
                      На промысле: {p.crafters} чел. — +{p.craft} 🪙
                    </li>
                    <li>Шерсть и курт: +{p.wool} 🪙</li>
                  </ul>
                </section>
                <button type="button" className="go" onClick={() => up(endSummer)} disabled={s.silver + p.wool + p.craft < p.hireCost}>
                  Прожить лето →
                </button>
              </>
            );
          })()}

        {s.phase === 'autumn' && (
          <>
            <h2>Когда сниматься с жайлау?</h2>
            <Hint s={s} on={showHints} />
            <p className="lead">
              Примета: <b>{OMEN_TEXT[s.autumnOmen]}</b>.
            </p>
            <div className="p2-choices">
              {LEAVE.map((o, i) => {
                const out = leaveOutlook(s, i);
                return (
                  <button key={o.weeks} type="button" className="p2-choice" onClick={() => up((x) => leave(x, i))}>
                    <b>{o.title}</b>
                    <span>
                      К весне ~<b>{out.calm}</b> овец{o.fat > 0 ? `, на базаре дороже на ${Math.round(o.fat * 100)} %` : ''}
                    </span>
                    {out.risk > 0 ? (
                      <span className="warn">
                        {Math.round(out.risk * 100)} % — ранний снег: к весне ~{out.snow}
                      </span>
                    ) : (
                      <span>без риска</span>
                    )}
                    <small>в среднем ~{out.expected}</small>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {s.phase === 'bazaar' && !s.bazaar && (
          <>
            <h2>На какой базар гнать скот?</h2>
            <Hint s={s} on={showHints} />
            <p className="lead">{canSeePrices(s) ? 'Ты знаешь цены заранее.' : 'Цены узнаешь, когда пригонишь скот.'} В Ташкент — дороже, но нужен верблюд, и часть скота пропадёт в пути.</p>
            <FeedBox s={s} />
            <div className="p2-choices">
              {s.bazaars.map((b) => {
                const blocked = b.far && s.camels < 1;
                return (
                  <button key={b.id} type="button" className="p2-choice" disabled={blocked} onClick={() => up((x) => goBazaar(x, b.id))}>
                    <b>{b.name}</b>
                    <span>{canSeePrices(s) ? `овца ${sellPrice(s, b, 'sheep')} · конь ${sellPrice(s, b, 'horse')} · верблюд ${sellPrice(s, b, 'camel')} 🪙` : bazaarRumors(s)[b.id]}</span>
                    {blocked && <small>нужен верблюд</small>}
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
                    <div key={a} className="p2-tradecard">
                      <b>
                        {ANIMALS[a].icon} {ANIMALS[a].name}
                      </b>
                      <small>{a === 'horse' ? `Каждый конь ведёт на тебеневку ${horseLead(1, s.start)} овец.` : ANIMALS[a].role}</small>
                      <p>
                        Продать по {sellPrice(s, b, a)} 🪙 · купить по {buyPrice(s, b, a)} 🪙
                      </p>
                      <div className="row">
                        {a === 'sheep' && (
                          <button type="button" onClick={() => up((x) => sell(x, a, 1))}>
                            Продать 1
                          </button>
                        )}
                        <button type="button" onClick={() => up((x) => sell(x, a, a === 'sheep' ? 5 : 1))}>
                          Продать {a === 'sheep' ? 5 : 1}
                        </button>
                        <button type="button" disabled={s.silver < buyPrice(s, b, a)} onClick={() => up((x) => buy(x, a, 1))}>
                          Купить 1
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="p2-tradecard">
                    <b>🌾 Сено</b>
                    <small>Вязанка кормит {HAY_PACK} овец всю зиму — и в жұт. Каждая следующая дороже.</small>
                    <p>Запасено: {s.hay}</p>
                    <div className="row">
                      <button type="button" disabled={s.silver < hayPrice(s)} onClick={() => up(buyHay)}>
                        Вязанка · {hayPrice(s)} 🪙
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
                  <span>{o.text}</span>
                  {o.ok && (
                    <span>
                      к весне ~<b>{o.normal}</b> овец, в жұт ~<b>{o.zhut}</b>
                      {o.silver ? ` · +${o.silver} 🪙` : ''}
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
              Итог {s.year}-го года: {s.log.includes('zhut') ? 'был жұт' : 'зима прошла'}
            </h2>
            <Hint s={s} on={showHints} />
            <Ledger s={s} />
            <section className="p2-box">
              <b>Соседи за год</b>
              {s.rivals.map((r) => (
                <p key={r.name}>
                  {r.name}: {r.note || '—'}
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
            <h2>Ярмарка и той</h2>
            <Hint s={s} on={showHints} />
            <div className="p2-choices">
              {fairOffers(s).map((u) => (
                <button key={u.id} type="button" className="p2-choice" disabled={s.silver < u.cost} onClick={() => up((x) => buyFair(x, u.id))}>
                  <b>{u.title}</b>
                  <span>{u.text}</span>
                  <small>{u.cost} 🪙</small>
                </button>
              ))}
            </div>
            <section className="p2-box">
              <p>
                Той для соседей: каждые 2 овцы — 1 уважение{s.start === 'rod' ? ' (тебе вдвое больше)' : ''}. Уважение {s.bedel} / {BAI.bedel}.
              </p>
              <div className="row">
                <button type="button" disabled={s.sheep < 20} onClick={() => up((x) => toi(x, 10))}>
                  Малый той · 10 овец
                </button>
                <button type="button" disabled={s.sheep < 50} onClick={() => up((x) => toi(x, 40))}>
                  Большой той · 40 овец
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
            <input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} /> подсказки первого года
          </label>
        )}
      </main>
    </div>
  );
}
