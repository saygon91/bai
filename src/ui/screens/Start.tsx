import { useState } from 'react';
import { MALE_NAMES } from '../../content/names';
import { RUS } from '../../content/rus';
import { heroAge } from '../../engine/people';
import type { GameState } from '../../engine/types';
import { TITLE_KK } from '../../content/labels';
import { computeTitle } from '../../engine/titles';
import { Ornament, YurtIcon } from '../icons';
import { ORIGINS, type OriginId } from '../../content/origins';
import { MILESTONES } from '../../content/milestones';
import type { Legacy } from '../../platform/legacy';
import { Term } from '../Term';

const ZHUZ = { uly: 'Ұлы жүз', orta: 'Орта жүз', kishi: 'Кіші жүз' } as const;

export function Start({ saved, legacy, onStart, onResume, onShezhire }: { saved: GameState | null; legacy: Legacy; onStart(p: { heroName: string; heroRu: string; origin: OriginId }): void; onResume(): void; onShezhire(): void }) {
  const [origin, setOrigin] = useState<OriginId>('orphan');
  const [name, setName] = useState(() => MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)]);
  const [ru, setRu] = useState('argyn');
  const [confirming, setConfirming] = useState(false);
  const live = saved && !saved.outcome;
  const start = () => (live && !confirming ? setConfirming(true) : onStart({ heroName: name.trim() || 'Асан', heroRu: ru, origin }));

  return (
    <main className="start">
      <div className="start-hero">
        <YurtIcon level={0} size={88} />
        <h1 className="display">Бай</h1>
        <p className="lead">
          От <Term id="lashyq">лашық</Term> и одной козы — до <Term id="akui">ақ үй</Term> и тысяч голов. Пасите чужой скот, кочуйте по
          сезонам, женитесь, переживите <Term id="zhut">жұт</Term> и дайте <Term id="as">ас</Term>, о котором будет говорить вся степь.
        </p>
      </div>
      <Ornament className="start-ornament" />

      {saved && !saved.outcome && (
        <button type="button" className="btn primary wide" onClick={onResume}>
          Продолжить — {saved.people.p1?.name}, {heroAge(saved)} лет, {TITLE_KK[computeTitle(saved)].toLowerCase()}
        </button>
      )}

      <form
        className="start-form"
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
      >
        <label className="field">
          <span>Имя героя</span>
          <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>
            <Term id="ru">Ру</Term> — род
          </span>
          <select value={ru} onChange={(e) => setRu(e.target.value)}>
            {(['uly', 'orta', 'kishi'] as const).map((z) => (
              <optgroup key={z} label={ZHUZ[z]}>
                {RUS.filter((r) => r.zhuz === z).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <fieldset className="origins">
          <legend>Начало жизни</legend>
          {ORIGINS.map((o) => {
            const open = legacy.unlockedOrigins.includes(o.id);
            const hint = o.unlockedBy ? MILESTONES.find((m) => m.id === o.unlockedBy)?.title : null;
            return (
              <label key={o.id} className={open ? 'origin' : 'origin locked'}>
                <input type="radio" name="origin" value={o.id} checked={origin === o.id} disabled={!open} onChange={() => setOrigin(o.id)} />
                <span>
                  <strong>{o.title}</strong>
                  <small>{open ? o.text : `Откроется, когда в шежіре будет веха «${hint}»`}</small>
                </span>
              </label>
            );
          })}
        </fieldset>
        {confirming && <p className="warn">Начать заново? Текущая партия пропадёт.</p>}
        <button type="submit" className={live ? 'btn wide' : 'btn primary wide'}>
          {confirming ? 'Да, начать новую партию' : 'Новая партия'}
        </button>
      </form>
      <button type="button" className="btn wide" onClick={onShezhire}>
        Шежіре рода{legacy.shezhire.length ? ` · ${legacy.shezhire.length}` : ''}
      </button>
    </main>
  );
}
