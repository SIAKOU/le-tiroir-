import { newId } from '../id';

test('produit un identifiant au format UUID v4', () => {
  expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('deux appels ne donnent jamais le même identifiant', () => {
  const ids = new Set(Array.from({ length: 200 }, () => newId()));
  expect(ids.size).toBe(200);
});
