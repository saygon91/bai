import { originById } from '../../content/origins';
import { SEASON_KK, SEASON_RU, SPECIES_KK, TITLE_KK } from '../../content/labels';
import { heroAge, hero } from '../../engine/people';
import { computeTitle } from '../../engine/titles';
import { SPECIES, type GameState, type Season } from '../../engine/types';
import { SeasonGlyph, SpeciesIcon } from '../icons';
import { Term } from '../Term';

const SEASON_TERM: Record<Season, string> = { spring: 'koktéu', summer: 'zhailau', autumn: 'kuzeu', winter: 'qystau' };

export function TopBar({ state, onMenu, onShezhire }: { state: GameState; onMenu(): void; onShezhire?: () => void }) {
  const title = computeTitle(state);
  return (
    <header className="hud-top">
      <div className="hud-hero">
        <span className="hud-name display">{hero(state).name}</span>
        <small>
          {originById(state.origin).title} · {heroAge(state)} лет · <Term id={title}>{TITLE_KK[title]}</Term>
        </small>
      </div>
      <div className="hud-season">
        <SeasonGlyph season={state.season} />
        <span>
          <Term id={SEASON_TERM[state.season]}>{SEASON_KK[state.season]}</Term>
          <small> · {SEASON_RU[state.season]}, год {state.year + 1}</small>
        </span>
      </div>
      <ul className="hud-res" aria-label="Хозяйство">
        {SPECIES.map((s) => (
          <li key={s} title={SPECIES_KK[s]}>
            <SpeciesIcon species={s} size={20} />
            {state.herd[s].toLocaleString('ru')}
          </li>
        ))}
        <li title="Сено">сено {state.stock.hay}</li>
        <li title="Еда">еда {state.stock.food}</li>
        <li title="Бедел">
          <Term id="bedel">бедел</Term> {state.bedel}
        </li>
      </ul>
      <div className="hud-buttons">
        {onShezhire && (
          <button type="button" className="hud-btn" onClick={onShezhire}>
            Шежіре
          </button>
        )}
        <button type="button" className="hud-btn" onClick={onMenu} aria-label="В меню">
          ☰
        </button>
      </div>
    </header>
  );
}
