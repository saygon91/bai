import { MAP_H, MAP_W } from '../../content/map';

/** Камера: сдвиг мирового слоя (в пикселях экрана) и масштаб. */
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}
export interface View {
  w: number;
  h: number;
}

export const MAX_ZOOM = 2.5;

/** Наименьший масштаб, при котором карта закрывает весь экран. */
export function minZoom(view: View): number {
  return Math.max(view.w / MAP_W, view.h / MAP_H);
}

export function clampCamera(c: Camera, view: View): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(view), c.zoom));
  const x = Math.min(0, Math.max(view.w - MAP_W * zoom, c.x));
  const y = Math.min(0, Math.max(view.h - MAP_H * zoom, c.y));
  return { x, y, zoom };
}

export function screenToWorld(c: Camera, p: { x: number; y: number }): { x: number; y: number } {
  return { x: (p.x - c.x) / c.zoom, y: (p.y - c.y) / c.zoom };
}

/** Масштаб вокруг точки экрана: точка под пальцем/курсором остаётся на месте. */
export function zoomAt(c: Camera, p: { x: number; y: number }, factor: number, view: View): Camera {
  const w = screenToWorld(c, p);
  const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(view), c.zoom * factor));
  return clampCamera({ zoom, x: p.x - w.x * zoom, y: p.y - w.y * zoom }, view);
}

/** Камера с аулом в центре экрана. */
export function centerOn(p: { x: number; y: number }, zoom: number, view: View): Camera {
  return clampCamera({ zoom, x: view.w / 2 - p.x * zoom, y: view.h / 2 - p.y * zoom }, view);
}

export function isTap(down: { x: number; y: number; t: number }, up: { x: number; y: number; t: number }): boolean {
  return Math.hypot(up.x - down.x, up.y - down.y) < 8 && up.t - down.t < 350;
}
