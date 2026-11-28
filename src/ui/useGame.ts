import { useCallback, useEffect, useRef, useState } from 'react';
import { dispatch, newGame } from '../engine/game';
import { GameError, type Command, type GameState } from '../engine/types';
import { deserialize, serialize } from '../platform/save';
import { createStore } from '../platform/storage';
import { EMPTY_LEGACY, loadLegacy, mergeLegacy, recordLife, saveLegacy, type Legacy } from '../platform/legacy';
import type { OriginId } from '../content/origins';

export interface GameApi {
  state: GameState | null;
  loading: boolean;
  savedGame: GameState | null;
  error: string | null;
  send(cmd: Command): void;
  startNew(p: { heroName: string; heroRu: string; origin: OriginId }): void;
  legacy: Legacy;
  resume(): void;
  toMenu(): void;
  load(state: GameState): void;
}

export function useGame(): GameApi {
  const store = useRef(createStore());
  const [state, setState] = useState<GameState | null>(null);
  const [savedGame, setSavedGame] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [legacy, setLegacy] = useState<Legacy>(EMPTY_LEGACY);
  const recorded = useRef<string | null>(null);

  useEffect(() => {
    void loadLegacy().then(setLegacy);
  }, []);

  // конец жизни — записать в шежіре и наследие (один раз на жизнь)
  useEffect(() => {
    if (!state?.outcome) return;
    const key = `${state.seed}:${state.turn}`;
    if (recorded.current === key) return;
    recorded.current = key;
    // перед записью перечитать хранилище и слить: облако могло не ответить при запуске
    const ended = state;
    void loadLegacy().then((fresh) =>
      setLegacy((l) => {
        const next = recordLife(mergeLegacy(fresh, l), ended);
        void saveLegacy(next);
        return next;
      }),
    );
  }, [state]);

  useEffect(() => {
    store.current.load().then((raw) => {
      setSavedGame(deserialize(raw));
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (state) void store.current.save(serialize(state));
  }, [state]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 3200);
    return () => clearTimeout(t);
  }, [error]);

  const send = useCallback((cmd: Command) => {
    setState((s) => {
      if (!s) return s;
      try {
        return dispatch(s, cmd);
      } catch (e) {
        if (e instanceof GameError) {
          queueMicrotask(() => setError(e.message));
          return s;
        }
        throw e;
      }
    });
  }, []);

  return {
    state,
    loading,
    savedGame,
    error,
    send,
    startNew: ({ heroName, heroRu, origin }) => setState(newGame({ seed: Date.now(), heroName, heroRu, origin, knowledge: legacy.knowledge })),
    legacy,
    resume: () => setState(savedGame),
    toMenu: () => {
      setSavedGame(state);
      setState(null);
    },
    load: (s) => setState(s),
  };
}
