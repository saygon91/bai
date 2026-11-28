import { expect, test } from 'vitest';
import { MAP_H, MAP_W } from '../../content/map';
import { clampCamera, isTap, minZoom, screenToWorld, zoomAt } from './camera';

const desk = { w: 1280, h: 800 };
const phone = { w: 375, h: 812 };

test('масштаб не меньше «карта закрывает экран» и не больше 2.5', () => {
  expect(clampCamera({ x: 0, y: 0, zoom: 0.1 }, desk).zoom).toBeCloseTo(minZoom(desk));
  expect(clampCamera({ x: 0, y: 0, zoom: 9 }, desk).zoom).toBe(2.5);
  expect(minZoom(phone)).toBeCloseTo(Math.max(phone.w / MAP_W, phone.h / MAP_H));
});

test('карта не уезжает за край', () => {
  const c = clampCamera({ x: 500, y: 500, zoom: 1 }, desk);
  expect(c.x).toBeLessThanOrEqual(0);
  expect(c.y).toBeLessThanOrEqual(0);
  const d = clampCamera({ x: -99999, y: -99999, zoom: 1 }, desk);
  expect(d.x).toBeGreaterThanOrEqual(desk.w - MAP_W);
  expect(d.y).toBeGreaterThanOrEqual(desk.h - MAP_H);
});

test('нажатие — это малый сдвиг за короткое время', () => {
  expect(isTap({ x: 10, y: 10, t: 0 }, { x: 13, y: 12, t: 120 })).toBe(true);
  expect(isTap({ x: 10, y: 10, t: 0 }, { x: 30, y: 10, t: 120 })).toBe(false);
  expect(isTap({ x: 10, y: 10, t: 0 }, { x: 10, y: 10, t: 900 })).toBe(false);
});

test('экранные координаты в мировые и масштаб вокруг точки', () => {
  const c = { x: -100, y: -50, zoom: 2 };
  expect(screenToWorld(c, { x: 100, y: 50 })).toEqual({ x: 100, y: 50 });
  const z = zoomAt(c, { x: 300, y: 200 }, 1.2, { w: 800, h: 500 });
  const before = screenToWorld(c, { x: 300, y: 200 });
  const after = screenToWorld(z, { x: 300, y: 200 });
  expect(after.x).toBeCloseTo(before.x);
  expect(after.y).toBeCloseTo(before.y);
});
