import { useState } from 'react';
import { EVENTS } from '../content/events';
import { SPECIES_KK } from '../content/labels';
import { choiceAffordable } from '../engine/events';
import type { Command, GameState, Species } from '../engine/types';
import { Ornament } from './icons';

function costText(cost: Partial<Record<Species, number>>): string {
  return 'цена: ' + Object.entries(cost)
    .map(([k, v]) => `${v} ${SPECIES_KK[k as Species].toLowerCase()}`)
    .join(', ');
}

export function EventLayer({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const [result, setResult] = useState<{ title: string; text: string } | null>(null);
  const card = state.pending[0] ? EVENTS.find((c) => c.id === state.pending[0].cardId) : undefined;
  if (!result && !card) return null;

  return (
    <div className="event-backdrop">
      <section className="event-card" role="dialog" aria-modal="true" aria-labelledby="event-title" key={result ? 'result' : card!.id}>
        <Ornament className="event-ornament" />
        {result ? (
          <>
            <h2 id="event-title" className="display">{result.title}</h2>
            <p className="event-text">{result.text}</p>
            <button type="button" className="btn primary" autoFocus onClick={() => setResult(null)}>
              Дальше
            </button>
          </>
        ) : (
          <>
            <h2 id="event-title" className="display">{card!.title}</h2>
            <p className="event-text">{card!.text}</p>
            <div className="choices">
              {card!.choices.map((c, i) => {
                const ok = choiceAffordable(state, c);
                return (
                  <button
                    key={i}
                    type="button"
                    className="btn choice"
                    disabled={!ok}
                    onClick={() => {
                      setResult({ title: card!.title, text: c.result });
                      send({ type: 'resolveEvent', choiceIndex: i });
                    }}
                  >
                    <span>{c.label}</span>
                    {c.cost && <small className={ok ? 'cost' : 'cost short'}>{costText(c.cost)}</small>}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
