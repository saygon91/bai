import { expect, test } from 'vitest';
import { LANDMARKS, RIVERS } from '../content/map';
import { REGIONS, regionById, stepsBetween, within } from './map';

function riverYAt(id: string, x: number): number {
  const pts = RIVERS.find((r) => r.id === id)!.points;
  const sorted = [...pts].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < sorted.length - 1; i++) {
    const [x1, y1] = sorted[i];
    const [x2, y2] = sorted[i + 1];
    if (x >= x1 && x <= x2) return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1 || 1);
  }
  return x < sorted[0][0] ? sorted[0][1] : sorted[sorted.length - 1][1];
}

const L = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));

test('областей 35–45, id уникальны', () => {
  expect(REGIONS.length).toBeGreaterThanOrEqual(35);
  expect(REGIONS.length).toBeLessThanOrEqual(45);
  expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
});

test('у каждой области многоугольник', () => {
  for (const r of REGIONS) expect(r.polygon.length).toBeGreaterThanOrEqual(3);
});

test('соседство симметрично, у каждой проходимой есть проходимый сосед', () => {
  for (const a of REGIONS) {
    for (const b of a.neighbors) expect(regionById(b).neighbors).toContain(a.id);
    if (a.passable) expect(a.neighbors.some((n) => regionById(n).passable)).toBe(true);
  }
});

test('горы непроходимы, кроме перевалов', () => {
  for (const r of REGIONS) expect(r.passable).toBe(r.terrain !== 'mountain' || !!r.pass);
});

test('все проходимые области связаны', () => {
  const p = REGIONS.filter((r) => r.passable);
  for (const r of p) expect(stepsBetween(p[0].id, r.id)).toBeLessThan(Infinity);
});

test('пути: до соседа 1 шаг, в непроходимую — нельзя, within без самой области', () => {
  const a = REGIONS.find((r) => r.passable)!;
  const n = a.neighbors.find((id) => regionById(id).passable)!;
  expect(stepsBetween(a.id, a.id)).toBe(0);
  expect(stepsBetween(a.id, n)).toBe(1);
  const mountain = REGIONS.find((r) => !r.passable)!;
  expect(stepsBetween(a.id, mountain.id)).toBe(Infinity);
  const w = within(a.id, 1);
  expect(w).toContain(n);
  expect(w).not.toContain(a.id);
  expect(w.every((id) => regionById(id).passable)).toBe(true);
});

test('география: Каратау севернее Туркестана, Сырдарья южнее, Тянь-Шань юго-восточнее Сайрама, Қызылқұм южнее реки', () => {
  // хребет Каратау — к северу и северо-востоку от Туркестана, вытянут с ЮВ на СЗ
  expect(L.karatau.y).toBeLessThan(L.turkestan.y);
  expect(riverYAt('syrdarya', L.turkestan.x)).toBeGreaterThan(L.turkestan.y);
  expect(L.talas_alatau.x).toBeGreaterThan(L.sairam.x);
  expect(L.talas_alatau.y).toBeGreaterThan(L.sairam.y - 1);
  expect(L.kyzylkum.y).toBeGreaterThan(riverYAt('syrdarya', L.kyzylkum.x));
});

test('Каратау вытянут с юго-востока на северо-запад', () => {
  const ridge = REGIONS.filter((r) => r.range === 'karatau').sort((a, b) => a.x - b.x);
  expect(ridge.length).toBeGreaterThanOrEqual(5);
  expect(ridge[0].y).toBeLessThan(ridge[ridge.length - 1].y); // западный конец севернее восточного
  expect(ridge.filter((r) => r.pass).length).toBeGreaterThanOrEqual(2);
});

test('Сырдарья течёт с юго-востока на северо-запад', () => {
  const pts = RIVERS.find((r) => r.id === 'syrdarya')!.points;
  const [first, last] = [pts[0], pts[pts.length - 1]];
  expect(first[0]).toBeGreaterThan(last[0]);
  expect(first[1]).toBeGreaterThan(last[1]);
});

test('города лежат в областях с city', () => {
  for (const c of ['turkestan', 'sairam', 'otyrar', 'sauran']) expect(REGIONS.some((r) => r.city === c)).toBe(true);
});
