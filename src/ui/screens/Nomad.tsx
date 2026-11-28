import { regionById } from '../../engine/map';
import { grassNow } from '../../engine/climate';
import { reachable } from '../../engine/migration';
import type { Command, GameState } from '../../engine/types';

/** Временный список кочёвок — заменяется картой в задаче 10–11 плана v2. */
export function Nomad({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const here = regionById(state.regionId);
  return (
    <div className="screen">
      <section className="block">
        <h2 className="block-title">Стоянка: {here.name}</h2>
        <p className="note">Трава сейчас: {grassNow(state, state.regionId)}</p>
        {state.phase === 'own' && (
          <button type="button" className="btn" onClick={() => send({ type: 'setQystau' })}>
            Поставить здесь қыстау
          </button>
        )}
      </section>
      {state.phase === 'own' && (
        <div className="pastures">
          {reachable(state).map((id) => (
            <button key={id} type="button" className="pasture" onClick={() => send({ type: 'migrate', regionId: id })}>
              <h3 className="display">{regionById(id).name}</h3>
              <p>Трава: {grassNow(state, id)}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
