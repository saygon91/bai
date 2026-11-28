import { OMENS } from '../content/omens';
import {
  HAY_PER_HEAD,
  HAY_PROTECTION,
  HORSE_PROTECTION,
  HORSE_RATIO,
  OMEN_ACCURACY,
  QYSTAU_PROTECTION,
  WEATHER_WEIGHTS,
  WINTER_LOSS,
  WINTER_SPECIES_MULT,
} from './balance';
import { stochasticRound } from './herd';
import type { Rng } from './rng';
import { SPECIES, type Herd, type Severity, type Species, type Weather } from './types';

const SEVERITIES: Severity[] = ['mild', 'normal', 'harsh', 'zhut'];

export function rollYearWeather(rng: Rng, lastSeverity: Severity | null): Weather {
  const severity = rng.weighted(
    SEVERITIES.map((s) => ({ item: s, weight: s === 'zhut' && lastSeverity === 'zhut' ? 0 : WEATHER_WEIGHTS[s] })),
  );
  return { severity, omenId: null };
}

export function omenFor(weather: Weather, rng: Rng): string {
  const truthful = rng.chance(OMEN_ACCURACY);
  const pool = OMENS.filter((o) => (truthful ? o.points === weather.severity : o.points !== weather.severity));
  return rng.pick(pool).id;
}

export function hayNeeded(herd: Herd): number {
  return Math.ceil(SPECIES.reduce((sum, s) => sum + herd[s] * HAY_PER_HEAD[s], 0));
}

export interface WinterParams {
  severity: Severity;
  hay: number;
  qystau: 0 | 1 | 2 | 3;
}

/** Средняя доля потерь по видам — без случайности (для прогноза). */
export function winterLossRates(herd: Herd, p: WinterParams): Record<Species, number> {
  const need = hayNeeded(herd);
  const hayCover = need === 0 ? 1 : Math.min(1, Math.max(0, p.hay) / need);
  const common = (1 - HAY_PROTECTION * hayCover) * (1 - QYSTAU_PROTECTION * p.qystau);
  const horsesHelp = herd.sheep > 0 && herd.horse >= herd.sheep * HORSE_RATIO;
  const out = {} as Record<Species, number>;
  for (const s of SPECIES) {
    let rate = WINTER_LOSS[p.severity] * WINTER_SPECIES_MULT[s] * common;
    if (s === 'sheep' && horsesHelp) rate *= HORSE_PROTECTION;
    out[s] = Math.min(1, rate);
  }
  return out;
}

export function winterLosses(herd: Herd, p: WinterParams, rng: Rng): Partial<Herd> {
  const rates = winterLossRates(herd, p);
  const out: Partial<Herd> = {};
  for (const s of SPECIES) {
    const rate = Math.min(1, rates[s] * (0.9 + 0.2 * rng.next()));
    out[s] = -Math.min(herd[s], stochasticRound(herd[s] * rate, rng));
  }
  return out;
}
