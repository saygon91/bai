import { useState } from 'react';
import { regionById } from '../../engine/map';
import { migrateReason, pathTo } from '../../engine/migration';
import type { Command, GameState } from '../../engine/types';
import { MapView } from '../map/MapView';

/** Временная обёртка карты — до раскладки поверх карты в задаче 11. */
export function Nomad({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const path = selected ? pathTo(state, selected) : null;
  const reason = selected ? migrateReason(state, selected) : null;
  return (
    <div className="screen">
      <MapView state={state} selected={selected} path={path} onSelect={setSelected} />
      {selected && (
        <section className="block">
          <h2 className="block-title">{regionById(selected).name}</h2>
          <button type="button" className="btn primary" disabled={!!reason} onClick={() => send({ type: 'migrate', regionId: selected })}>
            {reason ?? 'Кочевать сюда'}
          </button>
        </section>
      )}
    </div>
  );
}
