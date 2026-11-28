import { TRAIT_RU } from '../../content/labels';
import { ruName } from '../../content/rus';
import { canStartCourtship } from '../../engine/courtship';
import { herdValue } from '../../engine/herd';
import { age, children, hero, mother, wife } from '../../engine/people';
import type { Command, GameState, Person } from '../../engine/types';
import { Term } from '../Term';

function PersonRow({ state, p, role }: { state: GameState; p: Person; role: string }) {
  return (
    <li className={p.alive ? 'person' : 'person gone'}>
      <span className="person-name">{p.name}</span>
      <span className="person-meta">
        {role}
        {p.alive ? `, ${age(state, p)} лет` : ', умерла'} · род {ruName(p.ru)}
        {p.traits.length > 0 && ` · ${p.traits.map((t) => TRAIT_RU[t]).join(', ')}`}
      </span>
    </li>
  );
}

export function Family({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const w = wife(state);
  const kids = children(state);
  const c = canStartCourtship(state);
  const value = herdValue(state.herd);

  return (
    <div className="screen">
      <section className="block">
        <h2 className="block-title">Семья</h2>
        <ul className="people">
          <PersonRow state={state} p={hero(state)} role="вы" />
          <PersonRow state={state} p={mother(state)} role="мать" />
          {w && <PersonRow state={state} p={w} role="жена" />}
          {kids.map((k) => (
            <PersonRow key={k.id} state={state} p={k} role={k.sex === 'm' ? 'сын' : 'дочь'} />
          ))}
        </ul>
      </section>

      {state.courtship ? (
        <section className="block">
          <h2 className="block-title">
            Сваты вернулись — <Term id="qalyng">қалың мал</Term>
          </h2>
          <p className="note">Выберите до конца сезона — потом сваты разъедутся.</p>
          <div className="brides">
            {state.courtship.map((b) => {
              const short = value < b.price;
              return (
                <article key={b.id} className={b.allowed ? 'bride' : 'bride forbidden'}>
                  <h3 className="display">{b.name}</h3>
                  <p className="note">
                    Род {ruName(b.ru)} · {b.traits.map((t) => TRAIT_RU[t]).join(', ')}
                  </p>
                  {b.allowed ? (
                    <>
                      <p className="price">Қалың мал: {b.price} овец</p>
                      <button type="button" className="btn primary" disabled={short} onClick={() => send({ type: 'marry', brideId: b.id })}>
                        {short ? `Не хватает ${b.price - value}` : 'Засватать'}
                      </button>
                    </>
                  ) : (
                    <p className="reason">
                      Ваш род. По обычаю <Term id="zheti">жеті ата</Term> из своего рода жену не берут.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        !w && (
          <section className="block">
            <h2 className="block-title">
              <Term id="quda">Құда түсу</Term>
            </h2>
            <p className="note">{c.ok ? 'Можно посылать сватов — во вкладке «Дела».' : c.reason}</p>
          </section>
        )
      )}
    </div>
  );
}
