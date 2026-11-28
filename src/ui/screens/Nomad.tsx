import { PASTURES } from '../../content/pastures';
import { herdValue } from '../../engine/herd';
import { canMigrate } from '../../engine/pastures';
import type { Command, GameState } from '../../engine/types';
import { Term } from '../Term';

const WATER = ['', 'мало воды', 'вода есть', 'много воды'];
const DIST = ['', 'рядом', 'день пути', 'далеко'];
const wolves = (w: number) => (w < 0.2 ? 'волков почти нет' : w < 0.35 ? 'волки бывают' : 'волчьи места');

export function Nomad({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const value = herdValue(state.herd);
  if (state.season === 'winter') {
    return (
      <div className="screen">
        <section className="block">
          <h2 className="block-title">Зимой — на своём <Term id="qystau">қыстау</Term></h2>
          <p className="note">Зимовье не выбирают: каждую зиму возвращаются на своё место, к загонам и сену. Укрепить его можно во вкладке «Дела» с весны до осени.</p>
        </section>
      </div>
    );
  }
  if (state.phase === 'malai') {
    const p = PASTURES.find((x) => x.id === state.pastureId);
    return (
      <div className="screen">
        <section className="block">
          <h2 className="block-title">Стоянку выбрал бай Есім</h2>
          {p && (
            <article className="pasture chosen">
              <h3 className="display">{p.name}</h3>
              <p>{p.text}</p>
            </article>
          )}
        </section>
      </div>
    );
  }
  return (
    <div className="screen">
      <p className="note">Куда кочевать в этом сезоне? Трава должна покрывать стадо ({value.toLocaleString('ru')} в пересчёте на овец), иначе скот худеет и меньше приносит приплода.</p>
      <div className="pastures" role="radiogroup" aria-label="Стоянки">
        {state.pastureOptions.map((id) => {
          const p = PASTURES.find((x) => x.id === id)!;
          const m = canMigrate(state, p);
          const chosen = state.pastureId === id;
          const tight = p.grass < value;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={!m.ok}
              className={chosen ? 'pasture chosen' : 'pasture'}
              onClick={() => send({ type: 'choosePasture', pastureId: id })}
            >
              <h3 className="display">{p.name}</h3>
              <p>{p.text}</p>
              <ul className="tags">
                <li className={tight ? 'tag warn' : 'tag'}>{tight ? `тесно: травы на ${p.grass}` : `травы на ${p.grass}`}</li>
                <li className="tag">{WATER[p.water]}</li>
                <li className={p.wolves >= 0.35 ? 'tag warn' : 'tag'}>{wolves(p.wolves)}</li>
                <li className="tag">{DIST[p.distance]}</li>
              </ul>
              {!m.ok && <small className="reason">{m.reason}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
