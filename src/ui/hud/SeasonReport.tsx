import { useEffect, useState } from 'react';
import { SPECIES_KK } from '../../content/labels';
import { SPECIES, type GameState, type Herd } from '../../engine/types';

function line(label: string, h: Partial<Herd>): string | null {
  const parts = SPECIES.filter((s) => h[s]).map((s) => `${h[s]! > 0 ? '+' : ''}${h[s]} ${SPECIES_KK[s].toLowerCase()}`);
  return parts.length ? `${label}: ${parts.join(', ')}` : null;
}

/** Плашка после хода: что принёс сезон. */
export function SeasonReport({ state }: { state: GameState }) {
  const [shownTurn, setShownTurn] = useState(state.turn);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (state.turn !== shownTurn && state.lastReport) {
      setShownTurn(state.turn);
      setOpen(true);
    }
  }, [state.turn, state.lastReport, shownTurn]);
  if (!open || !state.lastReport) return null;
  const r = state.lastReport;
  const lines = [line('Приплод', r.births), line('Волки и падёж', r.wolves), line('Холод', r.cold), line('Голод', r.hunger), line('Расчёты', r.wages)].filter(Boolean) as string[];
  const milestones = r.other.filter((t) => t.startsWith('Веха:'));
  const other = r.other.filter((t) => !t.startsWith('Веха:')).slice(-3);
  return (
    <section className="season-report" role="status" onClick={() => setOpen(false)}>
      <h3 className="display">Итог сезона</h3>
      {lines.length ? <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p>Сезон прошёл спокойно.</p>}
      {other.map((t) => <p key={t} className="note">{t}</p>)}
      {milestones.map((t) => <p key={t} className="milestone">{t}</p>)}
      <small>нажми, чтобы закрыть</small>
    </section>
  );
}
