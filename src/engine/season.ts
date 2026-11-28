import { MSG2 } from '../content/messages';
import { checkRuin } from './actions';
import {
  ACTIONS_MALAI,
  ACTIONS_OWN,
  FOOD_PER_PERSON,
  HERDER_WAGE,
  HERO_END_AGE,
  MALAI_WAGE_BASE,
  MALAI_WAGE_PER_FAVOR,
  WOOL_PER_SHEEP,
} from './balance';
import { payInHeads } from './courtship';
import { drawEvents } from './events';
import { addHerd, herdCapacity, herdersAvailable, herdValue, seasonLosses, springBirths, stochasticRound } from './herd';
import { addLog } from './log';
import { heroAge, livingFamily, mother, motherDiesThisYear, rollBirth } from './people';
import type { Rng } from './rng';
import { SPECIES, type GameState, type Herd, type Season, type SeasonReport } from './types';
import { hayNeeded, omenFor, rollYearWeather, winterLosses } from './weather';
import { grassNow, regionSeverity, rollZhutRegions } from './climate';
import { masterMove, winterSetup } from './migration';
import { moveAnimals, wolfPressure } from './animals';

const NEXT: Record<Season, Season> = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };

function shear(state: GameState, rng: Rng): GameState {
  return { ...state, stock: { ...state.stock, wool: state.stock.wool + stochasticRound(state.herd.sheep * WOOL_PER_SHEEP, rng) } };
}

function grassFactorHere(state: GameState): number {
  const value = herdValue(state.herd);
  // малай пасёт своих при байском стаде — трава на него не в счёт; зимой стадо кормится сеном
  if (state.season === 'winter' || state.phase === 'malai' || value === 0) return 1;
  return Math.min(1, grassNow(state, state.regionId) / value);
}

/** Потери на пастбище: волки, нехватка пастухов, перевыпас. */
function grazingLosses(state: GameState, rng: Rng): GameState {
  const value = herdValue(state.herd);
  const understaffed = state.phase === 'malai' || value === 0 ? 0 : Math.max(0, 1 - herdCapacity(herdersAvailable(state)) / value);
  const p = { wolves: wolfPressure(state, state.regionId), understaffed, overgrazed: grassFactorHere(state) < 1 };
  return { ...state, herd: addHerd(state.herd, seasonLosses(state.herd, rng, p)) };
}

function births(state: GameState, rng: Rng): GameState {
  if (state.season !== 'spring') return state;
  return { ...state, herd: addHerd(state.herd, springBirths(state.herd, rng, grassFactorHere(state))) };
}

function diff(a: Herd, b: Herd): Partial<Herd> {
  const out: Partial<Herd> = {};
  for (const sp of SPECIES) if (b[sp] !== a[sp]) out[sp] = b[sp] - a[sp];
  return out;
}

function autumn(state: GameState, rng: Rng): GameState {
  let s = shear(state, rng);
  if (s.phase === 'malai' && s.malai) {
    const n = stochasticRound(MALAI_WAGE_BASE + MALAI_WAGE_PER_FAVOR * s.malai.favor, rng);
    s = addLog({ ...s, herd: addHerd(s.herd, { sheep: n }) }, MSG2.wage(n));
  }
  if (s.phase === 'own' && s.hiredHerders > 0) {
    const affordable = Math.min(s.hiredHerders, Math.floor(herdValue(s.herd) / HERDER_WAGE));
    if (affordable > 0) s = { ...s, herd: payInHeads(s.herd, affordable * HERDER_WAGE) };
    if (affordable < s.hiredHerders) s = addLog({ ...s, hiredHerders: affordable }, MSG2.herdersLeft);
  }
  return { ...s, weather: { ...s.weather, omenId: omenFor(s.weather, rng) } };
}

function winterCold(state: GameState, rng: Rng): GameState {
  let s = state;
  const malai = s.phase === 'malai';
  const { hay, qystau } = winterSetup(s);
  const severity = regionSeverity(s, s.regionId);
  const losses = winterLosses(s.herd, { severity, hay, qystau }, rng);
  s = { ...s, herd: addHerd(s.herd, losses) };
  if (hay > 0 && !malai) s = { ...s, stock: { ...s.stock, hay: Math.max(0, s.stock.hay - hayNeeded(state.herd)) } };
  if (severity === 'zhut') s = addLog({ ...s, stats: { ...s.stats, zhutCount: s.stats.zhutCount + 1 } }, MSG2.zhut);
  return s;
}

function winterFood(state: GameState): GameState {
  let s = state;
  if (s.phase === 'own') {
    const need = FOOD_PER_PERSON * livingFamily(s).length;
    if (s.stock.food >= need) {
      s = { ...s, stock: { ...s.stock, food: s.stock.food - need } };
    } else {
      const shortage = Math.min(need - s.stock.food, herdValue(s.herd));
      s = { ...s, stock: { ...s.stock, food: 0 } };
      if (shortage > 0) s = addLog({ ...s, herd: payInHeads(s.herd, shortage) }, MSG2.hunger);
    }
  }
  return s;
}

function newYear(state: GameState, rng: Rng): GameState {
  let s: GameState = { ...state, year: state.year + 1, weather: rollYearWeather(rng, state.weather.severity) };
  if (motherDiesThisYear(s, rng)) {
    const m = mother(s);
    s = addLog({ ...s, people: { ...s.people, [m.id]: { ...m, alive: false, deathTurn: s.turn } } }, MSG2.motherDied(m.name));
  }
  const child = rollBirth(s, rng);
  if (child) s = addLog({ ...s, people: { ...s.people, [child.id]: child }, nextId: s.nextId + 1 }, MSG2.born(child.name, child.sex));
  return s;
}

/** Начало сезона: бай Есім кочует (малай — с ним), дела сезона по фазе. */
export function beginSeason(state: GameState, rng: Rng): GameState {
  const s = masterMove(state, rng);
  return { ...s, actionsLeft: s.phase === 'malai' ? ACTIONS_MALAI : ACTIONS_OWN };
}

export function endSeason(state: GameState, rng: Rng): GameState {
  const report: SeasonReport = { births: {}, wolves: {}, cold: {}, hunger: {}, wages: {}, other: [] };
  let s = grazingLosses(state, rng);
  report.wolves = diff(state.herd, s.herd);
  let h = s.herd;
  s = births(s, rng);
  report.births = diff(h, s.herd);
  if (s.season === 'spring') s = shear(s, rng);
  if (s.season === 'autumn') {
    h = s.herd;
    s = autumn(s, rng);
    report.wages = diff(h, s.herd);
  }
  if (s.season === 'winter') {
    h = s.herd;
    s = winterCold(s, rng);
    report.cold = diff(h, s.herd);
    h = s.herd;
    s = checkRuin(winterFood(s));
    report.hunger = diff(h, s.herd);
  }
  if (s.phase === 'malai' && s.malai && state.phase === 'malai') {
    s = { ...s, malai: { ...s.malai, seasonsServed: s.malai.seasonsServed + 1 }, stats: { ...s.stats, malaiSeasons: s.stats.malaiSeasons + 1 } };
  }
  s = moveAnimals(s, rng);
  s = { ...s, courtship: null, turn: s.turn + 1, season: NEXT[s.season] };
  if (s.season === 'spring') s = { ...newYear(s, rng), zhutRegions: [] };
  if (s.season === 'winter') s = { ...s, zhutRegions: rollZhutRegions(s, rng) };
  s = { ...s, stats: { ...s.stats, peakValue: Math.max(s.stats.peakValue, herdValue(s.herd)) } };
  report.other = s.log.filter((l) => !state.log.includes(l)).map((l) => l.text);
  s = { ...s, lastReport: report };
  if (heroAge(s) >= HERO_END_AGE) return addLog({ ...s, phase: 'ended', outcome: 'old_age', pending: [] }, MSG2.oldAge);
  return drawEvents(beginSeason(s, rng), rng);
}
