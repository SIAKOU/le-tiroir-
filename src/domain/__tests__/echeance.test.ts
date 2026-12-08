import { defaultDelais, joursRestants, nextOccurrence, urgence } from '../echeance';

test('les titres d’identité sont rappelés 90 jours avant', () => {
  expect(defaultDelais('identite')).toEqual([90]);
  expect(defaultDelais('attestation')).toEqual([30]);
});

test('une échéance annuelle dépassée passe à l’année suivante', () => {
  expect(nextOccurrence('2026-03-31', 'annuelle', new Date(2026, 3, 5))).toBe('2027-03-31');
});

test('une échéance mensuelle le 31 gère les mois courts', () => {
  expect(nextOccurrence('2026-01-31', 'mensuelle', new Date(2026, 1, 1))).toBe('2026-02-28');
});

test('une échéance à venir est renvoyée telle quelle', () => {
  expect(nextOccurrence('2027-03-14', 'aucune', new Date(2026, 11, 8))).toBe('2027-03-14');
});

test('une échéance passée sans récurrence ne se reproduit pas', () => {
  expect(nextOccurrence('2026-01-01', 'aucune', new Date(2026, 11, 8))).toBeNull();
});

test('le 31 mars ne glisse pas au 30 à cause de l’heure d’été', () => {
  expect(joursRestants('2026-03-31', new Date(2026, 2, 29))).toBe(2);
});

test('les bandes d’urgence', () => {
  expect(urgence(-1)).toBe('retard');
  expect(urgence(4)).toBe('semaine');
  expect(urgence(20)).toBe('mois');
  expect(urgence(60)).toBe('ok');
});
