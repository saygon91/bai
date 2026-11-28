import { useEffect, useState } from 'react';
import { EventLayer } from './EventCard';
import { Start } from './screens/Start';
import { Aul } from './screens/Aul';
import { Nomad } from './screens/Nomad';
import { Family } from './screens/Family';
import { Deeds } from './screens/Deeds';
import { FeastPanel } from './screens/Feast';
import { SummaryScreen } from './screens/Summary';
import { TabBar, type Tab } from './TabBar';
import { TopBar } from './TopBar';
import { useGame } from './useGame';

export function App() {
  const game = useGame();
  const [tab, setTab] = useState<Tab>('aul');
  const { state } = game;

  useEffect(() => {
    const dev = import.meta.env.DEV ? new URLSearchParams(location.search).get('dev') : null;
    if (dev) void import('./devState').then((m) => { const s = m.devState(dev); if (s) game.load(s); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.dataset.season = state?.season ?? 'summer';
  }, [state?.season]);

  // новый сезон в своём хозяйстве — сразу к выбору стоянки
  useEffect(() => {
    if (state && state.phase === 'own' && !state.pastureId && state.pending.length === 0) setTab('nomad');
  }, [state?.turn, state?.phase, state?.pending.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (game.loading) return <main className="loading">…</main>;
  if (!state) return <Start saved={game.savedGame} onStart={game.startNew} onResume={game.resume} />;
  if (state.outcome) return <SummaryScreen state={state} onNew={game.toMenu} />;

  return (
    <div className="app">
      <TopBar state={state} onMenu={game.toMenu} />
      <main className="content">
        {tab === 'aul' && <Aul state={state} />}
        {tab === 'nomad' && <Nomad state={state} send={game.send} />}
        {tab === 'family' && <Family state={state} send={game.send} />}
        {tab === 'deeds' && <Deeds state={state} send={game.send} extra={<FeastPanel state={state} send={game.send} />} />}
      </main>
      <TabBar tab={tab} onTab={setTab} badges={{ nomad: state.phase === 'own' && !state.pastureId, family: !!state.courtship }} />
      <EventLayer state={state} send={game.send} />
      {game.error && (
        <div className="toast" role="status">
          {game.error}
        </div>
      )}
    </div>
  );
}
