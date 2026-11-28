import { useId } from 'react';
import type { Season, Species, YurtLevel } from '../engine/types';

/** Плоские иконки, нарисованные кодом. Цвет — currentColor. */

export function SpeciesIcon({ species, size = 28 }: { species: Species; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 32 32', fill: 'currentColor', 'aria-hidden': true } as const;
  switch (species) {
    case 'sheep':
      return (
        <svg {...common}>
          <circle cx="11" cy="14" r="5" />
          <circle cx="16" cy="12" r="5.5" />
          <circle cx="21" cy="14" r="5" />
          <ellipse cx="16" cy="17" rx="9" ry="5" />
          <ellipse cx="25.5" cy="13" rx="3.2" ry="2.6" />
          <rect x="10" y="20" width="2" height="6" rx="1" />
          <rect x="20" y="20" width="2" height="6" rx="1" />
        </svg>
      );
    case 'horse':
      return (
        <svg {...common}>
          <path d="M7 15c0-3 3-5 7-5h6l3-5 2 1-1 4 4 4-2 2-3-2v4c0 2-1 3-3 3H12c-3 0-5-2-5-4z" />
          <rect x="9" y="20" width="2" height="7" rx="1" />
          <rect x="19" y="20" width="2" height="7" rx="1" />
          <path d="M7 15c-2 1-3 4-3 6l2-1 1-3z" />
        </svg>
      );
    case 'camel':
      return (
        <svg {...common}>
          <path d="M5 18c0-3 2-5 4-5 1-3 3-4 4-4s2 2 3 4c1-2 2-3 3-3s3 2 3 5h2l1-6 2-1 2 2-1 2h-1l-1 7c0 2-2 3-4 3H9c-2 0-4-1-4-4z" />
          <rect x="8" y="21" width="2" height="7" rx="1" />
          <rect x="19" y="21" width="2" height="7" rx="1" />
        </svg>
      );
    case 'cow':
      return (
        <svg {...common}>
          <rect x="6" y="11" width="18" height="10" rx="4" />
          <path d="M23 12l3-1 3 2-1 4-4 1z" />
          <path d="M25 11l1-3M28 12l2-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="8" y="19" width="2" height="7" rx="1" />
          <rect x="19" y="19" width="2" height="7" rx="1" />
        </svg>
      );
  }
}

export function YurtIcon({ level, size = 64 }: { level: YurtLevel; size?: number }) {
  if (level === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <path d="M10 52 L30 16 L36 18 L54 52 Z" fill="var(--ochre)" opacity="0.85" />
        <path d="M30 16 L22 52 M30 16 L40 52" stroke="var(--indigo)" strokeWidth="2" />
        <path d="M26 52 L32 38 L38 52 Z" fill="var(--indigo)" />
      </svg>
    );
  }
  const w = 30 + level * 6;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d={`M${32 - w / 2} 52 V36 Q32 ${18 - level} ${32 + w / 2} 36 V52 Z`} fill={level === 4 ? '#fbf6ec' : 'var(--wool-dark)'} stroke="var(--indigo)" strokeWidth="2" />
      <path d={`M${32 - w / 2} 40 H${32 + w / 2}`} stroke="var(--madder)" strokeWidth="3" />
      <rect x="28" y="40" width="8" height="12" fill="var(--madder)" />
      <circle cx="32" cy={21 - level} r="3" fill="none" stroke="var(--indigo)" strokeWidth="2" />
    </svg>
  );
}

export function SeasonGlyph({ season, size = 18 }: { season: Season; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 20 20', 'aria-hidden': true } as const;
  switch (season) {
    case 'spring':
      return (
        <svg {...common} fill="currentColor">
          <path d="M10 18V9M10 12c-4 0-6-3-6-6 4 0 6 3 6 6zm0-2c0-4 3-6 6-6 0 4-3 6-6 6z" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'summer':
      return (
        <svg {...common} fill="currentColor">
          <circle cx="10" cy="10" r="4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="9.2" y="1" width="1.6" height="3" rx="0.8" transform={`rotate(${a} 10 10)`} />
          ))}
        </svg>
      );
    case 'autumn':
      return (
        <svg {...common} fill="currentColor">
          <path d="M10 2c4 3 6 7 3 12l-3 4-3-4C4 9 6 5 10 2z" />
        </svg>
      );
    case 'winter':
      return (
        <svg {...common} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M10 2v16M3 6l14 8M3 14l14-8" />
        </svg>
      );
  }
}

/** Полоса орнамента қошқар мүйіз (бараньи рога). */
export function Ornament({ className }: { className?: string }) {
  const id = `qoshqar-${useId().replace(/:/g, '')}`;
  return (
    <svg className={className} width="100%" height="14" aria-hidden preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="28" height="14" patternUnits="userSpaceOnUse">
          <path
            d="M2 12 C2 4 10 2 12 7 C13 10 9 11 8.5 8.5 M26 12 C26 4 18 2 16 7 C15 10 19 11 19.5 8.5 M12 7 Q14 12 16 7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="14" fill={`url(#${id})`} />
    </svg>
  );
}
