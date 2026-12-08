import { formatEcheance } from '../lib/date';

test('affiche une date au format français', () => {
  expect(formatEcheance(new Date(2027, 2, 31))).toBe('31/03/2027');
});
