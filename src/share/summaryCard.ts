import { MILESTONES } from '../content/milestones';
import { originById } from '../content/origins';
import { ruName } from '../content/rus';
import type { LifeRecord } from '../engine/life';

function years(n: number): string {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} год`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} года`;
  return `${n} лет`;
}

export function lifeLines(r: LifeRecord, ru: string): { headline: string; lines: string[] } {
  const who = `${r.name} из рода ${ruName(ru)}`;
  const headline = {
    retired: `${who} передал шаңырақ детям в ${years(r.age)}`,
    old_age: `${who} прожил ${years(r.age)} и ушёл в почёте`,
    ruin: `${who}: степь дважды отняла всё — жизнь оборвалась в ${years(r.age)}`,
  }[r.outcome];
  const titles = r.milestones.map((id) => MILESTONES.find((m) => m.id === id)?.title).filter(Boolean) as string[];
  return {
    headline,
    lines: [`Начал: ${originById(r.origin).title.toLowerCase()}`, `Самое большое стадо: ${r.peakValue} в пересчёте на овец`, ...titles.slice(-6)],
  };
}

const W = 1080, H = 1350;
const C = { wool: '#f3e8d4', paper: '#fbf6ec', indigo: '#1f2b4d', madder: '#a3271f', ochre: '#c8922e' };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      out.push(line);
      line = word;
    } else line = test;
  }
  if (line) out.push(line);
  return out;
}

function ornamentRow(ctx: CanvasRenderingContext2D, y: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let x = 60; x < W - 60; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 26);
    ctx.bezierCurveTo(x + 4, y + 8, x + 22, y + 4, x + 27, y + 15);
    ctx.bezierCurveTo(x + 30, y + 22, x + 20, y + 25, x + 19, y + 19);
    ctx.moveTo(x + 60, y + 26);
    ctx.bezierCurveTo(x + 60, y + 8, x + 42, y + 4, x + 37, y + 15);
    ctx.bezierCurveTo(x + 34, y + 22, x + 44, y + 25, x + 45, y + 19);
    ctx.moveTo(x + 27, y + 15);
    ctx.quadraticCurveTo(x + 32, y + 27, x + 37, y + 15);
    ctx.stroke();
  }
}

export async function renderSummaryCard(card: { title: string; headline: string; lines: string[] }): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const { headline, lines } = card;

  ctx.fillStyle = C.wool;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.paper;
  ctx.fillRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = C.madder;
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ornamentRow(ctx, 80, C.madder);
  ornamentRow(ctx, H - 120, C.madder);

  ctx.fillStyle = C.madder;
  ctx.textAlign = 'center';
  let size = 120;
  do ctx.font = `${size}px Prata, Georgia, serif`;
  while (ctx.measureText(card.title).width > W - 200 && (size -= 6) > 40);
  ctx.fillText(card.title, W / 2, 270);

  ctx.fillStyle = C.indigo;
  ctx.font = '54px Prata, Georgia, serif';
  let y = 380;
  for (const l of wrap(ctx, headline, W - 200)) {
    ctx.fillText(l, W / 2, y);
    y += 70;
  }

  ctx.textAlign = 'left';
  ctx.font = '40px Onest, system-ui, sans-serif';
  y += 40;
  for (const line of lines.slice(0, 8)) {
    for (const l of wrap(ctx, line, W - 240)) {
      ctx.fillStyle = C.ochre;
      ctx.fillRect(120, y - 22, 12, 12);
      ctx.fillStyle = C.indigo;
      ctx.fillText(l, 150, y);
      y += 58;
    }
    y += 6;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = C.madder;
  ctx.font = '600 40px Onest, system-ui, sans-serif';
  ctx.fillText('bai.saygon.dev', W / 2, H - 160);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'));
}

export async function shareSummary(blob: Blob, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], 'bai-itog.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'shared'; // пользователь закрыл меню — не ошибка
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bai-itog.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
