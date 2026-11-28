import { expect, test } from 'vitest';
import type { Effect } from '../engine/events';
import { SEASONS, SPECIES } from '../engine/types';
import { EVENTS } from './events';

test('колода: ≥ 30 карточек, id уникальны, тексты непустые, 2–3 выбора, есть бесплатный', () => {
  expect(EVENTS.length).toBeGreaterThanOrEqual(30);
  expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
  for (const e of EVENTS) {
    expect(e.title.trim() && e.text.trim(), e.id).toBeTruthy();
    expect(e.choices.length, e.id).toBeGreaterThanOrEqual(2);
    expect(e.choices.length, e.id).toBeLessThanOrEqual(3);
    expect(e.choices.some((c) => !c.cost), e.id).toBe(true);
    expect(e.weight, e.id).toBeGreaterThan(0);
    for (const c of e.choices) expect(c.label.trim() && c.result.trim(), e.id).toBeTruthy();
  }
});

test('эффекты корректны', () => {
  const check = (eff: Effect, id: string) => {
    if (eff.type === 'herd' || eff.type === 'herdPct') expect(SPECIES, id).toContain(eff.species);
    if (eff.type === 'herd') expect(Number.isInteger(eff.delta), id).toBe(true);
    if (eff.type === 'herdPct') expect(Math.abs(eff.pct), id).toBeLessThanOrEqual(1);
    if (eff.type === 'stock') expect(['hay', 'food', 'wool', 'felt'], id).toContain(eff.key);
    if (eff.type === 'chance') {
      expect(eff.p > 0 && eff.p < 1, id).toBe(true);
      [...eff.then, ...eff.else].forEach((x) => check(x, id));
    }
  };
  for (const e of EVENTS) for (const c of e.choices) {
    c.effects.forEach((x) => check(x, e.id));
    for (const [k, v] of Object.entries(c.cost ?? {})) {
      expect(SPECIES, e.id).toContain(k);
      expect(Number.isInteger(v) && v! > 0, e.id).toBe(true);
    }
  }
});

test('в каждом сезоне и каждой фазе есть хотя бы 3 подходящие карточки', () => {
  for (const season of SEASONS) for (const phase of ['malai', 'own'] as const) {
    const n = EVENTS.filter((e) => (!e.when.seasons || e.when.seasons.includes(season)) && (!e.when.phases || e.when.phases.includes(phase))).length;
    expect(n, `${season}/${phase}`).toBeGreaterThanOrEqual(3);
  }
});
