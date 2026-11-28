import { SIGNS } from '../../content/signs';
import { wolfPressure } from '../../engine/animals';
import { grassNow } from '../../engine/climate';
import { herdValue } from '../../engine/herd';
import { regionById } from '../../engine/map';
import { migrateReason } from '../../engine/migration';
import { elderReason, scoutReason, visibleInfo } from '../../engine/scouting';
import type { Command, GameState } from '../../engine/types';
import type { Terrain } from '../../content/map';

const TERRAIN_RU: Record<Terrain, string> = { steppe: 'степь', foothill: 'предгорье', floodplain: 'пойма', sand: 'пески', saltflat: 'солончак', mountain: 'горы' };
const WATER_RU = { none: 'воды нет', well: 'колодец', spring: 'родник', river: 'река' } as const;

function Signs({ state, regionId, send }: { state: GameState; regionId: string; send(cmd: Command): void }) {
  const info = visibleInfo(state, regionId);
  if (!info.signs.length) return null;
  return (
    <ul className="signs">
      {info.signs.map((id) => {
        const sign = SIGNS.find((s) => s.id === id)!;
        const known = state.knowledge.includes(id);
        const ask = elderReason(state, id);
        return (
          <li key={id}>
            <strong>{sign.text}</strong>
            {known ? <small> — {sign.meaning}</small> : (
              <button type="button" className="link" disabled={!!ask || state.actionsLeft === 0 || state.phase !== 'own'} title={ask ?? ''} onClick={() => send({ type: 'action', action: 'askElder', params: { signId: id } })}>
                что это значит? (аксакал, −3 бедела)
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function RegionPanel({ state, regionId, send, onClose, onOpenAul }: { state: GameState; regionId: string; send(cmd: Command): void; onClose(): void; onOpenAul(): void }) {
  const r = regionById(regionId);
  const info = visibleInfo(state, regionId);
  const isHome = regionId === state.regionId;
  const scoutWhy = scoutReason(state, regionId);
  const moveWhy = migrateReason(state, regionId);
  const value = herdValue(state.herd);
  return (
    <aside className="hud-panel hud-right">
      <div className="hud-panel-head">
        <h2 className="display">{isHome ? 'Твой аул' : r.name}</h2>
        <button type="button" className="hud-close" onClick={onClose} aria-label="Закрыть">×</button>
      </div>
      <p className="note">
        {isHome ? r.name + ' · ' : ''}
        {TERRAIN_RU[r.terrain]}
        {r.city ? ' · город' : ''}
        {state.qystauRegion === regionId ? ' · твой қыстау' : ''}
      </p>
      {!info.revealed && <p className="note">Туман. Сюда ещё никто из аула не ездил.</p>}
      {info.hidden && (
        <dl className="cond">
          <dt>Трава сейчас</dt>
          <dd className={grassNow(state, regionId) < value ? 'warn' : ''}>
            на {grassNow(state, regionId)} овец{grassNow(state, regionId) < value ? ' — стаду тесно' : ''}
          </dd>
          <dt>Вода</dt>
          <dd>{WATER_RU[info.hidden.water]}</dd>
          <dt>Волки</dt>
          <dd>{wolfPressure(state, regionId) > 0 ? 'стая рядом' : info.hidden.wolfDen ? 'здесь логово' : 'спокойно'}</dd>
        </dl>
      )}
      <Signs state={state} regionId={regionId} send={send} />
      <div className="panel-actions">
        {isHome ? (
          <button type="button" className="btn primary wide" onClick={onOpenAul}>
            Перейти в аул →
          </button>
        ) : (
          <>
            {!info.scouted && r.passable && (
              <button type="button" className="btn wide" disabled={!!scoutWhy || state.actionsLeft === 0} title={scoutWhy ?? ''} onClick={() => send({ type: 'action', action: 'scout', params: { regionId } })}>
                {scoutWhy ?? 'Послать джигита (1 дело)'}
              </button>
            )}
            {state.phase === 'own' && r.passable && (
              <button type="button" className="btn primary wide" disabled={!!moveWhy} onClick={() => send({ type: 'migrate', regionId })}>
                {moveWhy ?? 'Кочевать сюда (1 дело)'}
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
