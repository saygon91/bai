import { MILESTONES } from '../content/milestones';
import { addLog } from './log';
import type { GameState } from './types';

export function checkMilestones(prev: GameState, next: GameState): GameState {
  let s = next;
  for (const m of MILESTONES) {
    if (s.milestones.includes(m.id) || !m.check(prev, s)) continue;
    const line = `Веха: ${m.title}. ${m.text}`;
    s = addLog({ ...s, milestones: [...s.milestones, m.id] }, line);
    s = { ...s, lastReport: s.lastReport ? { ...s.lastReport, other: [...s.lastReport.other, line] } : s.lastReport };
  }
  return s;
}
