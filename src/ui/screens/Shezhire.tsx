import { MILESTONES } from '../../content/milestones';
import { originById } from '../../content/origins';
import { SIGNS } from '../../content/signs';
import type { Legacy } from '../../platform/legacy';

const END = { retired: 'передал шаңырақ', old_age: 'ушёл в старости', ruin: 'разорился' } as const;

export function Shezhire({ legacy, onClose }: { legacy: Legacy; onClose(): void }) {
  return (
    <div className="aul-backdrop" role="dialog" aria-modal="true" aria-label="Шежіре">
      <section className="aul shezhire">
        <div className="hud-panel-head">
          <h2 className="display">Шежіре рода</h2>
          <button type="button" className="hud-close" onClick={onClose} aria-label="Закрыть">
            ×
          </button>
        </div>
        {legacy.shezhire.length === 0 ? (
          <p className="note">Род только начинается. Первая прожитая жизнь появится здесь.</p>
        ) : (
          <ol className="lives">
            {[...legacy.shezhire].reverse().map((r, i) => (
              <li key={i}>
                <strong className="display">{r.name}</strong>
                <small>
                  {' '}
                  — {originById(r.origin).title.toLowerCase()}, {r.age} лет, {END[r.outcome]}
                </small>
                <div className="note">{r.milestones.map((id) => MILESTONES.find((m) => m.id === id)?.title).filter(Boolean).join(' · ')}</div>
              </li>
            ))}
          </ol>
        )}
        <h3 className="display">Знания степи</h3>
        {legacy.knowledge.length === 0 ? (
          <p className="note">Пока ни один признак не разгадан. Спрашивай аксакалов — их слова запомнит весь род.</p>
        ) : (
          <ul className="signs">
            {legacy.knowledge.map((id) => {
              const s = SIGNS.find((x) => x.id === id);
              return s ? (
                <li key={id}>
                  <strong>{s.text}</strong> <small>— {s.meaning}</small>
                </li>
              ) : null;
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
