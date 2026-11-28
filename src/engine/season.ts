import { MSG2 } from '../content/messages';
import { pastureById, pastureOptions, QYSTAU_ID, grassFactor } from './pastures';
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
import type { GameState, Season } from './types';
import { hayNeeded, omenFor, rollYearWeather, winterLosses } from './weather';
import { regionSeverity, rollZhutRegions } from './climate';
import { moveAnimals, wolfPressure } from './animals';

const NEXT: Record<Season, Season> = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };

function shear(state: GameState, rng: Rng): GameState {
  return { ...state, stock: { ...state.stock, wool: state.stock.wool + stochasticRound(state.herd.sheep * WOOL_PER_SHEEP, rng) } };
}

function grazing(state: GameState, rng: Rng): GameState {
  const pasture = state.pastureId ? pastureById(state.pastureId) : undefined;
  if (!pasture) return state;
  const value = herdValue(state.herd);
  const g = grassFactor(pasture, value);
  const understaffed = state.phase === 'malai' || value === 0 ? 0 : Math.max(0, 1 - herdCapacity(herdersAvailable(state)) / value);
  let s: GameState = {
    ...state,
    herd: addHerd(state.herd, seasonLosses(state.herd, rng, { wolves: wolfPressure(state, state.regionId), understaffed, overgrazed: g < 1 })),
  };
  if (state.season === 'spring') s = { ...s, herd: addHerd(s.herd, springBirths(s.herd, rng, g)) };
  return s;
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

function winter(state: GameState, rng: Rng): GameState {
  let s = state;
  const malai = s.phase === 'malai';
  // малай зимует при байском стаде: сено и зимовье бая
  const hay = malai ? hayNeeded(s.herd) : s.stock.hay;
  const severity = regionSeverity(s, s.regionId);
  const losses = winterLosses(s.herd, { severity, hay, qystau: malai ? 2 : s.qystau }, rng);
  s = { ...s, herd: addHerd(s.herd, losses) };
  if (severity === 'zhut') s = addLog({ ...s, stats: { ...s.stats, zhutCount: s.stats.zhutCount + 1 } }, MSG2.zhut);
  if (!malai) {
    s = { ...s, stock: { ...s.stock, hay: Math.max(0, s.stock.hay - hayNeeded(state.herd)) } };
    const need = FOOD_PER_PERSON * livingFamily(s).length;
    if (s.stock.food >= need) {
      s = { ...s, stock: { ...s.stock, food: s.stock.food - need } };
    } else {
      const shortage = Math.min(need - s.stock.food, herdValue(s.herd));
      s = { ...s, stock: { ...s.stock, food: 0 } };
      if (shortage > 0) s = addLog({ ...s, herd: payInHeads(s.herd, shortage) }, MSG2.hunger);
    }
  }
  return checkRuin(s);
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

/** Расставляет стоянку и действия на начало сезона. */
export function beginSeason(state: GameState, rng: Rng): GameState {
  const options = pastureOptions(state.season, rng);
  if (state.phase === 'malai') {
    return { ...state, actionsLeft: ACTIONS_MALAI, pastureOptions: [], pastureId: state.season === 'winter' ? QYSTAU_ID : rng.pick(options) };
  }
  return {
    ...state,
    actionsLeft: ACTIONS_OWN,
    pastureOptions: options,
    pastureId: state.season === 'winter' ? QYSTAU_ID : null,
  };
}

export function endSeason(state: GameState, rng: Rng): GameState {
  let s = grazing(state, rng);
  if (s.season === 'spring') s = shear(s, rng);
  if (s.season === 'autumn') s = autumn(s, rng);
  if (s.season === 'winter') s = winter(s, rng);
  if (s.phase === 'malai' && s.malai && state.phase === 'malai') {
    s = { ...s, malai: { ...s.malai, seasonsServed: s.malai.seasonsServed + 1 }, stats: { ...s.stats, malaiSeasons: s.stats.malaiSeasons + 1 } };
  }
  s = moveAnimals(s, rng);
  s = { ...s, courtship: null, turn: s.turn + 1, season: NEXT[s.season] };
  if (s.season === 'spring') s = { ...newYear(s, rng), zhutRegions: [] };
  if (s.season === 'winter') s = { ...s, zhutRegions: rollZhutRegions(s, rng) };
  s = { ...s, stats: { ...s.stats, peakValue: Math.max(s.stats.peakValue, herdValue(s.herd)) } };
  if (heroAge(s) >= HERO_END_AGE) return addLog({ ...s, phase: 'ended', outcome: 'old_age', pending: [] }, MSG2.oldAge);
  return drawEvents(beginSeason(s, rng), rng);
}
