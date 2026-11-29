import { useState } from 'react';
import {
  bid,
  buyFair,
  buyHay,
  canSeePrices,
  chooseStart,
  closeLot,
  endBazaar,
  endSummer,
  FAIR,
  finalTitle,
  goBazaar,
  handsNeeded,
  hire,
  HIRE_COST,
  leave,
  LEAVE,
  newGame,
  nextYear,
  pass,
  priceOf,
  scout,
  SCOUTS,
  sell,
  STARTS,
  toFair,
  toi,
  value,
  winter,
  YEARS,
  type Lot,
  type State,
} from './sim';

const SEASON = { start: 'Начало', auction: 'Көктем · сход у бия', summer: 'Жаз · жайлау', autumn: 'Күз · откочёвка', bazaar: 'Күз · базар', winter: 'Қыс · зимовка', report: 'Итог года', fair: 'Ярмарка', end: 'Конец пути' } as const;

function Top({ s }: { s: State }) {
  return (
    <header className="p2-top">
      <div>
        <b>{SEASON[s.phase]}</b> · год {s.year} из {YEARS}
      </div>
      <div className="p2-res">
        <span>🐑 {s.sheep}</span>
        <span>🐎 {s.horses}</span>
        {s.camels > 0 && <span>🐫 {s.camels}</span>}
        <span>🪙 {s.silver}</span>
        <span>🤝 уважение {s.bedel}</span>
        <span className="p2-val">богатство {value(s)}</span>
      </div>
    </header>
  );
}

function LotCard({ l, i, active, setS }: { l: Lot; i: number; active: boolean; setS(f: (s: State) => State): void }) {
  const range = l.grassLo === l.grassHi ? `${l.grass}` : `${l.grassLo}–${l.grassHi}`;
  return (
    <article className={active ? 'p2-lot active' : 'p2-lot'}>
      <h3>{l.name}</h3>
      <ul>
        <li>Трава зимой: прокормит <b>{range}</b> овец</li>
        <li>Укрытие: {l.shelterKnown ? ['нет', 'есть', 'отличное'][l.shelter] : '?'}</li>
        <li>Волки: {l.wolvesKnown ? (l.wolves ? 'есть логово' : 'нет') : '?'}</li>
        <li>Жұт здесь: {l.grassLo === l.grassHi ? `${Math.round(l.zhut * 100)} %` : '?'}</li>
      </ul>
      <div className="p2-scouts">
        {SCOUTS.map((sc) => (
          <button key={sc.id} type="button" title={sc.text} disabled={l.scouted.includes(sc.id) || l.scouted.includes('guide')} onClick={() => setS((st) => scout(st, i, sc.id))}>
            {sc.title} · {sc.cost} {sc.unit}
          </button>
        ))}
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
        <span>Итого за год (в овцах)</span>
        <b>{total > 0 ? `+${total}` : total}</b>
      </li>
    </ul>
  );
}

export function Proto2() {
  const [s, setS] = useState<State>(newGame);
  const up = (f: (st: State) => State) => setS(f);

  return (
    <div className="p2">
      {s.phase !== 'start' && <Top s={s} />}
      <main className="p2-main">
        {s.phase === 'start' && (
          <>
            <h1>Бай</h1>
            <p className="lead">Восемь кочевых лет. Каждый год — торг у бия за зимовку, лето на жайлау, осенний базар и зима. Стань баем: богатство и уважение.</p>
            <div className="p2-starts">
              {STARTS.map((st) => (
                <button key={st.id} type="button" className="p2-start" onClick={() => up((x) => chooseStart(x, st.id))}>
                  <h3>{st.title}</h3>
                  <p className="rule">{st.rule}</p>
                  <p className="weak">Слабость: {st.weak}</p>
                  <small>
                    🐑 {st.sheep} · 🐎 {st.horses} {st.camels ? `· 🐫 ${st.camels}` : ''} · 🪙 {st.silver} · уважение {st.bedel}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}

        {s.phase === 'auction' && s.auction && (
          <>
            <h2>Сход у бия: право на зимовку</h2>
            <p className="lead">
              Бий разыгрывает три зимовки. Ставят скотом. Можно сначала разведать — вилки сузятся. Без своей зимовки зимуешь на чужих сопках: травы мало, жұт страшнее.
              {s.start === 'rod' && ' Тебе ставки обходятся на треть дешевле.'}
            </p>
            <div className="p2-lots">
              {s.lots.map((l, i) => (
                <LotCard key={l.id} l={l} i={i} active={i === s.auction!.lot} setS={up} />
              ))}
            </div>
            <section className="p2-bid">
              <h3>Сейчас торгуются за «{s.lots[s.auction.lot].name}»</h3>
              <p>
                Ставка: <b>{s.auction.price} овец</b> ·{' '}
                {s.auction.leader === 'me' ? 'ведёшь ты' : s.auction.leader === null ? 'никто не ставил' : `ведёт ${s.rivals[s.auction.leader].name}`}
              </p>
              <ul className="p2-log">{s.auction.log.slice(-4).map((t, i) => <li key={i}>{t}</li>)}</ul>
              <div className="row">
                <button type="button" className="go" onClick={() => up(bid)}>
                  Поднять до {s.auction.price + 2}
                </button>
                <button type="button" className="ghost" onClick={() => up(s.auction!.leader === 'me' ? closeLot : pass)}>
                  {s.auction.leader === 'me' ? 'Бий, стучи посохом — беру' : 'Пас, следующий участок'}
                </button>
              </div>
            </section>
          </>
        )}

        {s.phase === 'summer' && (
          <>
            <h2>Лето на жайлау</h2>
            <p className="lead">
              {s.qystau ? `Зимовка «${s.qystau.name}» — твоя на этот год.` : 'Своей зимовки нет — зимовать придётся на чужих сопках.'} Сейчас главное — руки. Один пастух управляется с {50} овцами (конь — как 3 овцы). Не хватит — скот разбредётся.
            </p>
            <section className="p2-box">
              <p>
                Нужно пастухов: <b>{handsNeeded(s)}</b> · свои руки: {s.hands} · наёмные: {s.hired}
              </p>
              {handsNeeded(s) > s.hands + s.hired ? (
                <p className="warn">Не хватает {handsNeeded(s) - s.hands - s.hired} — потеряешь примерно {(handsNeeded(s) - s.hands - s.hired) * 12} голов и нагул</p>
              ) : (
                <p className="ok">Рук хватает — скот нагуляет жир</p>
              )}
              <div className="row">
                <button type="button" onClick={() => up((x) => hire(x, 1))}>Нанять пастуха · {HIRE_COST} 🪙</button>
                <button type="button" onClick={() => up((x) => hire(x, -1))} disabled={!s.hired}>Отпустить</button>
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
            <p className="lead">Дольше стоишь — жирнее скот и дороже на базаре. Но чем позже, тем вероятнее ранний снег на перегоне.</p>
            <div className="p2-choices">
              {LEAVE.map((o, i) => (
                <button key={o.weeks} type="button" className="p2-choice" onClick={() => up((x) => leave(x, i))}>
                  <b>{o.title}</b>
                  <span>
                    цена +{Math.round(o.fat * 100)} % · риск снега {Math.round(o.risk * 100)} %
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {s.phase === 'bazaar' && !s.bazaar && (
          <>
            <h2>На какой базар гнать скот?</h2>
            <p className="lead">{canSeePrices(s) ? 'Ты знаешь цены заранее.' : 'Цены узнаешь, только когда пригонишь скот.'} В Ташкент — дороже, но нужен верблюд или караван и часть скота пропадёт в пути.</p>
            <div className="p2-choices">
              {s.bazaars.map((b) => {
                const blocked = b.far && !(s.camels > 0 || s.upgrades.includes('caravan'));
                return (
                  <button key={b.id} type="button" className="p2-choice" disabled={blocked} onClick={() => up((x) => goBazaar(x, b.id))}>
                    <b>{b.name}</b>
                    <span>{canSeePrices(s) ? `овца ${priceOf(s, b, 'sheep')} · конь ${priceOf(s, b, 'horse')} 🪙` : 'цены неизвестны'}</span>
                    {blocked && <small>нужен верблюд или караван</small>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {s.phase === 'bazaar' && s.bazaar && (() => {
          const b = s.bazaars.find((x) => x.id === s.bazaar)!;
          return (
            <>
              <h2>Базар: {b.name}</h2>
              <p className="lead">Каждая проданная партия сбивает цену. Серебро не умирает зимой — на него купишь сено, наймёшь пастухов, сделаешь улучшения. Скот, который оставишь, весной даст приплод.</p>
              <section className="p2-box">
                <p>
                  Овца сейчас: <b>{priceOf(s, b, 'sheep')} 🪙</b> · конь: <b>{priceOf(s, b, 'horse')} 🪙</b>
                </p>
                <div className="row">
                  <button type="button" onClick={() => up((x) => sell(x, 'sheep', 5))}>Продать 5 овец</button>
                  <button type="button" onClick={() => up((x) => sell(x, 'sheep', 20))}>Продать 20 овец</button>
                  <button type="button" onClick={() => up((x) => sell(x, 'horse', 1))} disabled={!s.horses}>Продать коня</button>
                </div>
                <p>
                  Сено на зиму: {s.hay} · нужно примерно {Math.max(0, Math.ceil(s.sheep * 1) - (s.qystau?.grass ?? 30))} сверх травы зимовки
                </p>
                <div className="row">
                  <button type="button" onClick={() => up((x) => buyHay(x, 5))}>Купить сена +25 · 5 🪙</button>
                  <button type="button" onClick={() => up((x) => buyHay(x, 20))}>Купить сена +100 · 20 🪙</button>
                </div>
                <p className="hint">Продано: {s.soldSheep} овец, {s.soldHorses} коней за {s.soldSilver} 🪙</p>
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
            <p className="lead">
              Старики говорят: <b>жұт этой зимой — {Math.round(s.winterOmen * 100)} %</b>
              {s.qystau ? ` на «${s.qystau.name}»` : ' на чужих сопках'}. Корм: трава зимовки {s.qystau?.grass ?? 30} + сено {s.hay} на {s.sheep} овец.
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
        )}

        {s.phase === 'report' && (
          <>
            <h2>Итог {s.year}-го года: откуда прибыль</h2>
            <Ledger s={s} />
            <button type="button" className="go" onClick={() => up(toFair)}>
              На ярмарку →
            </button>
          </>
        )}

        {s.phase === 'fair' && (
          <>
            <h2>Ярмарка и той</h2>
            <p className="lead">Куда вложить серебро? И сколько скота отдать на той — ради уважения, без которого баем не станешь.</p>
            <div className="p2-choices">
              {FAIR.filter((u) => u.id === 'hands' || !s.upgrades.includes(u.id)).map((u) => (
                <button key={u.id} type="button" className="p2-choice" disabled={s.silver < u.cost} onClick={() => up((x) => buyFair(x, u.id))}>
                  <b>{u.title}</b>
                  <span>{u.text}</span>
                  <small>{u.cost} 🪙</small>
                </button>
              ))}
            </div>
            <section className="p2-box">
              <p>Той для соседей: каждые 2 овцы — 1 уважение{s.start === 'rod' ? ' (тебе вдвое больше)' : ''}.</p>
              <div className="row">
                <button type="button" onClick={() => up((x) => toi(x, 10))}>Малый той · 10 овец</button>
                <button type="button" onClick={() => up((x) => toi(x, 40))}>Большой той · 40 овец</button>
              </div>
              {s.log.slice(-2).map((t, i) => <p key={i} className="hint">{t}</p>)}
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
              Богатство {value(s)} · уважение {s.bedel}. Чтобы стать баем: богатство 600 и уважение 100.
            </p>
            <ul className="p2-ledger">
              {s.history.map((h) => (
                <li key={h.year}>
                  <span>Год {h.year}</span>
                  <b>
                    {h.value} · {h.bedel}
                  </b>
                </li>
              ))}
            </ul>
            <button type="button" className="go" onClick={() => setS(newGame())}>
              Ещё раз
            </button>
          </>
        )}
      </main>
    </div>
  );
}
