import { Application, Container } from 'pixi.js';
import { useEffect, useRef } from 'react';
import { pointInPolygon, regionById, REGIONS } from '../../engine/map';
import type { GameState } from '../../engine/types';
import { centerOn, clampCamera, isTap, screenToWorld, zoomAt, type Camera } from './camera';
import { animateDynamic, drawDynamic, drawTerrain } from './layers';

interface Props {
  state: GameState;
  selected: string | null;
  path: string[] | null;
  onSelect(id: string): void;
}

/** Карта степи на PixiJS: перетаскивание, колесо и щипок — камера; нажатие — выбор области. */
export function MapView({ state, selected, path, onSelect }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ state, selected, path, onSelect });
  live.current = { state, selected, path, onSelect };
  const api = useRef<{ redrawTerrain(): void } | null>(null);

  useEffect(() => {
    const el = host.current!;
    const app = new Application();
    let destroyed = false;
    let cam: Camera = { x: 0, y: 0, zoom: 1 };
    const world = new Container();
    const terrain = new Container();
    const dynamic = new Container();
    world.addChild(terrain, dynamic);

    const view = () => ({ w: el.clientWidth, h: el.clientHeight });
    const apply = () => {
      cam = clampCamera(cam, view());
      world.position.set(cam.x, cam.y);
      world.scale.set(cam.zoom);
    };

    app
      .init({ resizeTo: el, background: 0xf3ecdd, antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1) })
      .then(() => {
        if (destroyed) return app.destroy(true);
        el.appendChild(app.canvas);
        app.stage.addChild(world);
        const home = regionById(live.current.state.regionId);
        cam = centerOn(home, Math.max(1, view().h / 700), view());
        apply();
        drawTerrain(terrain, live.current.state);
        api.current = { redrawTerrain: () => drawTerrain(terrain, live.current.state) };
        app.ticker.add(() => {
          drawDynamic(dynamic, live.current.state, { selected: live.current.selected, path: live.current.path });
          animateDynamic(dynamic, performance.now());
        });
        app.renderer.on('resize', apply);
      });

    // ввод: перетаскивание, щипок, колесо, нажатие
    const pointers = new Map<number, { x: number; y: number }>();
    let down: { x: number; y: number; t: number } | null = null;
    let pinch: number | null = null;
    const local = (e: PointerEvent | WheelEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, local(e));
      down = pointers.size === 1 ? { ...local(e), t: performance.now() } : null;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 1) {
        cam = { ...cam, x: cam.x + p.x - prev.x, y: cam.y + p.y - prev.y };
        apply();
      } else if (pointers.size === 2 && pinch) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        cam = zoomAt(cam, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d / pinch, view());
        pinch = d;
        apply();
      }
    };
    const onUp = (e: PointerEvent) => {
      const p = local(e);
      if (down && pointers.size === 1 && isTap(down, { ...p, t: performance.now() })) {
        const w = screenToWorld(cam, p);
        const r = REGIONS.find((reg) => pointInPolygon([w.x, w.y], reg.polygon));
        if (r) live.current.onSelect(r.id);
      }
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      down = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cam = zoomAt(cam, local(e), e.deltaY < 0 ? 1.12 : 1 / 1.12, view());
      apply();
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      destroyed = true;
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      api.current = null;
      if (app.renderer) app.destroy(true, { children: true });
    };
  }, []);

  // местность меняется только со сменой сезона и тяжести года
  useEffect(() => {
    api.current?.redrawTerrain();
  }, [state.season, state.weather.severity]);

  return <div className="map-host" ref={host} aria-label="Карта степи" role="application" />;
}
