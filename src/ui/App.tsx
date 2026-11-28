import { useEffect, useState } from 'react';
import { pathTo } from '../engine/migration';
import { AulScene } from './aul/AulScene';
import { EventLayer } from './EventCard';
import { Conditions } from './hud/Conditions';
import { MainButton } from './hud/MainButton';
import { RegionPanel } from './hud/RegionPanel';
import { SeasonReport } from './hud/SeasonReport';
import { TopBar } from './hud/TopBar';
import { MapView } from './map/MapView';
import { Start } from './screens/Start';
import { LifeEnd } from './screens/LifeEnd';
import { Shezhire } from './screens/Shezhire';
import { useGame } from './useGame';

export function App() {
  const game = useGame();
  const [selected, setSelected] = useState<string | null>(null);
  const [aulOpen, setAulOpen] = useState(false);
  const [shezhireOpen, setShezhireOpen] = useState(false);
  const shezhire = shezhireOpen && <Shezhire legacy={game.legacy} onClose={() => setShezhireOpen(false)} />;
  const { state } = game;

  useEffect(() => {
    const dev = import.meta.env.DEV ? new URLSearchParams(location.search).get('dev') : null;
    if (dev)
      void import('./devState').then((m) => {
        const s = m.devState(dev);
        if (s) game.load(s);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.dataset.season = state?.season ?? 'summer';
  }, [state?.season]);

  if (game.loading) return <main className="loading">…</main>;
  if (!state)
    return (
      <>
        <Start saved={game.savedGame} legacy={game.legacy} onStart={game.startNew} onResume={game.resume} onShezhire={() => setShezhireOpen(true)} />
        {shezhire}
      </>
    );
  if (state.outcome)
    return (
      <>
        <LifeEnd state={state} onNew={game.toMenu} onShezhire={() => setShezhireOpen(true)} />
        {shezhire}
      </>
    );

  const path = selected && selected !== state.regionId && state.phase === 'own' ? pathTo(state, selected) : null;

  return (
    <div className="game">
      <MapView state={state} selected={selected} path={path} onSelect={setSelected} />
      <TopBar state={state} onMenu={game.toMenu} onShezhire={() => setShezhireOpen(true)} />
      <Conditions state={state} />
      {selected && (
        <RegionPanel
          state={state}
          regionId={selected}
          send={game.send}
          onClose={() => setSelected(null)}
          onOpenAul={() => setAulOpen(true)}
        />
      )}
      {!selected && (
        <button type="button" className="hud-aul-btn" onClick={() => setAulOpen(true)}>
          Мой аул
        </button>
      )}
      <MainButton state={state} send={game.send} busy={false} />
      <SeasonReport state={state} />
      {aulOpen && <AulScene state={state} send={game.send} onClose={() => setAulOpen(false)} />}
      {shezhire}
      <EventLayer state={state} send={game.send} />
      {game.error && (
        <div className="toast" role="status">
          {game.error}
        </div>
      )}
    </div>
  );
}
