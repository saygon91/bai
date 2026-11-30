import type { ReactNode } from 'react';
import { herdInfo, jobs, raidChance, season, type Obj, type State } from './sim';
import { hasBet, pathLevel } from './paths';

const SKY: [string, string][] = [
  ['#bcd9e2', '#f1ead9'],
  ['#e9d7a1', '#f7edd2'],
  ['#e4bf92', '#f3e3c7'],
  ['#d9e1ea', '#f6f6f2'],
];
const GROUND = ['#9db45a', '#c3b062', '#b48f50', '#eceeec'];
const FAR = ['#8fa37a', '#a99f72', '#9a8463', '#c9d0d6'];
const HILL = ['#8aa553', '#b3a25a', '#a6834a', '#dfe3e6'];

/** мелочи степи по сезонам: тюльпаны, ковыль, сухая трава, сугробы */
const DECOR: [number, number][] = [
  [30, 330], [190, 360], [300, 300], [350, 430], [470, 268], [160, 420], [620, 290], [760, 440], [240, 400], [20, 410], [410, 280], [700, 330],
];
function Decor({ se, x, y, i }: { se: number; x: number; y: number; i: number }) {
  if (se === 0)
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M0 0 v-8 M5 0 v-6" stroke="#4d7a2a" strokeWidth="1.3" />
        <path d="M-3 -8 q3 -6 6 0 z" fill={i % 3 ? '#d23a2a' : '#e8b62e'} />
        <path d="M2.5 -6 q2.5 -5 5 0 z" fill="#d23a2a" />
      </g>
    );
  if (se === 1)
    return <path d={`M${x} ${y} q2 -14 10 -18 M${x + 4} ${y} q1 -10 -6 -16`} stroke="#eae3c8" strokeWidth="1.4" fill="none" opacity=".9" className="p3-grass" />;
  if (se === 2)
    return <path d={`M${x} ${y} l-3 -8 M${x} ${y} l1 -10 M${x} ${y} l4 -7`} stroke="#7a5a2e" strokeWidth="1.3" />;
  return <ellipse cx={x} cy={y} rx={14 + (i % 3) * 6} ry="3.5" fill="#fff" opacity=".9" />;
}

/** где стоит человек, занятый делом, и подпись над ним */
export const SPOT: Record<string, { x: number; y: number; tag: string }> = {
  shear: { x: 640, y: 398, tag: 'стрижка' },
  jailau: { x: 760, y: 236, tag: 'на жайляу' },
  hay: { x: 128, y: 296, tag: 'сенокос' },
  guard: { x: 772, y: 412, tag: 'дозор' },
  hunt: { x: 40, y: 250, tag: 'охота' },
  work: { x: 330, y: 246, tag: 'у Есіма' },
  yurt: { x: 300, y: 330, tag: 'ставит юрту' },
  qora: { x: 580, y: 300, tag: 'строит кору' },
  marry: { x: 380, y: 246, tag: 'сватается' },
  bazaar: { x: 640, y: 256, tag: 'на базаре' },
  event: { x: 200, y: 246, tag: 'в пути' },
  koshma: { x: 372, y: 418, tag: 'валяет кошму' },
  up_otara: { x: 545, y: 398, tag: 'берёт барана' },
  up_tabun: { x: 296, y: 322, tag: 'учит табун' },
  up_sauda: { x: 600, y: 262, tag: 'у Әліма' },
  up_ru: { x: 290, y: 372, tag: 'у аксакалов' },
  bet_caravan: { x: 560, y: 262, tag: 'снаряжает караван' },
  bet_zimovye: { x: 160, y: 356, tag: 'на съезд биев' },
  train: { x: 330, y: 304, tag: 'тренирует' },
};
// подъём пути скотом стоит там же, где за серебро
for (const k of Object.keys(SPOT)) if (k.startsWith('up_')) SPOT[`upx_${k.slice(3)}`] = SPOT[k];
export interface Fx { id: number; text: string; x: number; y: number }

function Hot({ obj, sel, badge, onPick, label, children }: { obj: Obj; sel: Obj | null; badge: number; onPick(o: Obj): void; label: string; children: ReactNode }) {
  return (
    <g
      className={`p3-hot${sel === obj ? ' sel' : ''}${badge ? ' has' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => onPick(obj)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(obj)}
    >
      <title>{label}</title>
      {children}
    </g>
  );
}

function Badge({ x, y, n }: { x: number; y: number; n: number }) {
  if (!n) return null;
  return (
    <g className="p3-badge" transform={`translate(${x} ${y})`}>
      <circle r="11" />
      <text y="4.5" textAnchor="middle">{n}</text>
    </g>
  );
}

export function Person({ x, y, k = 1, coat, hat = 'kalpak', face = '#c99a6b' }: { x: number; y: number; k?: number; coat: string; hat?: 'kalpak' | 'scarf' | 'none' | 'saukele'; face?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cy="1" rx="14" ry="3.5" fill="rgba(40,25,10,.22)" />
      {/* сапоги */}
      <path d="M-7 -4 h5 v5 h-6 z M2 -4 h5 l1 5 h-6 z" fill="#2a1d14" />
      {/* шапан */}
      <path d="M-12 -2 L-9 -38 Q0 -45 9 -38 L12 -2 Q0 1 -12 -2 Z" fill={coat} stroke="#2a2218" strokeWidth="1.2" />
      <path d="M-12 -2 L-9 -38 Q-4 -41 -1 -41 L-3 -2 Z" fill="rgba(255,255,255,.08)" />
      <path d="M0 -41 L2 -2" stroke="rgba(0,0,0,.28)" strokeWidth="1.2" />
      <path d="M-9 -38 Q0 -33 9 -38" stroke="#e0a63e" strokeWidth="1.5" fill="none" opacity=".7" />
      {/* руки */}
      <path d="M-9 -36 Q-15 -24 -12 -14" stroke={coat} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M9 -36 Q15 -24 12 -14" stroke={coat} strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="-12" cy="-13" r="2.2" fill={face} />
      <circle cx="12" cy="-13" r="2.2" fill={face} />
      {/* пояс */}
      <rect x="-10" y="-22" width="20" height="3.2" rx="1" fill="#e0a63e" />
      <circle cy="-49" r="8" fill={face} />
      <path d="M-3 -49 h1.6 M2 -49 h1.6" stroke="#2a1d14" strokeWidth="1.3" strokeLinecap="round" />
      {hat === 'kalpak' && (
        <g>
          <path d="M-10 -52 Q0 -70 10 -52 L11 -50 L-11 -50 Z" fill="#f4ead8" stroke="#2a2218" strokeWidth="1" />
          <path d="M-11 -50 L-11 -54 Q-6 -52 -4 -55 M11 -50 L11 -54 Q6 -52 4 -55" stroke="#2a2218" strokeWidth="1" fill="#1f1a16" />
          <circle cy="-66" r="1.6" fill="#a3271f" />
        </g>
      )}
      {hat === 'scarf' && <path d="M-10 -48 Q-10 -61 0 -61 Q10 -61 10 -48 L9 -38 L-9 -38 Z" fill="#fbf6ec" stroke="#2a2218" strokeWidth="1" />}
      {hat === 'saukele' && <path d="M-8 -53 L0 -76 L8 -53 Z" fill="#a3271f" stroke="#e0a63e" strokeWidth="1.5" />}
    </g>
  );
}

/** курдючная овца: чем жирнее отара, тем больше курдюк */
function Sheep({ x, y, grey, fat = 0.5, flip }: { x: number; y: number; grey?: boolean; fat?: number; flip?: boolean }) {
  const wool = grey ? '#cfc6b5' : '#fbf6ec';
  const tail = 3 + fat * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cy="9" rx="10" ry="2.2" fill="rgba(40,25,10,.18)" />
      <path d="M-5 4 v5 M-1 4 v5 M4 4 v5 M7 4 v5" stroke="#3a2a1e" strokeWidth="1.4" />
      <circle cx={-9} cy={1} r={tail} fill={wool} stroke="#8a7a62" strokeWidth="1" />
      <g fill={wool} stroke="#8a7a62" strokeWidth="1">
        <circle cx="-5" cy="-1" r="5" />
        <circle cx="1" cy="-3" r="5.5" />
        <circle cx="5" cy="1" r="4.5" />
        <circle cx="-2" cy="3" r="4.5" />
      </g>
      <path d="M-6 -3 q5 -4 10 0" stroke="rgba(120,100,70,.25)" strokeWidth="1" fill="none" />
      <ellipse cx="10" cy="-2" rx="3.6" ry="3.1" fill="#3a2a1e" />
      <path d="M8 -4 l-3 -2" stroke="#3a2a1e" strokeWidth="2" strokeLinecap="round" />
      <circle cx="11" cy="-3" r=".7" fill="#f4ead8" />
    </g>
  );
}

const HORSE_COAT = ['#7a4a2a', '#5a3a22', '#a0652f', '#3a2a22', '#b9a58a', '#8c5a33'];
function Horse({ x, y, flip, i = 0, blanket }: { x: number; y: number; flip?: boolean; i?: number; blanket?: boolean }) {
  const c = HORSE_COAT[i % HORSE_COAT.length];
  const dark = '#22160e';
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cy="15" rx="15" ry="2.5" fill="rgba(40,25,10,.18)" />
      <path d="M-10 4 L-11 15 M-5 5 L-4 15 M6 5 L5 15 M11 4 L12 15" stroke={c} strokeWidth="3" strokeLinecap="round" />
      <path d="M-11 13 v2 M-4 13 v2 M5 13 v2 M12 13 v2" stroke={dark} strokeWidth="3" />
      <path d="M-15 -1 Q-14 -8 -4 -8 L8 -8 Q15 -8 15 0 Q14 7 4 7 L-8 7 Q-15 6 -15 -1 Z" fill={c} />
      <path d="M9 -6 L17 -19 Q19 -22 22 -20 L26 -14 Q27 -11 24 -11 L19 -12 L14 -2 Z" fill={c} />
      <path d="M10 -8 L17 -20 L19 -22" stroke={dark} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M18 -21 l1 -4 l2 3" fill={c} stroke={dark} strokeWidth=".8" />
      <circle cx="21" cy="-16" r=".9" fill={dark} />
      <path d="M-15 -3 Q-22 0 -20 11" stroke={dark} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {blanket && (
        <g>
          <path d="M-9 -8 L7 -8 L8 5 L-10 5 Z" fill="#a3271f" stroke="#5a1410" strokeWidth=".8" />
          <rect x="-9" y="1" width="17" height="2.5" fill="url(#p3orn)" />
        </g>
      )}
    </g>
  );
}

/** баран-производитель: крупный, с закрученными рогами */
function Ram({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.35)`}>
      <Sheep x={0} y={0} fat={0.9} />
      <path d="M8 -5 q-6 -3 -4 3 q2 3 4 0" stroke="#8a6a44" strokeWidth="2.2" fill="none" />
    </g>
  );
}

/** тобет — казахская пастушья собака */
function Dog({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="9" rx="12" ry="2.2" fill="rgba(40,25,10,.18)" />
      <path d="M-7 3 v6 M-3 3 v6 M5 3 v6 M8 3 v6" stroke="#8a7458" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M-11 0 Q-11 -6 -3 -6 L6 -6 Q11 -6 11 0 Q10 5 4 5 L-6 5 Q-11 5 -11 0 Z" fill="#e8dcc2" stroke="#6b5b45" strokeWidth="1" />
      <path d="M7 -5 Q8 -13 14 -13 Q18 -12 18 -8 L19 -6 Q15 -4 12 -5 Z" fill="#e8dcc2" stroke="#6b5b45" strokeWidth="1" />
      <path d="M17 -8 l3 1" stroke="#3a2a1e" strokeWidth="2" strokeLinecap="round" />
      <path d="M11 -12 l-1 4 l3 -1 z" fill="#b39a74" />
      <circle cx="14" cy="-10" r=".9" fill="#2a1d14" />
      <path d="M8 -6 l3 4" stroke="#a3271f" strokeWidth="1.6" />
      <path d="M-11 -2 q-6 -6 -2 -10" stroke="#e8dcc2" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Wolf({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <g className="p3-wolf">
        <ellipse cy="9" rx="14" ry="2.2" fill="rgba(40,25,10,.2)" />
        <path d="M-8 3 v6 M-4 3 v6 M6 3 v6 M9 3 v6" stroke="#4a4642" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-12 -1 Q-12 -6 -2 -7 L8 -6 Q13 -5 12 1 Q10 5 2 5 L-6 5 Q-12 4 -12 -1 Z" fill="#6b6560" />
        <path d="M-8 3 Q0 6 8 3" stroke="#b9b2a8" strokeWidth="2" fill="none" />
        <path d="M-10 -4 L-15 -6 L-24 -3 L-22 1 L-14 2 Z" fill="#6b6560" />
        <path d="M-14 -6 l1 -6 l3 5 M-18 -5 l0 -5 l3 4" fill="#5b5652" stroke="#3a3632" strokeWidth=".8" />
        <circle cx="-17" cy="-3" r="1.2" fill="#f0c040" />
        <path d="M-24 -3 l-1 1.5" stroke="#1a1614" strokeWidth="2" />
        <path d="M12 -2 Q22 -4 24 4 Q20 2 13 3" fill="#6b6560" />
      </g>
    </g>
  );
}

export function Scene({ s, sel, badges, onPick, fx }: { s: State; sel: Obj | null; badges: Record<Obj, number>; onPick(o: Obj): void; fx?: Fx | null }) {
  const se = season(s);
  const [sky1, sky2] = SKY[se];
  const winter = se === 3;

  // стадо: до 60 значков
  const own = s.sheep;
  const saun = s.saun?.n ?? 0;
  const total = own + saun;
  const per = total > 60 ? Math.ceil(total / 60) : 1;
  const iconsOwn = Math.ceil(own / per);
  const iconsSaun = Math.ceil(saun / per);
  const sheepIcons = Array.from({ length: iconsOwn + iconsSaun }, (_, i) => {
    const row = Math.floor(i / 10);
    const col = i % 10;
    return { x: 478 + col * 29 + (row % 2) * 14, y: 322 + row * 17, grey: i >= iconsOwn };
  });
  const horses = Math.min(12, s.horses);
  const w = 100 + s.yurt * 26;
  const yurtY = 312;
  const hayH = Math.min(70, Math.sqrt(s.hay) * 6);
  // кто чем занят; свободные стоят у отары пастухами
  const acting = s.phase === 'act';
  const job = acting ? jobs(s) : s.people.map(() => null);
  const hi = herdInfo(s);
  const stray = acting ? hi.unattended : 0;
  const strayH = acting ? Math.min(horses, hi.horsesUnattended) : 0;
  const strayIcons = Math.min(iconsOwn, Math.ceil(stray / per));
  const seen: Record<string, number> = {};
  let herder = 0;
  let idle = 0;
  let tabun = 0;
  const folk = s.people.map((p, i) => {
    const j = job[i];
    let x: number, y: number, tag: string | null = null;
    if (j && SPOT[j]) {
      const k = (seen[j] = (seen[j] ?? 0) + 1) - 1;
      x = SPOT[j].x + k * 24; y = SPOT[j].y; tag = SPOT[j].tag;
    } else {
      // свободные: сначала пастухи отары, потом табунщики, лишние — снова к отаре
      const n = acting ? idle++ : -1;
      if (n >= hi.sheepNeed && n < hi.sheepNeed + hi.horseNeed) {
        x = 184 - tabun * 22; y = 322; tag = 'табунщик'; tabun++;
        return { p, x, y, tag, hero: p.role === 'hero' };
      }
      x = 476 - (herder % 3) * 22; y = 388 + Math.floor(herder / 3) * 26 + (herder % 2) * 6; herder++;
    }
    return { p, x, y, tag, hero: p.role === 'hero' };
  });

  // волки: при угрозе набега подкрадываются к отаре
  const threat = acting && raidChance(s) > 0;
  const wolfShift = threat ? -46 : 0;

  return (
    <svg className="p3-scene" viewBox="0 0 800 450" role="group" aria-label="Аул">
      <defs>
        <linearGradient id="p3sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky1} />
          <stop offset="1" stopColor={sky2} />
        </linearGradient>
        <radialGradient id="p3sun">
          <stop offset="0" stopColor={winter ? '#ffffff' : '#fff3c2'} stopOpacity=".9" />
          <stop offset="1" stopColor={winter ? '#ffffff' : '#f6d36b'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="p3shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c2a10" stopOpacity="0" />
          <stop offset="1" stopColor="#3c2a10" stopOpacity=".2" />
        </linearGradient>
        <linearGradient id="p3felt" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".12" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".1" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
        <pattern id="p3orn" width="12" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 6 Q3 0 6 4 Q9 8 12 2" stroke="#f4ead8" strokeWidth="1.2" fill="none" />
        </pattern>
      </defs>
      <rect width="800" height="450" fill="url(#p3sky)" />
      <circle cx="660" cy="70" r="70" fill="url(#p3sun)" />
      <circle cx="660" cy="70" r="24" fill={winter ? '#f4f4ef' : '#f6d36b'} opacity=".95" />
      {/* облака */}
      {[[90, 60, 1], [330, 40, 0.8], [520, 95, 0.65]].map(([cx, cy, k], i) => (
        <g key={i} className="p3-cloud" style={{ animationDelay: `${-i * 7}s` }} transform={`translate(${cx} ${cy}) scale(${k})`} opacity={winter ? 0.95 : 0.8}>
          <path d="M0 20 Q-4 4 14 4 Q20 -12 40 -4 Q56 -14 66 4 Q86 4 82 20 Z" fill={winter ? '#e9edf0' : '#fffaf0'} />
        </g>
      ))}
      {[[140, 120], [158, 112]].map(([bx, by], i) => !winter && (
        <path key={i} d={`M${bx} ${by} q4 -4 8 0 q4 -4 8 0`} stroke="#5b4a35" strokeWidth="1.4" fill="none" className="p3-bird" />
      ))}
      {/* Алатау со снежными шапками */}
      <path d="M0 215 L80 168 L150 200 L250 140 L350 196 L460 152 L560 198 L670 146 L800 190 L800 240 L0 240 Z" fill={FAR[se]} opacity=".75" />
      <path d="M232 152 L250 140 L268 152 L258 150 L250 156 L242 150 Z M447 161 L460 152 L474 162 L464 160 L458 165 Z M654 157 L670 146 L686 157 L676 155 L670 161 L662 155 Z M68 175 L80 168 L92 176 L84 175 L80 179 Z" fill="#fbfbf7" opacity=".9" />
      {/* ближние холмы */}
      <path d="M0 238 Q120 212 250 230 T520 226 T800 222 L800 250 L0 250 Z" fill={HILL[se]} />
      <rect y="236" width="800" height="214" fill={GROUND[se]} />
      <rect y="236" width="800" height="214" fill="url(#p3shade)" />
      {/* пятна травы и тропа к базару */}
      {[[110, 340, 90], [330, 410, 120], [700, 300, 80], [560, 440, 140], [250, 270, 70]].map(([cx, cy, rx], i) => (
        <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={rx / 6} fill="#3c2a10" opacity=".06" />
      ))}
      <path d="M440 320 Q560 290 610 262 T720 240" stroke={winter ? '#d8dde2' : '#d8c08a'} strokeWidth="9" fill="none" opacity=".55" strokeLinecap="round" />
      {DECOR.map(([x, y], i) => <Decor key={i} se={se} x={x} y={y} i={i} />)}

      {/* базар вдали */}
      <Hot obj="bazaar" sel={sel} badge={badges.bazaar} onPick={onPick} label="Базар: продать, купить">
        <rect x="660" y="190" width="130" height="60" fill="transparent" />
        {/* верблюд */}
        <path d="M662 236 v-8 q2 -8 8 -8 q3 -6 7 0 q3 -6 7 0 q4 0 4 6 l5 -10 q2 -3 4 0 l-1 4 l-4 0 l-3 10 v6 M666 236 v-6 M684 236 v-6" stroke="#8a6a44" strokeWidth="2.2" fill="#b38b5d" strokeLinejoin="round" />
        {[[680, 236, 15, 24, '#c9a26a'], [708, 236, 18, 30, '#e8d8bb'], [742, 236, 14, 22, '#c9a26a']].map(([tx, ty, hw, h, c], i) => (
          <g key={i}>
            <path d={`M${+tx} ${+ty} L${+tx + +hw} ${+ty - +h} L${+tx + 2 * +hw} ${+ty} Z`} fill={c as string} stroke="#6b5b45" strokeWidth="1.2" />
            <path d={`M${+tx + +hw} ${+ty - +h} L${+tx + +hw * 0.6} ${+ty} M${+tx + +hw} ${+ty - +h} L${+tx + +hw * 1.4} ${+ty}`} stroke="#a3271f" strokeWidth="1.6" opacity=".7" />
          </g>
        ))}
        <path d="M726 206 v-10 l9 3 l-9 3" fill="#a3271f" stroke="#6b5b45" className="p3-flag" />
        <text x="725" y="252" textAnchor="middle" className="p3-label">базар</text>
        <Badge x={772} y={204} n={badges.bazaar} />
      </Hot>

      {/* степь и сено */}
      <Hot obj="steppe" sel={sel} badge={badges.steppe} onPick={onPick} label="Степь: сено, охота, волки">
        <rect x="20" y="228" width="160" height="70" fill="transparent" />
        {s.hay > 0 ? (
          <g>
            <ellipse cx="75" cy="283" rx="40" ry="4" fill="rgba(40,25,10,.2)" />
            <path d={`M38 283 Q38 ${283 - hayH} 75 ${283 - hayH - 4} Q112 ${283 - hayH} 112 283 Z`} fill="#d9b85a" stroke="#8a6a2e" strokeWidth="1.5" />
            {Array.from({ length: 4 }, (_, i) => (
              <path key={i} d={`M${46 + i * 16} 281 q4 ${-hayH * 0.5} ${10} ${-hayH * 0.8}`} stroke="#b8963e" strokeWidth="1.2" fill="none" />
            ))}
            <path d={`M75 ${283 - hayH - 4} v-10`} stroke="#6b4a2e" strokeWidth="2" />
            {winter && <path d={`M44 ${283 - hayH * 0.6} Q75 ${283 - hayH - 12} 106 ${283 - hayH * 0.6}`} stroke="#fff" strokeWidth="5" fill="none" opacity=".9" />}
          </g>
        ) : (
          <path d="M40 282 q35 -6 70 0" stroke="#8a6a2e" strokeDasharray="4 4" fill="none" />
        )}
        {s.hay > 60 && <path d={`M100 284 Q100 ${284 - hayH * 0.7} 125 ${284 - hayH * 0.72} Q150 ${284 - hayH * 0.7} 150 284 Z`} fill="#d1ad4e" stroke="#8a6a2e" strokeWidth="1.5" />}
        {s.berkut && <path d="M70 120 q12 -10 24 0 q12 -10 24 0" stroke="#3a2a1e" strokeWidth="4" fill="none" className="p3-bird" />}
        <text x="85" y="298" textAnchor="middle" className="p3-label">степь · 🌾{s.hay}</text>
        <Badge x={30} y={250} n={badges.steppe} />
      </Hot>

      {/* табун */}
      <Hot obj="horses" sel={sel} badge={badges.horses} onPick={onPick} label="Табун">
        <rect x="180" y="238" width="170" height="70" fill="transparent" />
        {Array.from({ length: horses }, (_, i) => (
          <g key={i} className={i >= horses - strayH ? 'p3-stray' : undefined}>
            <Horse i={i} blanket={i === 0 && pathLevel(s, 'tabun') >= 2} x={200 + (i % 6) * 26} y={256 + Math.floor(i / 6) * 22 + (i % 2) * 6} flip={i % 3 === 0} />
          </g>
        ))}
        {hi.horsesUnattended > 0 && acting && (
          <text x="265" y="224" textAnchor="middle" className="p3-label warn">⚠ {hi.horsesUnattended}🐎 без табунщика</text>
        )}
        <text x="265" y="240" textAnchor="middle" className="p3-label">табун · 🐎{s.horses}</text>
        <Badge x={340} y={250} n={badges.horses} />
      </Hot>

      {/* юрта и кора */}
      <Hot obj="yurt" sel={sel} badge={badges.yurt} onPick={onPick} label="Юрта и кора">
        <rect x={330} y={190} width={240} height={140} fill="transparent" />
        {s.qora > 0 && (
          <g>
            <path d="M478 300 L478 262 L560 262 L560 300" fill="none" stroke="#7a5a36" strokeWidth="4" />
            {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${478 + i * 16.4} 300 v-42`} stroke="#7a5a36" strokeWidth="3" />)}
            {s.qora > 1 && <path d="M472 262 L519 236 L566 262 Z" fill="#a98654" stroke="#6b4a2e" strokeWidth="2" />}
          </g>
        )}
        <ellipse cx="400" cy={yurtY + 1} rx={w / 2 + 14} ry="6" fill="rgba(40,25,10,.22)" />
        <g transform={`translate(${400 - w / 2} ${yurtY - 100})`}>
          {s.yurt === 0 ? (
            <>
              <path d={`M0 100 L${w / 2} 22 L${w} 100 Z`} fill="#b99a66" stroke="#3a2a1e" strokeWidth="2.5" />
              <path d={`M0 100 L${w / 2} 22 L${w} 100 Z`} fill="url(#p3felt)" />
              {[30, 50, 70].map((yy) => (
                <path key={yy} d={`M${(w / 2) * (1 - (yy - 22) / 78) + 4} ${yy} L${w - (w / 2) * (1 - (yy - 22) / 78) - 4} ${yy + 2}`} stroke="#7a6040" strokeWidth="1.2" />
              ))}
              <path d={`M${w / 2 - 10} 100 L${w / 2} 70 L${w / 2 + 10} 100 Z`} fill="#3a2a1e" />
            </>
          ) : (
            <>
              {/* войлок: стены и купол */}
              <path d={`M0 100 V48 Q${w / 2} ${-14 - s.yurt * 7} ${w} 48 V100 Z`} fill={s.yurt === 3 ? '#fbf6ec' : '#e8d8bb'} stroke="#3a2a1e" strokeWidth="2.5" />
              <path d={`M0 100 V48 Q${w / 2} ${-14 - s.yurt * 7} ${w} 48 V100 Z`} fill="url(#p3felt)" />
              {/* уықтар проступают сквозь войлок */}
              {Array.from({ length: 7 }, (_, i) => {
                const tx = (w / 8) * (i + 1);
                return <path key={i} d={`M${w / 2} ${2 - s.yurt * 6} Q${(tx + w / 2) / 2} ${20 - s.yurt * 3} ${tx} 50`} stroke="rgba(90,60,30,.22)" strokeWidth="1.2" fill="none" />;
              })}
              {/* басқұр с орнаментом */}
              <rect y="56" width={w} height="9" fill="#a3271f" />
              <rect y="57.5" width={w} height="6" fill="url(#p3orn)" />
              {s.yurt >= 2 && <rect y="82" width={w} height="5" fill="#1f2b4d" opacity=".75" />}
              {/* верёвки-белдеу */}
              <path d={`M4 70 L${w - 4} 94 M4 94 L${w - 4} 70`} stroke="rgba(90,60,30,.35)" strokeWidth="1.3" />
              {/* шаңырақ */}
              <ellipse cx={w / 2} cy={-4 - s.yurt * 6} rx="10" ry="4" fill="#6b4a2e" stroke="#3a2a1e" strokeWidth="1.5" />
              <path d={`M${w / 2 - 7} ${-4 - s.yurt * 6} h14 M${w / 2} ${-8 - s.yurt * 6} v8`} stroke="#e0a63e" strokeWidth="1.2" />
              {/* дверь */}
              <rect x={w / 2 - 13} y="62" width="26" height="38" rx="2" fill="#a3271f" stroke="#3a2a1e" strokeWidth="1.5" />
              <path d={`M${w / 2} 70 q-6 4 -4 10 q2 4 4 0 q2 4 4 0 q2 -6 -4 -10 M${w / 2} 84 v12`} stroke="#e0a63e" strokeWidth="1.4" fill="none" />
              {s.yurt === 3 && <path d={`M${w / 2 - 13} 62 h26`} stroke="#e0a63e" strokeWidth="3" />}
            </>
          )}
        </g>
        {/* дым из шаңырақа */}
        <g className="p3-smoke" transform={`translate(400 ${s.yurt === 0 ? yurtY - 82 : yurtY - 106 - s.yurt * 6})`}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={i * 3} cy={-i * 12} r={4 + i * 2} fill="#e9e4da" opacity={0.6 - i * 0.15} style={{ animationDelay: `${-i}s` }} />
          ))}
        </g>
        {winter && <path d={`M${400 - w / 2} ${yurtY - 52} Q400 ${yurtY - 110 - s.yurt * 7} ${400 + w / 2} ${yurtY - 52}`} stroke="#fff" strokeWidth="5" fill="none" opacity=".9" />}
        <text x="400" y={yurtY + 16} textAnchor="middle" className="p3-label">юрта{s.qora ? ' · кора' : ''}</text>
        <Badge x={400 + w / 2 + 6} y={yurtY - 90} n={badges.yurt} />
      </Hot>

      {/* пути на сцене */}
      {pathLevel(s, 'otara') >= 3 && (
        <g aria-hidden>
          <path d="M298 418 v-22 M358 418 v-22" stroke="#6b4a2e" strokeWidth="2" />
          <rect x="300" y="396" width="56" height="16" fill="#e8dcc2" stroke="#8a7a62" />
          <rect x="304" y="401" width="48" height="5" fill="url(#p3orn)" opacity=".7" />
          <text x="328" y="430" textAnchor="middle" className="p3-label">кошма</text>
        </g>
      )}
      {pathLevel(s, 'tabun') >= 3 && (
        <g aria-hidden transform="translate(318 300)">
          <path d="M0 0 v-18" stroke="#6b4a2e" strokeWidth="2" />
          <path d="M-6 -16 q6 -6 12 0 q3 12 -6 14 q-9 -2 -6 -14 z" fill="#7a4a2a" stroke="#3a2a1e" />
        </g>
      )}
      {pathLevel(s, 'sauda') >= 3 && (
        <g aria-hidden>
          <path d="M630 236 v-16 M660 236 v-16" stroke="#6b4a2e" strokeWidth="2" />
          <path d="M626 222 h38 l-4 -8 h-30 z" fill="#a3271f" />
          <path d="M630 222 h4 M640 222 h4 M650 222 h4" stroke="#f4ead8" strokeWidth="3" />
        </g>
      )}
      {hasBet(s, 'caravan') && (
        <g className="p3-caravan" aria-hidden>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${560 + i * 18} 226 v-5 q1 -5 5 -5 q2 -4 4 0 q3 0 3 4 l3 -6 l2 2 l-2 5 v5`} stroke="#6b5b45" strokeWidth="1.4" fill="#b38b5d" />
          ))}
        </g>
      )}
      {pathLevel(s, 'ru') >= 2 && (
        <g aria-hidden transform="translate(240 350)">
          <ellipse cy="1" rx="30" ry="3" fill="rgba(40,25,10,.2)" />
          <path d="M-26 0 V-16 Q0 -40 26 -16 V0 Z" fill="#fbf6ec" stroke="#3a2a1e" strokeWidth="1.5" />
          <rect x="-26" y="-14" width="52" height="4" fill="#1f2b4d" />
          <rect x="-6" y="-12" width="12" height="12" fill="#a3271f" />
          <text y="12" textAnchor="middle" className="p3-label">юрта бия</text>
        </g>
      )}

      {/* отара */}
      <Hot obj="herd" sel={sel} badge={badges.herd} onPick={onPick} label="Отара">
        <rect x="460" y="306" width="335" height="140" fill="transparent" />
        {sheepIcons.map((p, i) =>
          i >= iconsOwn - strayIcons && i < iconsOwn ? null : <Sheep key={i} x={p.x} y={p.y} grey={p.grey} fat={s.fat} flip={i % 4 === 1} />,
        )}
        {Array.from({ length: s.dogs }, (_, i) => <Dog key={i} x={[500, 776, 776][i]} y={[440, 352, 404][i]} />)}
        {pathLevel(s, 'otara') >= 1 && own > 0 && <Ram x={600} y={306} />}
        <text x="625" y="444" textAnchor="middle" className="p3-label">
          отара · 🐑{own}{saun ? ` + ${saun} Есіма` : ''}{per > 1 ? ` (значок = ${per})` : ''} · жир {Math.round(s.fat * 100)}%
        </text>
        <Badge x={780} y={316} n={badges.herd} />
      </Hot>

      {/* овцы без пастуха уходят к волкам */}
      {strayIcons > 0 && (
        <g className="p3-stray">
          {Array.from({ length: Math.min(strayIcons, 8) }, (_, i) => (
            <Sheep key={i} x={592 + (i % 4) * 22} y={262 + Math.floor(i / 4) * 15 + (i % 2) * 5} fat={s.fat} />
          ))}
          <path d="M560 300 q30 -10 30 -30" stroke="#a3271f" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
          <text x="626" y="304" textAnchor="middle" className="p3-label warn">⚠ {stray}🐑 без пастуха</text>
        </g>
      )}

      {/* волки */}
      <g className="p3-pack" style={{ transform: `translateX(${wolfShift}px)` }}>
        {Array.from({ length: s.wolves }, (_, i) => <Wolf key={i} x={786 - (i % 2) * 16} y={300 + i * 16} />)}
        {threat && <text x="768" y={288} textAnchor="middle" className="p3-label warn">набег?</text>}
      </g>

      {/* семья */}
      <Hot obj="family" sel={sel} badge={badges.family} onPick={onPick} label="Семья и работники">
        <rect x="40" y="380" width="240" height="70" fill="transparent" />
        {/* очаг с казаном — дом семьи */}
        <path d="M68 428 L84 390 L100 428" stroke="#3a2a1e" strokeWidth="2.5" fill="none" />
        <path d="M71 402 h26 q-2 15 -13 15 q-11 0 -13 -15 z" fill="#3a3330" />
        <path d="M77 428 q7 -16 14 0 q-7 -6 -14 0" fill="#e07a2e" className="p3-fire" />
        <path d="M80 428 q4 -9 8 0 z" fill="#f6d36b" className="p3-fire" />
        <path d="M108 424 h92 l-6 7 h-80 z" fill="#a3271f" opacity=".85" />
        <rect x="116" y="425.5" width="76" height="4" fill="url(#p3orn)" />
        {pathLevel(s, 'ru') >= 3 && [0, 1].map((i) => (
          <g key={`a${i}`}>
            <Person x={192 + i * 22} y={430} k={0.8} coat="#5b4a35" hat="kalpak" />
            <path d={`M${188 + i * 22} ${430 - 34} q4 10 8 0`} fill="#f4f4ef" />
          </g>
        ))}
        {Array.from({ length: Math.min(4, s.kids) }, (_, i) => (
          <Person key={`k${i}`} x={120 + i * 18} y={428} k={0.55} coat="#c8922e" hat="none" />
        ))}
        <text x="150" y="446" textAnchor="middle" className="p3-label">семья · 👥{s.people.length}{s.kids ? ` · детей ${s.kids}` : ''}</text>
        <Badge x={250} y={400} n={badges.family} />
      </Hot>

      {/* люди: у дела — с подписью, свободные — пастухи у отары */}
      <g className="p3-folk" aria-hidden>
        {folk.map(({ p, x, y, tag, hero }, i) => (
          <g key={i} className="p3-man" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <Person
              x={0} y={0}
              k={hero ? 1.25 : p.role === 'hired' ? 0.9 : 1}
              coat={hero ? '#1f2b4d' : p.role === 'wife' ? '#a3271f' : p.role === 'hired' ? '#7a6a52' : '#3f6f9a'}
              hat={p.role === 'wife' ? 'scarf' : p.role === 'hired' ? 'none' : 'kalpak'}
            />
            {!tag && <path d="M12 0 L18 -52 q4 -6 8 -2" stroke="#5b4a35" strokeWidth="2.5" fill="none" />}
            {hero && <text y={tag ? -110 : -90} textAnchor="middle" className="p3-label">{s.hero}</text>}
            {tag && (
              <g transform={`translate(0 ${hero ? -92 : -80})`}>
                <rect x={-tag.length * 3.6 - 6} y="-12" width={tag.length * 7.2 + 12} height="17" rx="8" fill="#2a2218" opacity=".85" />
                <text y="1" textAnchor="middle" className="p3-tag">{tag}</text>
              </g>
            )}
          </g>
        ))}
        {acting && herder > 0 && <text x="430" y="446" textAnchor="middle" className="p3-label">пасут: {herder}</text>}
      </g>

      {fx && (
        <text key={fx.id} x={fx.x} y={fx.y - 70} textAnchor="middle" className="p3-fx">{fx.text}</text>
      )}

      {winter && Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 97) % 800} cy={(i * 53) % 440} r={1.6 + (i % 3)} fill="#fff" opacity=".8" className="p3-snow" />
      ))}
    </svg>
  );
}
