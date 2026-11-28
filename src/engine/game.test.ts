import { expect, test } from 'vitest';
import { botStep } from './bot';
import { dispatch, newGame, summary } from './game';
import { herdValue } from './herd';
import { heroAge } from './people';
import { makeState } from './testState';
import { GameError, type GameState } from './types';

const fresh = (seed = 1) => newGame({ seed, heroName: 'Асан', heroRu: 'argyn' });

function clearPending(s: GameState): GameState {
  while (s.pending.length) s = dispatch(s, { type: 'resolveEvent', choiceIndex: 1 });
  return s;
}

test('newGame: малай, 16 лет, одна голова, весна, есть стоянка от хозяина и событие', () => {
  const s = fresh();
  expect(s.phase).toBe('malai');
  expect(heroAge(s)).toBe(16);
  expect(herdValue(s.herd)).toBe(1);
  expect(s.season).toBe('spring');
  expect(s.pastureId).not.toBeNull();
  expect(s.pending.length).toBeGreaterThanOrEqual(1);
  expect(s.malai).toEqual({ seasonsServed: 0, favor: 0 });
  expect(s.heroRu).toBe('argyn');
});

test('детерминизм: одинаковые сид и команды → одинаковое состояние', () => {
  const play = () => {
    let s = fresh(5);
    for (let i = 0; i < 300; i++) s = botStep(s);
    return s;
  };
  expect(play()).toEqual(play());
});

test('пока есть событие, кроме resolveEvent ничего нельзя', () => {
  const s = fresh();
  expect(() => dispatch(s, { type: 'endSeason' })).toThrow(GameError);
});

test('в своём хозяйстве нельзя закончить сезон без урочища', () => {
  const s = makeState({ phase: 'own', season: 'summer', pastureOptions: ['su-aqsu'], pastureId: null });
  expect(() => dispatch(s, { type: 'endSeason' })).toThrow(GameError);
  const chosen = dispatch(s, { type: 'choosePasture', pastureId: 'su-aqsu' });
  expect(chosen.pastureId).toBe('su-aqsu');
  expect(() => dispatch(s, { type: 'choosePasture', pastureId: 'su-zhetysu' })).toThrow(GameError);
});

test('после outcome любые команды отклоняются', () => {
  const s = makeState({ outcome: 'won', phase: 'ended' });
  expect(() => dispatch(s, { type: 'endSeason' })).toThrow(GameError);
});

test('после зимы год увеличивается, сезон весна, ходы считаются', () => {
  let s = clearPending(fresh());
  const startTurn = s.turn;
  for (let i = 0; i < 4; i++) s = clearPending(dispatch(s, { type: 'endSeason' }));
  expect(s.year).toBe(1);
  expect(s.season).toBe('spring');
  expect(s.turn).toBe(startTurn + 4);
});

test('в малаях стоянку выбирает хозяин, служба считается', () => {
  let s = clearPending(fresh());
  s = clearPending(dispatch(s, { type: 'endSeason' }));
  expect(s.pastureId).not.toBeNull();
  expect(s.malai!.seasonsServed).toBe(1);
  expect(() => dispatch(s, { type: 'choosePasture', pastureId: s.pastureId! })).toThrow(GameError);
});

test('сватовство не висит дольше сезона', () => {
  const s = makeState({
    phase: 'own',
    season: 'summer',
    pastureOptions: ['su-aqsu'],
    pastureId: 'su-aqsu',
    courtship: [{ id: 'b', name: 'А', ru: 'naiman', traits: [], price: 50, allowed: true }],
  });
  expect(clearPending(dispatch(s, { type: 'endSeason' })).courtship).toBeNull();
});

test('женитьба через dispatch пишет журнал', () => {
  const s = makeState({
    herd: { sheep: 100, horse: 0, camel: 0, cow: 0 },
    courtship: [{ id: 'b', name: 'Айша', ru: 'naiman', traits: [], price: 50, allowed: true }],
  });
  const n = dispatch(s, { type: 'marry', brideId: 'b' });
  expect(n.log.at(-1)!.text).toMatch(/Айша/);
});

test('в 70 лет партия заканчивается старостью', () => {
  const s = makeState({ year: 53, season: 'winter', phase: 'own', pastureOptions: ['qystau'], pastureId: 'qystau', herd: { sheep: 500, horse: 60, camel: 0, cow: 0 }, stock: { hay: 1000, food: 100, wool: 0, felt: 0 } });
  const n = dispatch(s, { type: 'endSeason' });
  expect(n.outcome).toBe('old_age');
  expect(n.phase).toBe('ended');
  expect(summary(n).outcome).toBe('old_age');
});

test('ас — дело сезона: без свободных дел нельзя, неудачная попытка тратит дело', () => {
  const base = makeState({
    turn: 40,
    season: 'summer',
    yurt: 4,
    bedel: 60,
    actionsLeft: 0,
    herd: { sheep: 2500, horse: 0, camel: 0, cow: 0 },
  });
  const s = { ...base, people: { ...base.people, p2: { ...base.people.p2, alive: false, deathTurn: 30 } } };
  expect(() => dispatch(s, { type: 'holdFeast', scale: 'great' })).toThrow(GameError);
  for (let seed = 1; seed < 100; seed++) {
    const n = dispatch({ ...s, actionsLeft: 2, rng: seed }, { type: 'holdFeast', scale: 'great' });
    if (!n.outcome) {
      expect(n.actionsLeft).toBe(1);
      return;
    }
  }
  throw new Error('не нашлось неудачного аса');
});
