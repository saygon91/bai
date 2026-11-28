import { useState } from 'react';
import { FEAST_RU } from '../../content/labels';
import { MSG2 } from '../../content/messages';
import { canHoldFeast, FEAST_COST, feastChance } from '../../engine/feast';
import { mother } from '../../engine/people';
import type { Command, FeastScale, GameState } from '../../engine/types';
import { Term } from '../Term';

const odds = (p: number) => (p >= 0.75 ? 'шансы хорошие' : p >= 0.5 ? 'шансы средние' : 'рискованно');

export function FeastPanel({ state, send }: { state: GameState; send(cmd: Command): void }) {
  const [picked, setPicked] = useState<FeastScale | null>(null);
  const m = mother(state);
  if (m.alive || state.phase !== 'own') return null;
  const can = canHoldFeast(state);
  const failedNow = state.feast.lastAttemptTurn === state.turn;

  return (
    <section className="block feast">
      <h2 className="block-title">
        <Term id="as">Ас</Term> по матери, {m.name}
      </h2>
      {failedNow && <p className="note warn">{MSG2.feastFailed}</p>}
      {!can.ok ? (
        <p className="note">{can.reason}</p>
      ) : (
        <>
          <p className="note">Ас по матери — главная веха жизни. Чем щедрее угощение и выше бедел, тем вернее удача.</p>
          <div className="feast-scales" role="radiogroup" aria-label="Размах аса">
            {(['modest', 'grand', 'great'] as const).map((sc) => {
              const ok = canHoldFeast(state, sc).ok;
              return (
                <button key={sc} type="button" role="radio" aria-checked={picked === sc} disabled={!ok || state.actionsLeft === 0} className={picked === sc ? 'pasture chosen' : 'pasture'} onClick={() => setPicked(sc)}>
                  <h3 className="display">{FEAST_RU[sc]}</h3>
                  <p>
                    {FEAST_COST[sc]} овец · {odds(feastChance(state, sc))}
                  </p>
                </button>
              );
            })}
          </div>
          {state.actionsLeft === 0 && <p className="note warn">Ас — дело сезона, а дела этого сезона закончены.</p>}
          {picked && (
            <button type="button" className="btn primary wide" onClick={() => send({ type: 'holdFeast', scale: picked })}>
              Созвать гостей — {FEAST_RU[picked].toLowerCase()}
            </button>
          )}
        </>
      )}
    </section>
  );
}
