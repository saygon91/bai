import { OMENS } from '../content/omens';
import { FORECAST_MSG } from '../content/messages';
import { SEVERITY_RU } from '../content/labels';
import { HORSE_RATIO, OMEN_ACCURACY, WEATHER_WEIGHTS } from './balance';
import { MAP_H } from '../content/map';
import { regionById, REGIONS } from './map';
import type { Rng } from './rng';
import { SPECIES, type GameState, type Severity } from './types';
import { hayNeeded, winterLossRates } from './weather';
import { winterSetup } from './migration';

export interface RegionClimate {
  green: number;
  snow: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const SEVERITY_SNOW: Record<Severity, number> = { mild: 0.5, normal: 0.8, harsh: 1, zhut: 1.2 };

export function regionClimate(state: GameState, regionId: string): RegionClimate {
  const r = regionById(regionId);
  const south = r.y / MAP_H; // 0 — север, 1 — юг
  const t = r.terrain;
  switch (state.season) {
    case 'spring': {
      const green = 0.35 + 0.5 * south + (t === 'floodplain' ? 0.2 : 0) + (t === 'sand' ? 0.1 : 0) - (t === 'mountain' ? 0.4 : 0) - (t === 'saltflat' ? 0.2 : 0);
      return { green: clamp01(green), snow: t === 'mountain' ? 0.5 : clamp01(0.15 - south * 0.3) };
    }
    case 'summer': {
      const base = { floodplain: 0.9, foothill: 0.85, mountain: 0.9, steppe: 0.6 - 0.15 * south, sand: 0.25, saltflat: 0.2 }[t];
      return { green: clamp01(base), snow: t === 'mountain' && !r.pass ? 0.2 : 0 };
    }
    case 'autumn': {
      const base = { floodplain: 0.6, foothill: 0.45, mountain: 0.3, steppe: 0.4, sand: 0.4, saltflat: 0.2 }[t];
      return { green: clamp01(base), snow: clamp01((t === 'mountain' ? 0.4 : 0) + (1 - south) * 0.15) };
    }
    case 'winter': {
      const k = SEVERITY_SNOW[state.weather.severity];
      const green = { floodplain: 0.25, foothill: 0.1, mountain: 0, steppe: 0.15, sand: 0.35, saltflat: 0.1 }[t];
      const snow = 0.2 + 0.7 * (1 - south) * k + (t === 'mountain' ? 0.5 : 0) - (t === 'sand' ? 0.15 : 0);
      return { green, snow: clamp01(snow) };
    }
  }
}

/** Трава, доступная сейчас: скрытая трава сезона × климат; зимой её прячет снег. */
export function grassNow(state: GameState, regionId: string): number {
  const c = regionClimate(state, regionId);
  const base = state.world.regions[regionId].grass[state.season] * (0.6 + 0.4 * c.green);
  return Math.round(state.season === 'winter' ? base * (1 - 0.7 * c.snow) : base);
}

export function rollZhutRegions(state: GameState, rng: Rng): string[] {
  if (state.weather.severity !== 'zhut') return [];
  // очаг может быть где угодно, но чаще на севере и у гор
  const candidates = REGIONS.filter((r) => r.passable).map((r) => ({
    item: r,
    weight: (r.y < 400 ? 3 : 1) + (r.neighbors.some((n) => regionById(n).terrain === 'mountain') ? 1 : 0),
  }));
  const size = rng.int(5, 12);
  const out = [rng.weighted(candidates).id];
  while (out.length < size) {
    const frontier = [...new Set(out.flatMap((id) => regionById(id).neighbors))].filter((id) => regionById(id).passable && !out.includes(id));
    if (!frontier.length) break;
    out.push(rng.pick(frontier));
  }
  return out;
}

export function regionSeverity(state: GameState, regionId: string): Severity {
  if (state.zhutRegions.includes(regionId)) return 'zhut';
  if (state.weather.severity === 'zhut') return 'harsh';
  return state.weather.severity;
}

const SEVERITIES: Severity[] = ['mild', 'normal', 'harsh', 'zhut'];

/** Вероятности тяжести зимы, как их видит игрок: без примет — общее распределение, с приметой — уточнённое. */
export function severityBelief(state: GameState): Record<Severity, number> {
  const total = SEVERITIES.reduce((a, s) => a + WEATHER_WEIGHTS[s], 0);
  const prior = Object.fromEntries(SEVERITIES.map((s) => [s, WEATHER_WEIGHTS[s] / total])) as Record<Severity, number>;
  const omen = state.weather.omenId ? OMENS.find((o) => o.id === state.weather.omenId) : null;
  if (!omen) return prior;
  const restMass = 1 - prior[omen.points];
  return Object.fromEntries(
    SEVERITIES.map((s) => [s, s === omen.points ? OMEN_ACCURACY : (1 - OMEN_ACCURACY) * (prior[s] / restMass)]),
  ) as Record<Severity, number>;
}

/** Ожидаемые зимние потери на текущей стоянке (в головах). */
export function forecastWinterLoss(state: GameState): { sheep: number; total: number; reasons: string[] } {
  const belief = severityBelief(state);
  const p = winterSetup(state);
  let sheep = 0;
  let total = 0;
  for (const sev of SEVERITIES) {
    const rates = winterLossRates(state.herd, { ...p, severity: sev });
    sheep += belief[sev] * state.herd.sheep * rates.sheep;
    total += belief[sev] * SPECIES.reduce((a, sp) => a + state.herd[sp] * rates[sp], 0);
  }
  const reasons: string[] = [];
  if (p.hay < hayNeeded(state.herd)) reasons.push(FORECAST_MSG.noHay);
  if (p.qystau === 0) reasons.push(FORECAST_MSG.noQystau);
  if (state.herd.sheep > 0 && state.herd.horse < state.herd.sheep * HORSE_RATIO) reasons.push(FORECAST_MSG.noHorses);
  const omen = state.weather.omenId ? OMENS.find((o) => o.id === state.weather.omenId) : null;
  if (omen) reasons.push(FORECAST_MSG.omen(SEVERITY_RU[omen.points]));
  return { sheep: Math.round(sheep), total: Math.round(total), reasons };
}
