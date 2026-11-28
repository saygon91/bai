import { expect, test } from 'vitest';
import { dispatch, newGame } from '../engine/game';
import { chunk, deserialize, serialize, unchunk } from './save';

test('roundtrip сохранения посреди события: та же карточка, тот же rng', () => {
  const s = newGame({ seed: 3, heroName: 'А', heroRu: 'argyn' });
  expect(s.pending.length).toBeGreaterThan(0);
  const restored = deserialize(serialize(s))!;
  expect(restored).toEqual(s);
  expect(dispatch(restored, { type: 'resolveEvent', choiceIndex: 0 })).toEqual(dispatch(s, { type: 'resolveEvent', choiceIndex: 0 }));
});

test.each([null, '', '{', '{"v":2,"state":{}}', '{"v":1,"state":{"herd":null}}', '"строка"', '{"v":1}', '[]'])('мусор %s → null', (raw) => {
  expect(deserialize(raw as string | null)).toBeNull();
});

test('chunk/unchunk большого состояния без потерь, куски ≤ 4000', () => {
  const raw = 'қ'.repeat(25000) + 'x';
  const parts = chunk(raw);
  parts.forEach((p) => expect(p.length).toBeLessThanOrEqual(4000));
  expect(unchunk(parts)).toBe(raw);
  expect(chunk('')).toEqual(['']);
});

const wrap = (state: unknown) => JSON.stringify({ v: 2, savedAt: 1, state });
const good = () => newGame({ seed: 4, heroName: 'А', heroRu: 'argyn' });

test('сохранение без героя или матери отвергается', () => {
  const s = good();
  const { p1: _hero, ...rest } = s.people;
  expect(deserialize(wrap({ ...s, people: rest }))).toBeNull();
  const { p2: _mother, ...noMother } = s.people;
  expect(deserialize(wrap({ ...s, people: noMother }))).toBeNull();
});

test('неизвестный сезон, фаза или нечисловые запасы отвергаются', () => {
  const s = good();
  expect(deserialize(wrap({ ...s, season: 'monsoon' }))).toBeNull();
  expect(deserialize(wrap({ ...s, phase: 'emperor' }))).toBeNull();
  expect(deserialize(wrap({ ...s, stock: { ...s.stock, hay: 'много' } }))).toBeNull();
});

test('неизвестные карточки и области выбрасываются, игра не застревает', () => {
  const s = { ...good(), phase: 'own' as const, season: 'summer' as const, pending: [{ cardId: 'удалённая' }], regionId: 'нет-такой', qystauRegion: 'тоже-нет' };
  const r = deserialize(wrap(s))!;
  expect(r.pending).toEqual([]);
  expect(r.regionId).toBe('arys');
  expect(r.qystauRegion).toBeNull();
  expect(r.revealed).toContain('arys');
  expect(() => dispatch(r, { type: 'endSeason' })).not.toThrow();
});

test('сохранение формата v1 (этап 1) не загружается', () => {
  const s = good();
  expect(deserialize(JSON.stringify({ v: 1, savedAt: 1, state: { ...s, version: 1 } }))).toBeNull();
});

test('roundtrip v2 сохраняет мир, туман и зверей', () => {
  const s = good();
  const r = deserialize(serialize(s))!;
  expect(r.world).toEqual(s.world);
  expect(r.revealed).toEqual(s.revealed);
  expect(r.wolves).toEqual(s.wolves);
  expect(JSON.parse(serialize(s)).v).toBe(2);
});

test('сохранение без новых полей v2 или с неизвестными id чинится, а не роняет ход', () => {
  const s = good();
  const broken = {
    ...s,
    wolves: [{ id: 'w', regionId: 'нет-такой', hunger: 0 }, { id: 'w2', regionId: 'arys', hunger: 0 }],
    saiga: { regionId: 'нет-такой', size: 100 },
    milestones: undefined,
    knowledge: ['reeds', 'удалённый-признак'],
    wells: ['нет-такой'],
    zhutRegions: undefined,
    world: { ...s.world, regions: { arys: s.world.regions.arys }, signs: { arys: ['reeds', 'удалённый'] } },
  };
  const r = deserialize(wrap(broken))!;
  expect(r).not.toBeNull();
  expect(r.wolves.map((w) => w.regionId)).toEqual(['arys']);
  expect(r.saiga).toBeNull();
  expect(r.milestones).toEqual([]);
  expect(r.knowledge).toEqual(['reeds']);
  expect(r.wells).toEqual([]);
  expect(r.world.signs.arys).toEqual(['reeds']);
  expect(Object.keys(r.world.regions).length).toBeGreaterThan(30);
  let t = r;
  for (let i = 0; i < 8; i++) {
    while (t.pending.length) t = dispatch(t, { type: 'resolveEvent', choiceIndex: 1 });
    t = dispatch(t, { type: 'endSeason' });
  }
  expect(t.turn).toBe(r.turn + 8);
});
