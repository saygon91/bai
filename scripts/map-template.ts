/** Шаблон карты для ChatGPT: области, реки, хребты, города — SVG 1600×1000. Затем `pnpm map-template` делает PNG. */
import { writeFileSync } from 'node:fs';
import { LANDMARKS, MAP_H, MAP_W, RIVERS } from '../src/content/map';
import { REGIONS } from '../src/engine/map';

const fill = { steppe: '#d9c48a', foothill: '#b8b07a', floodplain: '#a9b97a', sand: '#ecd9a6', saltflat: '#eeeadc', mountain: '#8e8778' } as const;
const names: Record<string, string> = { turkestan: 'Туркестан', sairam: 'Сайрам', otyrar: 'Отырар', sauran: 'Сауран', karatau: 'хребет Қаратау', talas_alatau: 'Талас Алатауы', kyzylkum: 'пески Қызылқұм' };
const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}">
<rect width="100%" height="100%" fill="#f3ecdd"/>
${REGIONS.map((r) => `<polygon points="${poly(r.polygon)}" fill="${fill[r.terrain]}" stroke="#5a4a32" stroke-width="1.5" stroke-opacity="0.5"/>`).join('\n')}
${RIVERS.map((r) => `<polyline points="${poly(r.points)}" fill="none" stroke="#3f6f9a" stroke-width="${r.id === 'syrdarya' ? 10 : 6}" stroke-linecap="round"/>`).join('\n')}
${LANDMARKS.map((l) => `<text x="${l.x}" y="${l.y}" font-family="Georgia" font-size="26" text-anchor="middle" fill="#222">${names[l.id]}</text>`).join('\n')}
<text x="40" y="60" font-family="Georgia" font-size="22" fill="#222">С ↑ (север наверху)</text>
</svg>`;
writeFileSync('docs/art/map-template.svg', svg);
console.log('docs/art/map-template.svg');
