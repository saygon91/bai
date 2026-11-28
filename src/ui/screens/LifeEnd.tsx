import { useEffect, useMemo, useState } from 'react';
import { ORIGINS } from '../../content/origins';
import { lifeRecord } from '../../engine/life';
import type { GameState } from '../../engine/types';
import { lifeLines, renderSummaryCard, shareSummary } from '../../share/summaryCard';
import { Ornament } from '../icons';

const TITLE = { retired: 'Шаңырақ передан', old_age: 'Жизнь прожита', ruin: 'Степь забрала всё' } as const;

export function LifeEnd({ state, onNew, onShezhire }: { state: GameState; onNew(): void; onShezhire(): void }) {
  const rec = useMemo(() => lifeRecord(state), [state]);
  const { headline, lines } = lifeLines(rec, state.heroRu);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const unlocked = ORIGINS.filter((o) => o.unlockedBy && rec.milestones.includes(o.unlockedBy));

  useEffect(() => {
    let u: string | null = null;
    renderSummaryCard({ title: TITLE[rec.outcome], headline, lines })
      .then((b) => {
        setBlob(b);
        u = URL.createObjectURL(b);
        setUrl(u);
      })
      .catch(() => setStatus('Картинку собрать не получилось, но история жизни сохранена в шежіре.'));
    return () => {
      if (u) URL.revokeObjectURL(u);
    };
  }, [state.turn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="start summary">
      <h1 className="display">{TITLE[rec.outcome]}</h1>
      <Ornament className="start-ornament" />
      <p className="lead">{headline}.</p>
      <ul className="summary-lines">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      {unlocked.length > 0 && (
        <p className="milestone">Открыто новое начало: {unlocked.map((o) => o.title).join(', ')}.</p>
      )}
      {url && <img className="summary-card" src={url} alt="Карточка жизни" />}
      <button
        type="button"
        className="btn primary wide"
        disabled={!blob}
        onClick={async () => {
          const r = await shareSummary(blob!, `${headline}. Бай — bai.saygon.dev`);
          setStatus(r === 'downloaded' ? 'Картинка сохранена' : null);
        }}
      >
        Поделиться историей
      </button>
      {status && <p className="note">{status}</p>}
      <button type="button" className="btn wide" onClick={onShezhire}>
        Шежіре рода
      </button>
      <button type="button" className="btn wide" onClick={onNew}>
        Новая жизнь
      </button>
    </main>
  );
}
