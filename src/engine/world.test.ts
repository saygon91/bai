import { expect, test } from 'vitest';
import { RIVERS } from '../content/map';
import { SIGNS } from '../content/signs';
import { pointInPolygon, REGIONS, regionById } from './map';
import { generateWorld } from './world';

const passable = REGIONS.filter((r) => r.passable);

test('одинаковый сид — одинаковый мир, разные сиды — разные', () => {
  expect(generateWorld(1)).toEqual(generateWorld(1));
  expect(generateWorld(1)).not.toEqual(generateWorld(2));
});

test('у каждой проходимой области есть свойства и 1–3 известных признака', () => {
  const w = generateWorld(5);
  for (const r of passable) {
    const h = w.regions[r.id];
    expect(h).toBeDefined();
    expect(h.groundwater).toBeGreaterThanOrEqual(0);
    expect(h.groundwater).toBeLessThanOrEqual(1);
    const signs = w.signs[r.id];
    expect(signs.length).toBeGreaterThanOrEqual(1);
    expect(signs.length).toBeLessThanOrEqual(3);
    for (const id of signs) expect(SIGNS.some((s) => s.id === id)).toBe(true);
  }
});

test('трава зависит от местности и сезона', () => {
  let flood = 0, sand = 0, passSummer = 0, passWinter = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const w = generateWorld(seed);
    for (const r of passable) {
      const g = w.regions[r.id].grass;
      if (r.terrain === 'floodplain') flood += g.summer;
      if (r.terrain === 'sand') sand += g.summer;
      if (r.terrain === 'mountain') {
        passSummer += g.summer;
        passWinter += g.winter;
      }
    }
  }
  expect(flood / passable.filter((r) => r.terrain === 'floodplain').length).toBeGreaterThan(sand / passable.filter((r) => r.terrain === 'sand').length);
  expect(passSummer).toBeGreaterThan(passWinter);
});

test('области, через которые течёт Сырдарья, у реки', () => {
  const w = generateWorld(3);
  const syr = RIVERS.find((r) => r.id === 'syrdarya')!.points;
  for (const p of syr) {
    const r = REGIONS.find((x) => pointInPolygon(p, x.polygon));
    if (r && r.passable) expect(w.regions[r.id].water).toBe('river');
  }
});

test('камыш в низине честен, но неточен', () => {
  const values: number[] = [];
  for (let seed = 1; seed <= 300; seed++) {
    const w = generateWorld(seed);
    for (const r of passable) if (w.signs[r.id].includes('reeds')) values.push(w.regions[r.id].groundwater);
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  expect(mean).toBeGreaterThanOrEqual(0.6);
  expect(values.filter((v) => v < 0.4).length).toBeGreaterThan(0);
});

test('волчьи следы чаще у логова', () => {
  let near = 0, nearTotal = 0, far = 0, farTotal = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const w = generateWorld(seed);
    const dens = passable.filter((r) => w.regions[r.id].wolfDen).map((r) => r.id);
    for (const r of passable) {
      const isNear = dens.includes(r.id) || regionById(r.id).neighbors.some((n) => dens.includes(n));
      const has = w.signs[r.id].includes('tracks');
      if (isNear) { nearTotal++; if (has) near++; } else { farTotal++; if (has) far++; }
    }
  }
  expect(near / nearTotal).toBeGreaterThan((far / farTotal) * 2);
});

test('логов 3–6 на мир', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const w = generateWorld(seed);
    const n = Object.values(w.regions).filter((h) => h.wolfDen).length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(6);
  }
});

test('признаки ошибаются: ни один не появляется с вероятностью выше 0.85', () => {
  const h = { grass: { spring: 2000, summer: 2000, autumn: 2000, winter: 2000 }, water: 'spring' as const, groundwater: 1, wolfDen: true };
  for (const s of SIGNS) expect(s.when(h, 'floodplain', { denNear: true })).toBeLessThanOrEqual(0.85);
  expect(SIGNS.length).toBeGreaterThanOrEqual(10);
});
