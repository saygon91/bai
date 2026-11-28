import { useEffect, useState } from 'react';
import { summary } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { renderSummaryCard, shareSummary, summaryLines } from '../../share/summaryCard';
import { Ornament } from '../icons';

export function SummaryScreen({ state, onNew }: { state: GameState; onNew(): void }) {
  const s = summary(state);
  const { headline, lines } = summaryLines(s);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let u: string | null = null;
    renderSummaryCard(s).then((b) => {
      setBlob(b);
      u = URL.createObjectURL(b);
      setUrl(u);
    });
    return () => {
      if (u) URL.revokeObjectURL(u);
    };
  }, [state.turn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="start summary">
      <h1 className="display">{s.outcome === 'won' ? 'Ас удался' : 'Жизнь прожита'}</h1>
      <Ornament className="start-ornament" />
      <p className="lead">{headline}.</p>
      <ul className="summary-lines">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {url && <img className="summary-card" src={url} alt="Карточка итога партии" />}
      <button
        type="button"
        className="btn primary wide"
        disabled={!blob}
        onClick={async () => {
          const r = await shareSummary(blob!, `${headline}. Бай — bai.saygon.dev`);
          setStatus(r === 'downloaded' ? 'Картинка сохранена' : null);
        }}
      >
        Поделиться итогом
      </button>
      {status && <p className="note">{status}</p>}
      <button type="button" className="btn wide" onClick={onNew}>
        Новая партия
      </button>
    </main>
  );
}
