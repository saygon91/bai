import type { ReactNode } from 'react';
import { herdInfo, jobs, season, type Obj, type State } from './sim';

const SKY: [string, string][] = [
  ['#bcd9e2', '#f1ead9'],
  ['#e9d7a1', '#f7edd2'],
  ['#e4bf92', '#f3e3c7'],
  ['#d9e1ea', '#f6f6f2'],
];
const GROUND = ['#9db45a', '#c3b062', '#b48f50', '#eceeec'];
const FAR = ['#8fa37a', '#a99f72', '#9a8463', '#c9d0d6'];

/** где стоит человек, занятый делом, и подпись над ним */
export const SPOT: Record<string, { x: number; y: number; tag: string }> = {
  lambing: { x: 545, y: 398, tag: 'окот' },
  shear: { x: 640, y: 398, tag: 'стрижка' },
  jailau: { x: 760, y: 236, tag: 'на жайляу' },
  foals: { x: 296, y: 322, tag: 'случка' },
  hay: { x: 128, y: 296, tag: 'сенокос' },
  guard: { x: 772, y: 412, tag: 'дозор' },
  hunt: { x: 40, y: 250, tag: 'охота' },
  work: { x: 330, y: 246, tag: 'у Есіма' },
  yurt: { x: 300, y: 330, tag: 'ставит юрту' },
  qora: { x: 580, y: 300, tag: 'строит кору' },
  marry: { x: 380, y: 246, tag: 'сватается' },
  bazaar: { x: 640, y: 256, tag: 'на базаре' },
  event: { x: 200, y: 246, tag: 'в пути' },
};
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
      <ellipse cy="1" rx="13" ry="3.5" fill="rgba(0,0,0,.15)" />
      <path d="M-12 0 L-9 -38 Q0 -45 9 -38 L12 0 Z" fill={coat} stroke="#2a2218" strokeWidth="1.2" />
      <path d="M0 -42 L0 0" stroke="rgba(0,0,0,.25)" strokeWidth="1.2" />
      <rect x="-9" y="-22" width="18" height="3" fill="#e0a63e" opacity=".8" />
      <circle cy="-49" r="8" fill={face} />
      {hat === 'kalpak' && <path d="M-9 -52 Q0 -68 9 -52 L10 -50 L-10 -50 Z" fill="#f4ead8" stroke="#2a2218" strokeWidth="1" />}
      {hat === 'scarf' && <path d="M-10 -48 Q-10 -60 0 -60 Q10 -60 10 -48 L8 -40 L-8 -40 Z" fill="#fbf6ec" stroke="#2a2218" strokeWidth="1" />}
      {hat === 'saukele' && <path d="M-8 -53 L0 -76 L8 -53 Z" fill="#a3271f" stroke="#e0a63e" strokeWidth="1.5" />}
    </g>
  );
}

function Sheep({ x, y, grey }: { x: number; y: number; grey?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="9" ry="6" fill={grey ? '#c9c2b4' : '#fbf6ec'} stroke="#6b5b45" strokeWidth="1.2" />
      <ellipse cx="8" cy="-2" rx="3.5" ry="3" fill="#3a2a1e" />
      <path d="M-5 5 v4 M4 5 v4" stroke="#3a2a1e" strokeWidth="1.5" />
    </g>
  );
}

function Horse({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse rx="15" ry="7" fill="#6b4a2e" />
      <path d="M10 -3 L19 -17 L24 -14 L17 1 Z" fill="#6b4a2e" />
      <path d="M17 -16 l-6 -4" stroke="#2a1a10" strokeWidth="3" />
      <path d="M-10 5 v10 M-4 5 v10 M6 5 v10 M11 5 v10" stroke="#4a3220" strokeWidth="2.5" />
      <path d="M-15 -2 q-6 4 -4 12" stroke="#2a1a10" strokeWidth="3" fill="none" />
    </g>
  );
}

function Dog({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="9" ry="4.5" fill="#d9c7a3" stroke="#3a2a1e" strokeWidth="1" />
      <path d="M7 -3 l6 -6 l3 4 l-4 4 z" fill="#d9c7a3" stroke="#3a2a1e" strokeWidth="1" />
      <path d="M-6 4 v6 M5 4 v6" stroke="#3a2a1e" strokeWidth="1.8" />
    </g>
  );
}

function Wolf({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="p3-wolf">
      <ellipse rx="12" ry="5" fill="#5b5652" />
      <path d="M-10 -3 l-7 -7 l-1 7 z M-12 -1 l-8 -2" fill="#5b5652" />
      <circle cx="-14" cy="-4" r="1.3" fill="#f0c040" />
      <path d="M12 0 q8 -2 10 4" stroke="#5b5652" strokeWidth="3" fill="none" />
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
        x = 232 + tabun * 24; y = 326; tag = 'табунщик'; tabun++;
        return { p, x, y, tag, hero: p.role === 'hero' };
      }
      x = 452 - (herder % 3) * 26; y = 372 + Math.floor(herder / 3) * 30 + (herder % 2) * 8; herder++;
    }
    return { p, x, y, tag, hero: p.role === 'hero' };
  });

  return (
    <svg className="p3-scene" viewBox="0 0 800 450" role="group" aria-label="Аул">
      <defs>
        <linearGradient id="p3sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky1} />
          <stop offset="1" stopColor={sky2} />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#p3sky)" />
      <circle cx="660" cy="70" r="26" fill={winter ? '#f4f4ef' : '#f6d36b'} opacity=".85" />
      <path d="M0 215 L80 168 L150 200 L250 140 L350 196 L460 152 L560 198 L670 146 L800 190 L800 240 L0 240 Z" fill={FAR[se]} opacity=".7" />
      <rect y="232" width="800" height="218" fill={GROUND[se]} />
      {!winter && Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M${(i * 47) % 800} ${260 + ((i * 37) % 170)} q3 -9 6 0`} stroke="rgba(60,80,30,.35)" strokeWidth="1.5" fill="none" />
      ))}

      {/* базар вдали */}
      <Hot obj="bazaar" sel={sel} badge={badges.bazaar} onPick={onPick} label="Базар: продать, купить">
        <rect x="660" y="190" width="130" height="60" fill="transparent" />
        <path d="M680 236 L695 212 L710 236 Z M708 236 L726 206 L744 236 Z M742 236 L756 214 L770 236 Z" fill="#c9a26a" stroke="#6b5b45" strokeWidth="1.2" />
        <path d="M726 206 v-8 l8 3 l-8 3" fill="#a3271f" stroke="#6b5b45" />
        <text x="725" y="252" textAnchor="middle" className="p3-label">базар</text>
        <Badge x={772} y={204} n={badges.bazaar} />
      </Hot>

      {/* степь и сено */}
      <Hot obj="steppe" sel={sel} badge={badges.steppe} onPick={onPick} label="Степь: сено, охота, волки">
        <rect x="20" y="228" width="160" height="70" fill="transparent" />
        {s.hay > 0 ? (
          <path d={`M40 282 Q${75} ${282 - hayH} 110 282 Z`} fill="#d9b85a" stroke="#8a6a2e" strokeWidth="1.5" />
        ) : (
          <path d="M40 282 q35 -6 70 0" stroke="#8a6a2e" strokeDasharray="4 4" fill="none" />
        )}
        {s.hay > 60 && <path d={`M100 284 Q125 ${284 - hayH * 0.7} 150 284 Z`} fill="#d1ad4e" stroke="#8a6a2e" strokeWidth="1.5" />}
        {s.berkut && <path d="M70 120 q12 -10 24 0 q12 -10 24 0" stroke="#3a2a1e" strokeWidth="4" fill="none" />}
        <text x="85" y="298" textAnchor="middle" className="p3-label">степь · 🌾{s.hay}</text>
        <Badge x={160} y={244} n={badges.steppe} />
      </Hot>

      {/* табун */}
      <Hot obj="horses" sel={sel} badge={badges.horses} onPick={onPick} label="Табун">
        <rect x="180" y="238" width="170" height="70" fill="transparent" />
        {Array.from({ length: horses }, (_, i) => (
          <g key={i} className={i >= horses - strayH ? 'p3-stray' : undefined}>
            <Horse x={200 + (i % 6) * 26} y={256 + Math.floor(i / 6) * 22 + (i % 2) * 6} flip={i % 3 === 0} />
          </g>
        ))}
        {hi.horsesUnattended > 0 && acting && (
          <text x="265" y="236" textAnchor="middle" className="p3-label warn">⚠ {hi.horsesUnattended}🐎 без табунщика</text>
        )}
        <text x="265" y="306" textAnchor="middle" className="p3-label">табун · 🐎{s.horses}</text>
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
        <g transform={`translate(${400 - w / 2} ${yurtY - 100})`}>
          {s.yurt === 0 ? (
            <>
              <path d={`M0 100 L${w / 2} 22 L${w} 100 Z`} fill="#b99a66" stroke="#3a2a1e" strokeWidth="2.5" />
              <path d={`M${w / 2 - 10} 100 L${w / 2} 70 L${w / 2 + 10} 100 Z`} fill="#3a2a1e" />
            </>
          ) : (
            <>
              <path d={`M0 100 V48 Q${w / 2} ${-14 - s.yurt * 7} ${w} 48 V100 Z`} fill={s.yurt === 3 ? '#fbf6ec' : '#e8d8bb'} stroke="#3a2a1e" strokeWidth="2.5" />
              <rect y="56" width={w} height="8" fill="#a3271f" />
              {s.yurt >= 2 && <rect y="80" width={w} height="4" fill="#1f2b4d" opacity=".7" />}
              <circle cx={w / 2} cy={-4 - s.yurt * 6} r="7" fill="none" stroke="#3a2a1e" strokeWidth="2.5" />
              <rect x={w / 2 - 12} y="64" width="24" height="36" fill="#a3271f" stroke="#3a2a1e" strokeWidth="1.5" />
              {s.yurt === 3 && <path d={`M${w / 2 - 12} 64 h24`} stroke="#e0a63e" strokeWidth="3" />}
            </>
          )}
        </g>
        {winter && <path d={`M${400 - w / 2} ${yurtY - 52} Q400 ${yurtY - 110 - s.yurt * 7} ${400 + w / 2} ${yurtY - 52}`} stroke="#fff" strokeWidth="5" fill="none" opacity=".9" />}
        <text x="400" y={yurtY + 16} textAnchor="middle" className="p3-label">юрта{s.qora ? ' · кора' : ''}</text>
        <Badge x={400 + w / 2 + 6} y={yurtY - 90} n={badges.yurt} />
      </Hot>

      {/* отара */}
      <Hot obj="herd" sel={sel} badge={badges.herd} onPick={onPick} label="Отара">
        <rect x="460" y="306" width="335" height="140" fill="transparent" />
        {sheepIcons.map((p, i) =>
          i >= iconsOwn - strayIcons && i < iconsOwn ? null : <Sheep key={i} x={p.x} y={p.y} grey={p.grey} />,
        )}
        {Array.from({ length: s.dogs }, (_, i) => <Dog key={i} x={466 + i * 6} y={420 - i * 30} />)}
        <text x="625" y="444" textAnchor="middle" className="p3-label">
          отара · 🐑{own}{saun ? ` + ${saun} Есіма` : ''}{per > 1 ? ` (значок = ${per})` : ''} · жир {Math.round(s.fat * 100)}%
        </text>
        <Badge x={780} y={316} n={badges.herd} />
      </Hot>

      {/* овцы без пастуха уходят к волкам */}
      {strayIcons > 0 && (
        <g className="p3-stray">
          {Array.from({ length: Math.min(strayIcons, 8) }, (_, i) => (
            <Sheep key={i} x={592 + (i % 4) * 22} y={262 + Math.floor(i / 4) * 15 + (i % 2) * 5} />
          ))}
          <path d="M560 300 q30 -10 30 -30" stroke="#a3271f" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
          <text x="626" y="304" textAnchor="middle" className="p3-label warn">⚠ {stray}🐑 без пастуха</text>
        </g>
      )}

      {/* волки */}
      {Array.from({ length: s.wolves }, (_, i) => <Wolf key={i} x={778 - i * 4} y={268 + i * 22} />)}

      {/* семья */}
      <Hot obj="family" sel={sel} badge={badges.family} onPick={onPick} label="Семья и работники">
        <rect x="40" y="380" width="240" height="70" fill="transparent" />
        {/* очаг с казаном — дом семьи */}
        <path d="M68 428 L84 390 L100 428" stroke="#3a2a1e" strokeWidth="2.5" fill="none" />
        <path d="M71 402 h26 q-2 15 -13 15 q-11 0 -13 -15 z" fill="#3a3330" />
        {<path d="M77 428 q7 -16 14 0 q-7 -6 -14 0" fill="#e07a2e" className="p3-fire" />}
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
