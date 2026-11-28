import type { Command, GameState } from '../../engine/types';

export function MainButton({ state, send, busy }: { state: GameState; send(cmd: Command): void; busy: boolean }) {
  return (
    <div className="hud-main">
      <button type="button" className="btn primary big" disabled={busy || state.pending.length > 0} onClick={() => send({ type: 'endSeason' })}>
        Завершить сезон →<small className="hud-count">дел осталось: {state.actionsLeft}</small>
      </button>
    </div>
  );
}
