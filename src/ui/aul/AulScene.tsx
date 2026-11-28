import { useState, type ReactNode } from 'react';
import { YURT_LEVELS } from '../../engine/yurt';
import { canRetire } from '../../engine/life';
import { setQystauReason } from '../../engine/migration';
import { children, mother, wife } from '../../engine/people';
import type { ActionId, Command, GameState, Season } from '../../engine/types';
import { FeastPanel } from '../screens/Feast';
import { ActionList } from './ActionList';
import { FamilyPanel } from './FamilyPanel';

type Zone = 'yurt' | 'herd' | 'family' | 'steppe' | 'master';

const ZONE_TITLE: Record<Zone, string> = { yurt: 'Юрта', herd: 'Скот', family: 'Семья', steppe: 'Степь вокруг', master: 'Служба у бая Есіма' };
const ZONE_ACTIONS: Record<Zone, ActionId[]> = {
  yurt: ['buildYurt', 'decorate', 'hostGuests', 'improveQystau'],
  herd: ['makeHay', 'sogym', 'trade', 'hireHerder', 'buyDogs', 'makeFelt'],
  family: ['startCourtship'],
  steppe: ['hunt', 'hireBerkutchi', 'digWell'],
  master: ['workHard', 'askWage', 'sideJob', 'leaveMaster'],
};
const SKY: Record<Season, [string, string]> = {
  spring: ['#cfe3e8', '#f3ecdd'],
  summer: ['#e8d9a8', '#f6ecd2'],
  autumn: ['#e6c49a', '#f1e2c8'],
  winter: ['#dfe6ee', '#f7f7f4'],
};
const GROUND: Record<Season, string> = { spring: '#9fb35e', summer: '#c4b26a', autumn: '#b99355', winter: '#eef0ee' };

function Hot({ zone, active, onPick, label, children: kids }: { zone: Zone; active: Zone | null; onPick(z: Zone): void; label: string; children: ReactNode }) {
  return (
    <g
      className={active === zone ? 'hot active' : 'hot'}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => onPick(zone)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(zone)}
    >
      {kids}
    </g>
  );
}

function Person({ x, y, color, small }: { x: number; y: number; color: string; small?: boolean }) {
  const k = small ? 0.7 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <circle cy={-46} r={8} fill="#c99a6b" />
      <path d="M-11 0 L-8 -36 Q0 -42 8 -36 L11 0 Z" fill={color} />
      <path d="M-9 -52 Q0 -60 9 -52 L9 -48 L-9 -48 Z" fill="#3a2a1e" />
    </g>
  );
}

export function AulScene({ state, send, onClose }: { state: GameState; send(cmd: Command): void; onClose(): void }) {
  const malai = state.phase === 'malai';
  const [zone, setZone] = useState<Zone | null>(malai ? 'master' : null);
  const [sky1, sky2] = SKY[state.season];
  const sheep = Math.min(24, Math.ceil(Math.log2(1 + state.herd.sheep) * 2.5));
  const horses = Math.min(8, state.herd.horse);
  const camels = Math.min(3, state.herd.camel);
  const kids = children(state).filter((c) => c.alive).slice(0, 4);
  const y = state.yurt;
  const w = 110 + y * 28;
  const qReason = setQystauReason(state);

  return (
    <div className="aul-backdrop" role="dialog" aria-modal="true" aria-label="Аул">
      <section className="aul">
        <div className="hud-panel-head">
          <h2 className="display">{YURT_LEVELS[y].name}</h2>
          <button type="button" className="hud-close" onClick={onClose} aria-label="Вернуться к карте">
            ×
          </button>
        </div>
        <svg className="aul-scene" viewBox="0 0 800 400" aria-hidden={false}>
          <defs>
            <linearGradient id="aul-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={sky1} />
              <stop offset="1" stopColor={sky2} />
            </linearGradient>
          </defs>
          <rect width="800" height="400" fill="url(#aul-sky)" />
          <path d="M0 210 L90 150 L160 190 L260 120 L360 185 L470 140 L560 190 L680 130 L800 180 L800 230 L0 230 Z" fill="#8f8a80" opacity="0.5" />
          <rect y="225" width="800" height="175" fill={GROUND[state.season]} />
          <Hot zone="steppe" active={zone} onPick={setZone} label="Степь вокруг: охота, беркутчи, колодец">
            <rect x="600" y="230" width="200" height="170" fill="transparent" />
            {state.berkutchi && <path d="M690 80 q12 -10 24 0 q12 -10 24 0" stroke="#3a2a1e" strokeWidth="4" fill="none" />}
            <text x="700" y="380" textAnchor="middle" className="scene-label">степь</text>
          </Hot>
          <Hot zone={malai ? 'master' : 'yurt'} active={zone} onPick={setZone} label="Юрта">
            <g transform={`translate(${400 - w / 2} ${300 - 70 - y * 10})`}>
              {y === 0 ? (
                <path d={`M0 100 L${w / 2} 0 L${w} 100 Z`} fill="#c8a46a" stroke="#3a2a1e" strokeWidth="3" />
              ) : (
                <>
                  <path d={`M0 100 V45 Q${w / 2} ${-20 - y * 6} ${w} 45 V100 Z`} fill={y === 4 ? '#fbf6ec' : '#e6d5b8'} stroke="#3a2a1e" strokeWidth="3" />
                  <rect y="55" width={w} height="9" fill="#a3271f" />
                  <circle cx={w / 2} cy={-6 - y * 5} r="7" fill="none" stroke="#3a2a1e" strokeWidth="3" />
                </>
              )}
              <rect x={w / 2 - 12} y="62" width="24" height="38" fill="#a3271f" />
            </g>
            <text x="400" y="320" textAnchor="middle" className="scene-label">{malai ? 'аул бая' : 'юрта'}</text>
          </Hot>
          {!malai && (
            <Hot zone="family" active={zone} onPick={setZone} label="Семья">
              <Person x={250} y={330} color="#1f2b4d" />
              {mother(state).alive && <Person x={215} y={335} color="#5a4a6a" small />}
              {wife(state) && <Person x={285} y={333} color="#a3271f" />}
              {kids.map((k, i) => (
                <Person key={k.id} x={320 + i * 24} y={340} color={k.sex === 'm' ? '#3f6f9a' : '#c8922e'} small />
              ))}
              <text x="260" y="370" textAnchor="middle" className="scene-label">семья</text>
            </Hot>
          )}
          <Hot zone={malai ? 'master' : 'herd'} active={zone} onPick={setZone} label="Скот">
            {Array.from({ length: sheep }, (_, i) => (
              <ellipse key={`s${i}`} cx={480 + (i % 8) * 18 + (Math.floor(i / 8) % 2) * 9} cy={300 + Math.floor(i / 8) * 16} rx="9" ry="6" fill="#fbf6ec" stroke="#6b5b45" strokeWidth="1.5" />
            ))}
            {Array.from({ length: horses }, (_, i) => (
              <g key={`h${i}`} transform={`translate(${90 + (i % 4) * 34} ${290 + Math.floor(i / 4) * 26})`}>
                <ellipse rx="14" ry="7" fill="#6b4a2e" />
                <path d="M10 -4 L18 -16 L22 -12 L16 0 Z" fill="#6b4a2e" />
              </g>
            ))}
            {Array.from({ length: camels }, (_, i) => (
              <g key={`c${i}`} transform={`translate(${560 + i * 40} 250)`}>
                <path d="M-18 8 Q-14 -10 -6 -2 Q0 -14 8 -2 L18 -10 L22 -4 L14 6 Z" fill="#b88a55" />
              </g>
            ))}
            {state.dogs > 0 && <path d="M455 345 l12 -6 l6 6 l-14 4 z" fill="#3a2a1e" />}
            <text x="560" y="375" textAnchor="middle" className="scene-label">{malai ? 'байская отара' : 'скот'}</text>
          </Hot>
        </svg>

        <div className="aul-body">
          {!zone && <p className="note">Нажми на юрту, скот, семью или степь — у каждого свои дела.</p>}
          {zone && <h3 className="display">{ZONE_TITLE[zone]}</h3>}
          {zone && zone !== 'family' && <ActionList state={state} send={send} ids={ZONE_ACTIONS[zone]} />}
          {zone === 'yurt' && (
            <>
              <button type="button" className="btn wide" disabled={!!qReason} onClick={() => send({ type: 'setQystau' })}>
                {qReason ?? 'Поставить здесь қыстау (1 дело)'}
              </button>
              <FeastPanel state={state} send={send} />
              {canRetire(state) && (
                <button type="button" className="btn wide" onClick={() => window.confirm('Передать шаңырақ детям и завершить эту жизнь?') && send({ type: 'retire' })}>
                  Передать шаңырақ
                </button>
              )}
            </>
          )}
          {zone === 'family' && (
            <>
              <ActionList state={state} send={send} ids={ZONE_ACTIONS.family} />
              <FamilyPanel state={state} send={send} />
            </>
          )}
          {zone === 'steppe' && <p className="note">Разведка — на карте: нажми на соседнюю область и пошли джигита.</p>}
        </div>
      </section>
    </div>
  );
}
