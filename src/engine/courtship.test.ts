import { expect, test } from 'vitest';
import { canStartCourtship, courtshipCandidates, marry, payInHeads } from './courtship';
import { herdValue } from './herd';
import { wife } from './people';
import { createRng } from './rng';
import { makeState } from './testState';
import { GameError } from './types';

test('невесту из своего рода взять нельзя', () => {
  const s = makeState({
    courtship: [{ id: 'b1', name: 'Айша', ru: 'argyn', traits: [], price: 10, allowed: false }],
    herd: { sheep: 500, horse: 0, camel: 0, cow: 0 },
  });
  expect(() => marry(s, 'b1')).toThrow(/жеті ата/);
});

test('без қалың мал не женишься', () => {
  const s = makeState({
    courtship: [{ id: 'b1', name: 'Айша', ru: 'qypshaq', traits: [], price: 100, allowed: true }],
    herd: { sheep: 20, horse: 2, camel: 0, cow: 0 },
  });
  expect(() => marry(s, 'b1')).toThrow(GameError);
});

test('неизвестную невесту взять нельзя', () => {
  expect(() => marry(makeState({ courtship: [] }), 'zz')).toThrow(GameError);
});

test('қалың мал списывается целыми головами, жена появляется, courtship сброшен', () => {
  const s = makeState({
    courtship: [{ id: 'b1', name: 'Айша', ru: 'qypshaq', traits: ['craftswoman'], price: 50, allowed: true }],
    herd: { sheep: 20, horse: 10, camel: 1, cow: 0 },
  });
  const n = marry(s, 'b1');
  const paid = herdValue(s.herd) - herdValue(n.herd);
  expect(paid).toBeGreaterThanOrEqual(50);
  expect(paid).toBeLessThan(50 + 8);
  expect(n.herd.sheep).toBe(20); // сначала крупный скот — отару, на которой держится приплод, не трогают
  expect(n.herd.camel).toBe(0);
  expect(wife(n)?.name).toBe('Айша');
  expect(wife(n)?.traits).toEqual(['craftswoman']);
  expect(n.courtship).toBeNull();
  expect(s.courtship).not.toBeNull();
});

test('кандидатки: 3, разрешённые — из чужих родов, все роды разные', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const c = courtshipCandidates(makeState({ year: 3 }), createRng(seed));
    expect(c).toHaveLength(3);
    expect(new Set(c.map((b) => b.ru)).size).toBe(3);
    for (const b of c) {
      expect(b.allowed).toBe(b.ru !== 'argyn');
      expect(b.price).toBeGreaterThan(0);
      expect(Number.isInteger(b.price)).toBe(true);
    }
    expect(c.filter((b) => !b.allowed).length).toBeLessThanOrEqual(1);
  }
});

test('сватовство: от 18 лет, своё хозяйство, юрта, без жены', () => {
  expect(canStartCourtship(makeState({ year: 1, yurt: 1 })).ok).toBe(false); // 17 лет
  expect(canStartCourtship(makeState({ year: 2, yurt: 0 })).ok).toBe(false);
  expect(canStartCourtship(makeState({ year: 2, yurt: 1, phase: 'malai' })).ok).toBe(false);
  const ok = canStartCourtship(makeState({ year: 2, yurt: 1 }));
  expect(ok).toEqual({ ok: true });
  expect(canStartCourtship(makeState({ year: 2, yurt: 0 })).reason).toBeTruthy();
});

test('payInHeads: мелкий платёж — сначала овцы, крупный — сначала крупный скот; переплата самой дешёвой головой', () => {
  const h = { sheep: 10, horse: 2, camel: 1, cow: 1 };
  expect(payInHeads(h, 5)).toEqual({ sheep: 5, horse: 2, camel: 1, cow: 1 });
  expect(payInHeads(h, 12, 'large')).toEqual({ sheep: 10, horse: 2, camel: 0, cow: 0 }); // верблюд 8 + корова 4
  // овец не хватает: 10 овец + корова (4) = 14 ≥ 13, переплата 1
  expect(payInHeads(h, 13)).toEqual({ sheep: 0, horse: 2, camel: 1, cow: 0 });
});
