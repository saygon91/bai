import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import { LANDMARKS, RIVERS, type Terrain } from '../../content/map';
import { SIGNS } from '../../content/signs';
import { visibleWolves, wolfTracks } from '../../engine/animals';
import { regionClimate } from '../../engine/climate';
import { regionById, REGIONS, type Region } from '../../engine/map';
import type { GameState } from '../../engine/types';

/** Временная графика карты. Подложку-картинку подключить сюда: background = Sprite.from('/art/map-<season>.webp'). */
export const background: Sprite | null = null;

const TERRAIN_DRY: Record<Terrain, number> = {
  steppe: 0xc9b277,
  foothill: 0xa99a6a,
  floodplain: 0x9fa76a,
  sand: 0xe2c98f,
  saltflat: 0xe6e0cf,
  mountain: 0x8e8778,
};
const GREEN = 0x7f9f4a;
const SNOW = 0xf6f4ee;
const FOG = 0xf3ecdd;

function mix(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const k = Math.max(0, Math.min(1, t));
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k);
}

const flat = (r: Region) => r.polygon.flat();
const center = (r: Region) => ({ x: r.x, y: r.y });

export function regionColor(state: GameState, r: Region): number {
  const c = regionClimate(state, r.id);
  const green = r.terrain === 'mountain' || r.terrain === 'saltflat' ? c.green * 0.4 : c.green;
  return mix(mix(TERRAIN_DRY[r.terrain], GREEN, green * 0.8), SNOW, c.snow * 0.9);
}

/** Местность, границы, реки, подписи — перерисовывается при смене сезона. */
export function drawTerrain(layer: Container, state: GameState): void {
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const g = new Graphics();
  for (const r of REGIONS) {
    g.poly(flat(r)).fill({ color: regionColor(state, r) });
    if (r.terrain === 'mountain') {
      // гребни гор
      for (let i = -1; i <= 1; i++) {
        const x = r.x + i * 22, y = r.y + (i === 0 ? -6 : 4);
        g.poly([x - 16, y + 12, x, y - 12, x + 16, y + 12]).fill({ color: r.pass ? 0x9b9282 : 0x6f685d });
        g.poly([x - 5, y - 4, x, y - 12, x + 5, y - 4]).fill({ color: SNOW });
      }
    }
  }
  for (const r of REGIONS) g.poly(flat(r)).stroke({ width: 1.2, color: 0x5a4a32, alpha: 0.28 });
  for (const river of RIVERS) {
    g.moveTo(river.points[0][0], river.points[0][1]);
    for (const [x, y] of river.points.slice(1)) g.lineTo(x, y);
    g.stroke({ width: river.id === 'syrdarya' ? 9 : 5, color: 0x4f78a8, cap: 'round', join: 'round' });
  }
  layer.addChild(g);
  for (const l of LANDMARKS) {
    const city = ['turkestan', 'sairam', 'otyrar', 'sauran'].includes(l.id);
    const name = { turkestan: 'Туркестан', sairam: 'Сайрам', otyrar: 'Отырар', sauran: 'Сауран', karatau: 'Қаратау', talas_alatau: 'Талас Алатауы', kyzylkum: 'Қызылқұм' }[l.id];
    if (city) {
      const c = new Graphics().rect(l.x - 9, l.y - 9, 18, 14).fill({ color: 0xb9925b }).stroke({ width: 1.5, color: 0x4a3a24 });
      c.poly([l.x - 11, l.y - 9, l.x, l.y - 19, l.x + 11, l.y - 9]).fill({ color: 0x3f6f9a });
      layer.addChild(c);
    }
    const t = new Text({
      text: name,
      style: { fontFamily: 'Prata, Georgia, serif', fontSize: city ? 20 : 26, fill: city ? 0x2a2a35 : 0x3b3326, fontStyle: city ? 'normal' : 'italic', stroke: { color: 0xfbf6ec, width: 4 } },
    });
    t.anchor.set(0.5, 1);
    t.position.set(l.x, l.y - (city ? 22 : 30));
    t.alpha = city ? 1 : 0.75;
    layer.addChild(t);
  }
}

function signGlyph(g: Graphics, icon: (typeof SIGNS)[number]['icon'], x: number, y: number): void {
  g.circle(x, y, 11).fill({ color: 0xfbf6ec, alpha: 0.92 }).stroke({ width: 1, color: 0x5a4a32, alpha: 0.5 });
  switch (icon) {
    case 'grass':
      for (const dx of [-4, 0, 4]) g.moveTo(x + dx, y + 6).lineTo(x + dx * 1.4, y - 5);
      g.stroke({ width: 2, color: 0x5f7f2e });
      break;
    case 'water':
      g.poly([x, y - 7, x + 5, y + 2, x, y + 6, x - 5, y + 2]).fill({ color: 0x3f6f9a });
      break;
    case 'wolf':
      g.circle(x, y + 2, 3).fill({ color: 0x3a3530 });
      for (const [dx, dy] of [[-5, -3], [-2, -6], [2, -6], [5, -3]]) g.circle(x + dx, y + dy, 1.6).fill({ color: 0x3a3530 });
      break;
    case 'bird':
      g.moveTo(x - 7, y - 1).quadraticCurveTo(x - 3, y - 6, x, y).quadraticCurveTo(x + 3, y - 6, x + 7, y - 1).stroke({ width: 2, color: 0x3a3530 });
      break;
    case 'salt':
      g.poly([x, y - 6, x + 6, y, x, y + 6, x - 6, y]).fill({ color: 0xffffff }).stroke({ width: 1.2, color: 0x9a9a9a });
      break;
  }
}

function yurt(g: Graphics, x: number, y: number, s: number, body: number, band: number): void {
  g.ellipse(x, y + 10 * s, 20 * s, 5 * s).fill({ color: 0x000000, alpha: 0.18 });
  g.poly([x - 16 * s, y + 9 * s, x - 16 * s, y - 2 * s, x - 9 * s, y - 12 * s, x + 9 * s, y - 12 * s, x + 16 * s, y - 2 * s, x + 16 * s, y + 9 * s]).fill({ color: body }).stroke({ width: 1.5, color: 0x2b2b33 });
  g.rect(x - 16 * s, y - 2 * s, 32 * s, 3 * s).fill({ color: band });
  g.rect(x - 3 * s, y + 1 * s, 6 * s, 8 * s).fill({ color: band });
  g.circle(x, y - 13 * s, 2.5 * s).stroke({ width: 1.2, color: 0x2b2b33 });
}

/** Подвижные объекты: признаки, следы, звери, аулы, путь, туман, выделение. */
function dynamicKey(state: GameState, p: { selected: string | null; path: string[] | null }): string {
  return JSON.stringify([state.turn, state.regionId, state.masterRegion, state.qystauRegion, state.yurt, state.herd.sheep, state.herd.horse, state.berkutchi, state.revealed.length, state.wolves.map((w) => w.regionId), state.saiga?.regionId, p.selected, p.path]);
}

/**
 * Подвижные объекты: признаки, следы, звери, аулы, путь, туман, выделение.
 * Перестраиваются только при изменении состояния; каждый кадр — лишь animateDynamic.
 */
export function drawDynamic(layer: Container, state: GameState, p: { selected: string | null; path: string[] | null }): void {
  const key = dynamicKey(state, p);
  if (layer.label === key) return;
  layer.label = key;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const g = new Graphics();
  const rings = new Graphics();
  rings.label = 'rings';
  const clouds = new Graphics();
  clouds.label = 'clouds';
  const time = 0;
  const revealed = new Set(state.revealed);

  // признаки в открытых областях
  for (const id of revealed) {
    const r = regionById(id);
    if (!r.passable || id === state.regionId) continue;
    const signs = state.world.signs[id] ?? [];
    signs.forEach((sid, i) => {
      const sign = SIGNS.find((s) => s.id === sid);
      if (sign) signGlyph(g, sign.icon, r.x - (signs.length - 1) * 13 + i * 26, r.y + 26);
    });
  }
  // волчьи следы и видимые стаи
  for (const id of wolfTracks(state)) {
    if (!revealed.has(id)) continue;
    const r = regionById(id);
    for (let k = 0; k < 3; k++) g.circle(r.x - 30 + k * 9, r.y - 22 + (k % 2) * 5, 2).fill({ color: 0x3a3530, alpha: 0.45 });
  }
  for (const id of visibleWolves(state)) {
    const r = regionById(id);
    const x = r.x + 26, y = r.y - 18;
    g.ellipse(x, y, 13, 6).fill({ color: 0x3a3530 });
    g.poly([x + 10, y - 3, x + 19, y - 9, x + 17, y + 2]).fill({ color: 0x3a3530 });
    rings.circle(x + 18, y - 4, 25).stroke({ width: 2, color: 0xa3271f, alpha: 0.5 });
  }
  // сайгаки
  if (state.saiga && revealed.has(state.saiga.regionId)) {
    const r = regionById(state.saiga.regionId);
    for (let k = 0; k < 6; k++) g.ellipse(r.x - 20 + (k % 3) * 14, r.y + 6 + Math.floor(k / 3) * 9, 5, 3).fill({ color: 0xb5895a });
  }
  // аул бая Есіма
  if (state.masterRegion !== state.regionId) {
    const m = regionById(state.masterRegion);
    if (revealed.has(m.id)) yurt(g, m.x - 20, m.y - 8, 0.8, 0xe9e4d6, 0x3f6f9a);
  }
  // путь кочёвки
  if (p.path && p.path.length > 1) {
    const pts = p.path.map((id) => center(regionById(id)));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const n = Math.max(1, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 14));
      for (let k = 0; k < n; k += 2) g.moveTo(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n).lineTo(a.x + ((b.x - a.x) * (k + 1)) / n, a.y + ((b.y - a.y) * (k + 1)) / n);
    }
    g.stroke({ width: 4, color: 0xa3271f, cap: 'round' });
  }
  // свой аул: стадо, юрта, свечение, дымок
  const home = regionById(state.regionId);
  const flock = Math.min(14, Math.ceil(Math.log2(1 + state.herd.sheep)));
  for (let k = 0; k < flock; k++) g.ellipse(home.x + 24 + (k % 5) * 8, home.y + 14 + Math.floor(k / 5) * 7, 4, 3).fill({ color: 0xfbf6ec }).stroke({ width: 0.8, color: 0x6b5b45 });
  const horses = Math.min(6, state.herd.horse);
  for (let k = 0; k < horses; k++) g.ellipse(home.x - 34 - (k % 3) * 10, home.y + 14 + Math.floor(k / 3) * 8, 5, 3).fill({ color: 0x6b4a2e });
  const glow = new Graphics().circle(0, 0, 30).stroke({ width: 3, color: 0xe0a63e, alpha: 0.8 });
  glow.label = 'glow';
  glow.position.set(home.x, home.y);
  yurt(g, home.x, home.y, state.yurt === 0 ? 0.8 : 1 + state.yurt * 0.08, 0xfbf6ec, 0xa3271f);
  const smoke = new Container();
  smoke.label = 'smoke';
  smoke.position.set(home.x, home.y);
  for (let k = 0; k < 3; k++) smoke.addChild(new Graphics().circle(0, 0, 5).fill({ color: 0xffffff }));
  // қыстау
  if (state.qystauRegion && state.qystauRegion !== state.regionId) {
    const q = regionById(state.qystauRegion);
    g.rect(q.x - 10, q.y - 6, 20, 12).fill({ color: 0x8a6a45 }).stroke({ width: 1.5, color: 0x3b2b1a });
  }
  // туман
  for (const r of REGIONS) {
    if (revealed.has(r.id)) continue;
    g.poly(flat(r)).fill({ color: FOG, alpha: 0.94 });
    for (let k = 0; k < 3; k++) clouds.circle(r.x - 25 + k * 25 + Math.sin(r.x * 0.01 + k + time) * 8, r.y + (k % 2) * 10, 24).fill({ color: 0xffffff, alpha: 0.55 });
  }
  // выделение
  if (p.selected) g.poly(flat(regionById(p.selected))).stroke({ width: 4, color: 0xe0a63e });
  layer.addChild(g, clouds, rings, glow, smoke);
}

/** Анимация без пересоздания объектов: свечение аула, дымок, пульс стай, дрейф облаков тумана. */
export function animateDynamic(layer: Container, time: number): void {
  const glow = layer.getChildByLabel('glow');
  if (glow) glow.scale.set(1 + 0.1 * Math.sin(time / 300));
  const rings = layer.getChildByLabel('rings');
  if (rings) rings.alpha = 0.6 + 0.4 * Math.sin(time / 400);
  const clouds = layer.getChildByLabel('clouds');
  if (clouds) clouds.x = Math.sin(time / 4000) * 6;
  const smoke = layer.getChildByLabel('smoke');
  smoke?.children.forEach((c, k) => {
    const t = (time / 1600 + k / 3) % 1;
    c.position.set(4 + t * 10, -20 - t * 26);
    c.scale.set(0.6 + t);
    c.alpha = 0.5 * (1 - t);
  });
}
