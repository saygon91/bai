import { useState } from 'react';
import {
  ANIMALS,
  bid,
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
  finalTitle,
  goBazaar,
  handsNeeded,
  HAY_PACK,
  HINTS,
  hire,
  HIRE_COST,
  horseCover,
  leave,
  LEAVE,
  newGame,
  nextYear,
  rivalMood,
  scout,
  SCOUTS,
  sell,
  sellPrice,
  STARTS,
  toFair,
  toi,
  value,
  winter,
  winterForecast,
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
      </div>
      <div className="p2-res">
        {ANIMAL_LIST.map((a) => (
          <span key={a} title={`${ANIMALS[a].name}: ${ANIMALS[a].role}`}>
            {ANIMALS[a].icon} {count[a]}
          </span>
        ))}
        <span title="Серебро">🪙 {s.silver}</span>
        <span className="p2-val">
          богатство {value(s)} / 500 · уважение {s.bedel} / 80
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

function Herd({ s }: { s: State }) {
  const count: Record<Animal, number> = { sheep: s.sheep, horse: s.horses, camel: s.camels };
  return (
    <section className="p2-herd">
      {ANIMAL_LIST.map((a) => (
        <div key={a}>
          <b>
            {ANIMALS[a].icon} {ANIMALS[a].name}: {count[a]}
          </b>
          <small>{ANIMALS[a].role}</small>
        </div>
      ))}
    </section>
  );
}

function LotCard({ s, l, i, up }: { s: State; l: Lot; i: number; up(f: (s: State) => State): void }) {
  const range = l.grassLo === l.grassHi ? `${l.grass}` : `${l.grassLo}–${l.grassHi}`;
  const reach = canReach(s, l);
  const leader = l.leader === 'me' ? 'ты' : l.leader === null ? 'никто' : s.rivals[l.leader].name;
  return (
    <article className={l.leader === 'me' ? 'p2-lot mine' : 'p2-lot'}>
      <h3>
        {l.name} {l.far && <small className="far">🐫 дальняя</small>}
      </h3>
      <ul>
        <li>
          Трава зимой: прокормит <b>{range}</b> овец
        </li>
        <li>Укрытие: {l.shelterKnown ? ['нет', 'есть', 'отличное'][l.shelter] : '?'}</li>
        <li>Волки: {l.wolvesKnown ? (l.wolves ? 'есть логово' : 'нет') : '?'}</li>
        <li>Риск жұта: {l.zhutKnown ? `${Math.round(l.zhut * 100)} %` : '?'}</li>
      </ul>
      <div className="p2-scouts">
        {SCOUTS.map((sc) => (
          <button key={sc.id} type="button" title={sc.text} disabled={l.scouted.includes(sc.id) || l.scouted.includes('guide')} onClick={() => up((x) => scout(x, i, sc.id))}>
            {sc.title} · {sc.cost} {sc.unit}
          </button>
        ))}
      </div>
      <div className="p2-bidbox">
        <p>
          Ставка: <b>{l.price} овец</b> · ведёт: <b>{leader}</b>
        </p>
        <p className="hint">По прикидке тебе выгодна до ~{worthToMe(s, l)} овец</p>
        <ul className="moods">
          {rivalMood(s, l).map((m) => (
            <li key={m.name}>
              {m.name}: <i>{m.mood}</i>
            </li>
          ))}
        </ul>
        {reach ? (
          <button type="button" className="go small" disabled={l.leader === 'me'} onClick={() => up((x) => bid(x, i))}>
            {l.leader === 'me' ? 'Ты ведёшь' : `Поставить ${l.price + BID_STEP} овец`}
          </button>
        ) : (
          <p className="warn">Нужен верблюд, чтобы туда откочевать</p>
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
            <p className="lead">Восемь кочевых лет. Каждый год — торг у бия за зимовку, лето на жайлау, осенний базар и зима. Стань баем: богатство 500 и уважение 80. Можно и разориться.</p>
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
              <b>Как идёт торг.</b> Бий выставил три зимовки. Ставишь овцами на любую — шаг {BID_STEP}. Сосед, которому зимовка нужнее, перебивает, пока ему по карману — видно, кто как хочет. Держать ставку можно только на одной зимовке. Когда скажешь «бий, решай», каждая зимовка уйдёт тому, кто ведёт; платишь свою ставку только за свою.
              {s.start === 'rod' && ' Тебе ставки обходятся на треть дешевле.'} Без зимовки зимуешь на чужих сопках: потери там втрое больше.
            </section>
            <div className="p2-lots">
              {s.lots.map((l, i) => (
                <LotCard key={l.id} s={s} l={l} i={i} up={up} />
              ))}
            </div>
            {s.auctionLog.length > 0 && (
              <ul className="p2-log">
                {s.auctionLog.slice(-4).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            <button type="button" className="go" onClick={() => up(closeAuction)}>
              Бий, решай → {mine ? `(зимовка «${mine.name}» — твоя)` : '(без зимовки)'}
            </button>
          </>
        )}

        {s.phase === 'summer' && (
          <>
            <h2>Лето на жайлау</h2>
            <Hint s={s} on={showHints} />
            <p className="lead">{s.qystau ? `Зимовка «${s.qystau.name}» — твоя на этот год.` : 'Своей зимовки нет — зимовать придётся на чужих сопках.'}</p>
            <section className="p2-box">
              <p>
                Нужно пастухов: <b>{handsNeeded(s)}</b> · свои руки: {s.hands} · наёмные: {s.hired}
              </p>
              {handsNeeded(s) > s.hands + s.hired ? (
                <p className="warn">
                  Не хватает {handsNeeded(s) - s.hands - s.hired} — потеряешь около {Math.min(s.sheep, (handsNeeded(s) - s.hands - s.hired) * 25)} овец и нагул
                </p>
              ) : (
                <p className="ok">Рук хватает — скот нагуляет жир</p>
              )}
              <div className="row">
                <button type="button" onClick={() => up((x) => hire(x, 1))}>
                  Нанять пастуха · {HIRE_COST} 🪙
                </button>
                <button type="button" onClick={() => up((x) => hire(x, -1))} disabled={!s.hired}>
                  Отпустить
                </button>
              </div>
            </section>
            <button type="button" className="go" onClick={() => up(endSummer)}>
              Прожить лето →
            </button>
          </>
        )}

        {s.phase === 'autumn' && (
          <>
            <h2>Когда сниматься с жайлау?</h2>
            <Hint s={s} on={showHints} />
            <div className="p2-choices">
              {LEAVE.map((o, i) => (
                <button key={o.weeks} type="button" className="p2-choice" onClick={() => up((x) => leave(x, i))}>
                  <b>{o.title}</b>
                  <span>
                    цена овец +{Math.round(o.fat * 100)} % · риск снега {Math.round(o.risk * 100)} %
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {s.phase === 'bazaar' && !s.bazaar && (
          <>
            <h2>На какой базар гнать скот?</h2>
            <Hint s={s} on={showHints} />
            <p className="lead">{canSeePrices(s) ? 'Ты знаешь цены заранее.' : 'Цены узнаешь, когда пригонишь скот.'} В Ташкент — дороже, но нужен верблюд, и часть скота пропадёт в пути.</p>
            <div className="p2-choices">
              {s.bazaars.map((b) => {
                const blocked = b.far && s.camels < 1;
                return (
                  <button key={b.id} type="button" className="p2-choice" disabled={blocked} onClick={() => up((x) => goBazaar(x, b.id))}>
                    <b>{b.name}</b>
                    <span>{canSeePrices(s) ? `овца ${sellPrice(s, b, 'sheep')} · конь ${sellPrice(s, b, 'horse')} · верблюд ${sellPrice(s, b, 'camel')} 🪙` : 'цены неизвестны'}</span>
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
            const f = winterForecast(s);
            return (
              <>
                <h2>Базар: {b.name}</h2>
                <Hint s={s} on={showHints} />
                <section className="p2-trade">
                  {ANIMAL_LIST.map((a) => (
                    <div key={a} className="p2-tradecard">
                      <b>
                        {ANIMALS[a].icon} {ANIMALS[a].name}
                      </b>
                      <small>{ANIMALS[a].role}</small>
                      <p>
                        Продать по {sellPrice(s, b, a)} 🪙 · купить по {buyPrice(s, b, a)} 🪙
                      </p>
                      <div className="row">
                        <button type="button" onClick={() => up((x) => sell(x, a, a === 'sheep' ? 10 : 1))}>
                          Продать {a === 'sheep' ? 10 : 1}
                        </button>
                        <button type="button" onClick={() => up((x) => buy(x, a, a === 'sheep' ? 5 : 1))}>
                          Купить {a === 'sheep' ? 5 : 1}
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
                <section className="p2-box">
                  <p>
                    Зима на {s.qystau ? `«${s.qystau.name}»` : 'чужих сопках'}: в обычную зиму погибнет ~<b>{f.normal}</b> овец, в жұт ~<b>{f.zhut}</b>. Кони прикрывают {Math.min(s.sheep, horseCover(s))} из {s.sheep} овец. Сено: {s.hay}.
                  </p>
                  <div className="row">
                    <button type="button" onClick={() => up((x) => buyHay(x, 1))}>
                      Сено +{HAY_PACK.hay} · {HAY_PACK.cost} 🪙
                    </button>
                    <button type="button" onClick={() => up((x) => buyHay(x, 4))}>
                      Сено +{HAY_PACK.hay * 4} · {HAY_PACK.cost * 4} 🪙
                    </button>
                  </div>
                </section>
                <button type="button" className="go" onClick={() => up(endBazaar)}>
                  На зимовку →
                </button>
              </>
            );
          })()}

        {s.phase === 'winter' &&
          (() => {
            const f = winterForecast(s);
            return (
              <>
                <h2>Зима</h2>
                <Hint s={s} on={showHints} />
                <p className="lead">
                  Старики говорят: <b>жұт этой зимой — {Math.round(s.winterOmen * 100)} %</b>
                  {s.qystau ? ` на «${s.qystau.name}»` : ' на чужих сопках'}. Обычная зима унесёт ~{f.normal} овец, жұт — ~{f.zhut}.
                </p>
                <div className="p2-choices">
                  <button type="button" className="p2-choice" onClick={() => up((x) => winter(x, false))}>
                    <b>Зимовать всем аулом</b>
                  </button>
                  {s.start === 'kedei' && (
                    <button type="button" className="p2-choice" onClick={() => up((x) => winter(x, true))}>
                      <b>Уйти на заработки в город</b>
                      <span>+{12 + s.year * 2} 🪙, скот зимует без тебя</span>
                    </button>
                  )}
                </div>
              </>
            );
          })()}

        {s.phase === 'report' && (
          <>
            <h2>Итог {s.year}-го года: откуда прибыль</h2>
            <Hint s={s} on={showHints} />
            <Ledger s={s} />
            <Herd s={s} />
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
                Той для соседей: каждые 2 овцы — 1 уважение{s.start === 'rod' ? ' (тебе вдвое больше)' : ''}. Уважение {s.bedel} / 80.
              </p>
              <div className="row">
                <button type="button" onClick={() => up((x) => toi(x, 10))}>
                  Малый той · 10 овец
                </button>
                <button type="button" onClick={() => up((x) => toi(x, 40))}>
                  Большой той · 40 овец
                </button>
              </div>
              {s.log.slice(-2).map((t, i) => (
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
              Богатство {value(s)} · уважение {s.bedel}. Баем становятся при богатстве 500 и уважении 80.
            </p>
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
