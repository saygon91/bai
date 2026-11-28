import { BAI_MIN_BEDEL, TITLE_THRESHOLDS } from './balance';
import { herdValue } from './herd';
import type { GameState, Title } from './types';

export const TITLE_ORDER: Title[] = ['kedei', 'malai', 'sharua', 'auqatty', 'bai'];

export function computeTitle(state: GameState): Title {
  if (state.phase === 'malai') return 'malai';
  const v = herdValue(state.herd);
  if (v >= TITLE_THRESHOLDS.bai && state.bedel >= BAI_MIN_BEDEL) return 'bai';
  if (v >= TITLE_THRESHOLDS.auqatty) return 'auqatty';
  if (v >= TITLE_THRESHOLDS.sharua) return 'sharua';
  return 'kedei';
}
