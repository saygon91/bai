/** Только для разработки: `?dev=40` — бот доигрывает до 40-го хода, `?dev=feast` — до готовности к асу, `?dev=life` — до конца жизни. */
import { botStep, playUntilFeastReady } from '../engine/bot';
import { newGame } from '../engine/game';
import type { GameState } from '../engine/types';

export function devState(param: string): GameState | null {
  if (param === 'feast') return playUntilFeastReady(1);
  if (param === 'life') {
    let s = newGame({ seed: 7, heroName: 'Асан', heroRu: 'argyn' });
    for (let i = 0; i < 100_000 && !s.outcome; i++) s = botStep(s);
    return s;
  }
  const turn = Number(param);
  if (!Number.isFinite(turn)) return null;
  let s = newGame({ seed: 42, heroName: 'Асан', heroRu: 'argyn' });
  for (let i = 0; i < 100_000 && !s.outcome; i++) {
    if (s.turn >= turn && s.pending.length === 0) return s;
    s = botStep(s);
  }
  return s;
}
