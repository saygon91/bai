import { useState } from 'react';
import { visibleWolves, wolfTracks } from '../../engine/animals';
import { forecastWinterLoss } from '../../engine/climate';
import { regionById, stepsBetween } from '../../engine/map';
import type { GameState, Season } from '../../engine/types';

const CLIMATE: Record<Season, string> = {
  spring: 'Зелень идёт с юга и из пойм. На севере ещё сыро.',
  summer: 'Низины и пески выгорают, предгорья зеленеют.',
  autumn: 'Трава желтеет. Пора думать о зимовье и сене.',
  winter: 'Снег ложится с севера и в горах. Скот на сене.',
};

export function Conditions({ state }: { state: GameState }) {
  const [open, setOpen] = useState(() => window.innerWidth > 720);
  const wolves = visibleWolves(state);
  const tracks = wolfTracks(state).filter((id) => state.revealed.includes(id) && stepsBetween(state.regionId, id) <= 1);
  const saiga = state.saiga && state.revealed.includes(state.saiga.regionId) ? regionById(state.saiga.regionId) : null;
  const showForecast = state.season === 'autumn' || state.season === 'winter' || state.season === 'summer';
  const f = showForecast ? forecastWinterLoss(state) : null;
  return (
    <aside className={open ? 'hud-panel hud-left open' : 'hud-panel hud-left'}>
      <button type="button" className="hud-panel-title" aria-expanded={open} onClick={() => setOpen(!open)}>
        Условия {open ? '▾' : '▸'}
      </button>
      {open && (
        <dl className="cond">
          <dt>Климат</dt>
          <dd>{CLIMATE[state.season]}</dd>
          <dt>Звери</dt>
          <dd>
            {wolves.length ? `Стая волков: ${wolves.map((id) => regionById(id).name).join(', ')}` : tracks.length ? 'Рядом волчьи следы' : 'Волков рядом не видно'}
            {saiga && <><br />Сайгаки: {saiga.name}</>}
          </dd>
          {f && (
            <>
              <dt>Зима здесь</dt>
              <dd>
                ≈ −{f.total} голов
                {f.reasons.length > 0 && <small> — {f.reasons.join('; ')}</small>}
              </dd>
            </>
          )}
        </dl>
      )}
    </aside>
  );
}
