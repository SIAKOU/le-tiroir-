import { shouldRelock, SEUIL_REVERROUILLAGE_MS } from '../relock';

test('se reverrouille après 2 minutes en arrière-plan', () => {
  expect(shouldRelock(0, 119_999)).toBe(false);
  expect(shouldRelock(0, 120_000)).toBe(true);
});

test('un passage rapide en arrière-plan ne reverrouille pas', () => {
  expect(shouldRelock(1_000, 5_000)).toBe(false);
});

test('le seuil vaut bien deux minutes', () => {
  expect(SEUIL_REVERROUILLAGE_MS).toBe(120_000);
});
