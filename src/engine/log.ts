import type { GameState } from './types';

export const LOG_LIMIT = 30;

export function addLog(state: GameState, text: string): GameState {
  return { ...state, log: [...state.log, { turn: state.turn, text }].slice(-LOG_LIMIT) };
}
