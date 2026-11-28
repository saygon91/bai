import { useState } from 'react';
import { ACTION_TEXT, SPECIES_RU } from '../../content/labels';
import { listActions } from '../../engine/actions';
import { SHEEP_VALUE, TRADE_LOSS } from '../../engine/balance';
import { SPECIES, type ActionId, type Command, type GameState, type Species } from '../../engine/types';

function TradeForm({ state, onDo }: { state: GameState; onDo(cmd: Command): void }) {
  const [give, setGive] = useState<Species>('sheep');
  const [get, setGet] = useState<Species>('horse');
  const [count, setCount] = useState(6);
  const result = Math.floor((count * SHEEP_VALUE[give] * (1 - TRADE_LOSS)) / SHEEP_VALUE[get]);
  return (
    <div className="form-row">
      <label>
        Отдать
        <input type="number" min={1} max={state.herd[give]} value={count} onChange={(e) => setCount(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
        <select value={give} onChange={(e) => setGive(e.target.value as Species)}>
          {SPECIES.map((s) => (
            <option key={s} value={s}>{SPECIES_RU[s]} (есть {state.herd[s]})</option>
          ))}
        </select>
      </label>
      <label>
        Получить
        <select value={get} onChange={(e) => setGet(e.target.value as Species)}>
          {SPECIES.filter((s) => s !== give).map((s) => (
            <option key={s} value={s}>{SPECIES_RU[s]}</option>
          ))}
        </select>
      </label>
      <p className="note">Выйдет: {result} гол.</p>
      <button type="button" className="btn primary" disabled={give === get || result <= 0 || count > state.herd[give]} onClick={() => onDo({ type: 'action', action: 'trade', params: { give, get, count } })}>
        Обменять
      </button>
    </div>
  );
}

function SogymForm({ state, onDo }: { state: GameState; onDo(cmd: Command): void }) {
  const [species, setSpecies] = useState<'sheep' | 'horse' | 'cow'>('sheep');
  const [count, setCount] = useState(2);
  return (
    <div className="form-row">
      <label>
        Забить
        <input type="number" min={1} max={state.herd[species]} value={count} onChange={(e) => setCount(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
        <select value={species} onChange={(e) => setSpecies(e.target.value as 'sheep' | 'horse' | 'cow')}>
          {(['sheep', 'horse', 'cow'] as const).map((s) => (
            <option key={s} value={s}>{SPECIES_RU[s]} (есть {state.herd[s]})</option>
          ))}
        </select>
      </label>
      <p className="note">Еды прибавится: {count * SHEEP_VALUE[species]}</p>
      <button type="button" className="btn primary" disabled={count > state.herd[species]} onClick={() => onDo({ type: 'action', action: 'sogym', params: { species, count } })}>
        На соғым
      </button>
    </div>
  );
}

export function ActionList({ state, send, ids }: { state: GameState; send(cmd: Command): void; ids: ActionId[] }) {
  const [open, setOpen] = useState<ActionId | null>(null);
  const actions = listActions(state).filter((a) => ids.includes(a.id));
  const doIt = (cmd: Command) => {
    send(cmd);
    setOpen(null);
  };
  if (!actions.length) return <p className="note">Здесь сейчас дел нет.</p>;
  return (
    <ul className="actions">
      {actions.map((a) => {
        const withForm = a.id === 'trade' || a.id === 'sogym';
        return (
          <li key={a.id} className={a.available ? 'action' : 'action off'}>
            <button
              type="button"
              className="action-btn"
              disabled={!a.available}
              aria-expanded={withForm ? open === a.id : undefined}
              onClick={() => (withForm ? setOpen(open === a.id ? null : a.id) : doIt({ type: 'action', action: a.id }))}
            >
              <span className="action-title">{ACTION_TEXT[a.id].title}</span>
              <small>{a.available ? ACTION_TEXT[a.id].hint : a.reason}</small>
            </button>
            {open === a.id && a.id === 'trade' && <TradeForm state={state} onDo={doIt} />}
            {open === a.id && a.id === 'sogym' && <SogymForm state={state} onDo={doIt} />}
          </li>
        );
      })}
    </ul>
  );
}
