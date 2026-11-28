import { useCallback, useEffect, useRef, useState } from 'react';
import { dispatch, newGame } from '../engine/game';
import { GameError, type Command, type GameState } from '../engine/types';
import { deserialize, serialize } from '../platform/save';
import { createStore } from '../platform/storage';

export interface GameApi {
  state: GameState | null;
  loading: boolean;
  savedGame: GameState | null;
  error: string | null;
  send(cmd: Command): void;
  startNew(p: { heroName: string; heroRu: string }): void;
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
    startNew: ({ heroName, heroRu }) => setState(newGame({ seed: Date.now(), heroName, heroRu })),
    resume: () => setState(savedGame),
    toMenu: () => {
      setSavedGame(state);
      setState(null);
    },
    load: (s) => setState(s),
  };
}
