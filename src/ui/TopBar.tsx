import { SEASON_KK, SEASON_RU, TITLE_KK } from '../content/labels';
import { herdValue } from '../engine/herd';
import { heroAge } from '../engine/people';
import { computeTitle } from '../engine/titles';
import type { GameState, Season, Title } from '../engine/types';
import { Ornament, SeasonGlyph } from './icons';
import { Term } from './Term';

const SEASON_TERM: Record<Season, string> = { spring: 'koktéu', summer: 'zhailau', autumn: 'kuzeu', winter: 'qystau' };
const TITLE_TERM: Record<Title, string> = { kedei: 'kedei', malai: 'malai', sharua: 'sharua', auqatty: 'auqatty', bai: 'bai' };

export function TopBar({ state, onMenu }: { state: GameState; onMenu(): void }) {
  const title = computeTitle(state);
  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="season">
          <SeasonGlyph season={state.season} />
          <span>
            <Term id={SEASON_TERM[state.season]}>{SEASON_KK[state.season]}</Term>
            <span className="muted"> · {SEASON_RU[state.season]}, год {state.year + 1}</span>
          </span>
        </div>
        <button type="button" className="icon-btn" onClick={onMenu} aria-label="В меню">
          ☰
        </button>
      </div>
      <div className="topbar-stats">
        <div className="stat">
          <span className="stat-label">Титул</span>
          <span className="stat-value display">
            <Term id={TITLE_TERM[title]}>{TITLE_KK[title]}</Term>
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Стадо</span>
          <span className="stat-value">{herdValue(state.herd).toLocaleString('ru')} <small>овец</small></span>
        </div>
        <div className="stat">
          <span className="stat-label">
            <Term id="bedel">Бедел</Term>
          </span>
          <span className="stat-value">
            {state.bedel}
            <span className="meter" aria-hidden>
              <span style={{ width: `${state.bedel}%` }} />
            </span>
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">Возраст</span>
          <span className="stat-value">{heroAge(state)}</span>
        </div>
      </div>
      <Ornament className="topbar-ornament" />
    </header>
  );
}
