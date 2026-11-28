import { expect, test } from 'vitest';
import { applyAction, checkRuin, listActions } from './actions';
import { createRng } from './rng';
import { makeState } from './testState';
import { GameError, type GameState } from './types';

const herd = (h: Partial<GameState['herd']>) => ({ sheep: 0, horse: 0, camel: 0, cow: 0, ...h });

test('обмен: 7 лошадей → 37 овец (42 − 10 %, вниз)', () => {
  const s = makeState({ season: 'summer', herd: herd({ horse: 7 }), actionsLeft: 2 });
  const n = applyAction(s, 'trade', { give: 'horse', count: 7, get: 'sheep' }, createRng(1));
  expect(n.herd).toMatchObject({ horse: 0, sheep: 37 });
  expect(n.actionsLeft).toBe(1);
});

test('обмен, который даёт 0 голов, отклоняется', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 5 }) });
  expect(() => applyAction(s, 'trade', { give: 'sheep', count: 5, get: 'camel' }, createRng(1))).toThrow(GameError);
});

test('обмен больше, чем есть, отклоняется без изменений', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 5 }) });
  expect(() => applyAction(s, 'trade', { give: 'sheep', count: 50, get: 'horse' }, createRng(1))).toThrow(GameError);
  expect(s.herd.sheep).toBe(5);
});

test('без действий в запасе ничего нельзя, причина объяснена', () => {
  const s = makeState({ actionsLeft: 0 });
  expect(listActions(s).every((a) => !a.available && a.reason)).toBe(true);
  expect(() => applyAction(s, 'makeHay', undefined, createRng(1))).toThrow(GameError);
});

test('летом косят сено, зимой нельзя', () => {
  const summer = applyAction(makeState({ season: 'summer' }), 'makeHay', undefined, createRng(1));
  expect(summer.stock.hay).toBeGreaterThan(0);
  const winter = makeState({ season: 'winter' });
  expect(listActions(winter).find((a) => a.id === 'makeHay')!.available).toBe(false);
  expect(() => applyAction(winter, 'makeHay', undefined, createRng(1))).toThrow(GameError);
});

test('юрта не строится без войлока, состояние не меняется', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 500 }), stock: { hay: 0, food: 0, wool: 0, felt: 0 } });
  expect(listActions(s).find((a) => a.id === 'buildYurt')!.reason).toBeTruthy();
  expect(() => applyAction(s, 'buildYurt', undefined, createRng(1))).toThrow(GameError);
  expect(s.yurt).toBe(0);
});

test('юрта строится из войлока и овец', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 50 }), stock: { hay: 0, food: 0, wool: 0, felt: 10 } });
  const n = applyAction(s, 'buildYurt', undefined, createRng(1));
  expect(n.yurt).toBe(1);
  expect(n.stock.felt).toBe(4);
  expect(n.herd.sheep).toBe(40);
});

test('войлок валяют из шерсти', () => {
  const s = makeState({ season: 'autumn', stock: { hay: 0, food: 0, wool: 30, felt: 0 } });
  const n = applyAction(s, 'makeFelt', undefined, createRng(1));
  expect(n.stock.felt).toBeGreaterThan(0);
  expect(n.stock.wool + n.stock.felt).toBe(30);
});

test('соғым осенью: скот → еда', () => {
  const s = makeState({ season: 'autumn', herd: herd({ sheep: 10, cow: 2 }) });
  const n = applyAction(s, 'sogym', { species: 'cow', count: 1 }, createRng(1));
  expect(n.herd.cow).toBe(1);
  expect(n.stock.food).toBe(4);
});

test('гости поднимают бедел за овец', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 50 }), bedel: 10 });
  const n = applyAction(s, 'hostGuests', undefined, createRng(1));
  expect(n.bedel).toBeGreaterThan(10);
  expect(n.herd.sheep).toBeLessThan(50);
});

test('сватовство заполняет кандидаток', () => {
  const s = makeState({ season: 'summer', year: 3, yurt: 1 });
  const n = applyAction(s, 'startCourtship', undefined, createRng(1));
  expect(n.courtship).toHaveLength(3);
});

test('в малаях видны только действия малая', () => {
  const s = makeState({ phase: 'malai', malai: { seasonsServed: 0, favor: 0 }, actionsLeft: 1 });
  expect(listActions(s).map((a) => a.id).sort()).toEqual(['askWage', 'leaveMaster', 'scout', 'sideJob', 'workHard']); // разведка — по поручению бая
});

test('уйти от хозяина можно при своём стаде ≥ 20 или после 8 сезонов', () => {
  const base = makeState({ phase: 'malai', malai: { seasonsServed: 2, favor: 0 }, actionsLeft: 1 });
  expect(listActions(base).find((a) => a.id === 'leaveMaster')!.available).toBe(false);
  const rich = { ...base, herd: herd({ sheep: 20 }) };
  expect(applyAction(rich, 'leaveMaster', undefined, createRng(1)).phase).toBe('own');
  const veteran = { ...base, malai: { seasonsServed: 8, favor: 0 } };
  const left = applyAction(veteran, 'leaveMaster', undefined, createRng(1));
  expect(left.phase).toBe('own');
  expect(left.malai).toBeNull();
});

test('старание поднимает расположение хозяина', () => {
  const s = makeState({ phase: 'malai', malai: { seasonsServed: 0, favor: 0 }, actionsLeft: 1 });
  expect(applyAction(s, 'workHard', undefined, createRng(1)).malai!.favor).toBe(1);
});

test('разорение возвращает в малаи', () => {
  const s = makeState({ phase: 'own', season: 'winter', herd: herd({ sheep: 1 }) });
  const n = checkRuin(s);
  expect(n.phase).toBe('malai');
  expect(n.malai).toEqual({ seasonsServed: 0, favor: 0 });
  expect(n.log.at(-1)!.text).toMatch(/малаи/);
});

test('без разорения ничего не меняется', () => {
  const s = makeState({ phase: 'own', herd: herd({ sheep: 30 }) });
  expect(checkRuin(s)).toBe(s);
});

test('мелкие платежи идут овцами: угощение не забирает единственного верблюда', () => {
  const s = makeState({ season: 'summer', yurt: 2, herd: herd({ sheep: 20, camel: 1, horse: 2 }) });
  const n = applyAction(s, 'hostGuests', undefined, createRng(1));
  expect(n.herd.camel).toBe(1);
  expect(n.herd.horse).toBe(2);
  expect(n.herd.sheep).toBe(12);
});

test('юрта в 4 қанат оплачивается овцами, а не верблюдом', () => {
  const s = makeState({ season: 'summer', herd: herd({ sheep: 15, camel: 1 }), stock: { hay: 0, food: 0, wool: 0, felt: 10 } });
  const n = applyAction(s, 'buildYurt', undefined, createRng(1));
  expect(n.herd).toEqual(herd({ sheep: 5, camel: 1 }));
});
