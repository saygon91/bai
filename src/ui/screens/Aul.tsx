import { OMENS } from '../../content/omens';
import { SPECIES_KK, SPECIES_RU } from '../../content/labels';
import { workers } from '../../engine/actions';
import { FOOD_PER_PERSON } from '../../engine/balance';
import { herdCapacity, herdersAvailable, herdValue } from '../../engine/herd';
import { livingFamily } from '../../engine/people';
import { SPECIES, type GameState, type Species } from '../../engine/types';
import { hayNeeded } from '../../engine/weather';
import { YURT_LEVELS } from '../../engine/yurt';
import { SpeciesIcon, YurtIcon } from '../icons';
import { Term } from '../Term';

const SPECIES_TERM: Record<Species, string> = { sheep: 'qoi', horse: 'zhylqy', camel: 'tuie', cow: 'siyr' };
const QYSTAU = ['Голое место', 'Загон из камыша', 'Қора и землянка', 'Тёплое зимовье'];

function Gauge({ have, need }: { have: number; need: number }) {
  const pct = need === 0 ? 100 : Math.min(100, Math.round((have / need) * 100));
  return (
    <span className={pct >= 100 ? 'gauge ok' : pct >= 60 ? 'gauge mid' : 'gauge low'}>
      <span style={{ width: `${pct}%` }} />
    </span>
  );
}

export function Aul({ state }: { state: GameState }) {
  const omen = state.weather.omenId ? OMENS.find((o) => o.id === state.weather.omenId) : null;
  const value = herdValue(state.herd);
  const herders = herdersAvailable(state);
  const food = FOOD_PER_PERSON * livingFamily(state).length;
  const malai = state.phase === 'malai';

  return (
    <div className="screen">
      {omen && <p className="omen">{omen.text}</p>}

      <section className="block">
        <h2 className="block-title">
          <Term id="tort">Төрт түлік</Term>
        </h2>
        <ul className="herd">
          {SPECIES.map((s) => (
            <li key={s} className={state.herd[s] === 0 ? 'herd-item empty' : 'herd-item'}>
              <SpeciesIcon species={s} />
              <span className="herd-count">{state.herd[s].toLocaleString('ru')}</span>
              <span className="herd-name">
                <Term id={SPECIES_TERM[s]}>{SPECIES_KK[s]}</Term>
                <small>{SPECIES_RU[s]}</small>
              </span>
            </li>
          ))}
        </ul>
        {!malai && value > 0 && (
          <p className={herdCapacity(herders) >= value ? 'note' : 'note warn'}>
            Пастухов: {herders}, управятся примерно с {herdCapacity(herders)} овцами{herdCapacity(herders) < value ? ' — стадо больше, волки и разбредание заберут своё' : ''}.
          </p>
        )}
        {malai && <p className="note">Своё стадо пасётся вместе с байским. Зимой оно в байском қора.</p>}
      </section>

      <section className="block home">
        <YurtIcon level={state.yurt} size={72} />
        <div>
          <h2 className="block-title">{YURT_LEVELS[state.yurt].name}</h2>
          <p className="note">
            Места на {YURT_LEVELS[state.yurt].maxFamily} чел., гостей — до {YURT_LEVELS[state.yurt].guests}. Убранство: {state.decor} из {state.yurt + 1}.
          </p>
          {!malai && (
            <p className="note">
              <Term id="qystau">Қыстау</Term>: {QYSTAU[state.qystau].toLowerCase()}
            </p>
          )}
        </div>
      </section>

      {!malai && (
        <section className="block">
          <h2 className="block-title">Запасы на зиму</h2>
          <dl className="stock">
            <dt>Сено</dt>
            <dd>
              {state.stock.hay} из {hayNeeded(state.herd)} <Gauge have={state.stock.hay} need={hayNeeded(state.herd)} />
            </dd>
            <dt>
              Еда (<Term id="sogym">соғым</Term>)
            </dt>
            <dd>
              {state.stock.food} из {food} <Gauge have={state.stock.food} need={food} />
            </dd>
            <dt>Шерсть</dt>
            <dd>{state.stock.wool}</dd>
            <dt>Войлок</dt>
            <dd>{state.stock.felt}</dd>
            <dt>Рабочие руки</dt>
            <dd>{workers(state)}</dd>
          </dl>
        </section>
      )}

      <section className="block">
        <h2 className="block-title">Что было</h2>
        <ol className="log">
          {[...state.log].reverse().slice(0, 10).map((l, i) => (
            <li key={`${l.turn}-${i}`}>{l.text}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
