import { buildCsv } from '../exportAll';
import type { Element } from '../../db/elementRepo';

const element: Element = {
  id: 'e1',
  espaceId: 'perso',
  personneId: null,
  titre: 'Passeport',
  type: 'identite',
  emetteur: null,
  dateEmission: null,
  dateEcheance: '2027-03-14',
  recurrence: 'aucune',
  montant: null,
  devise: 'EUR',
  emplacementOriginal: null,
  note: null,
  creeLe: '2026-12-08T10:00:00.000Z',
  modifieLe: '2026-12-08T10:00:00.000Z',
};

test('le CSV est lisible par un Excel français', () => {
  const csv = buildCsv([element]);
  expect(csv.startsWith('\uFEFF')).toBe(true);
  expect(csv.split('\n')[0]).toBe('\uFEFFTitre;Type;Émetteur;Date d’échéance;Montant');
  expect(csv).toContain('Passeport;identite;;2027-03-14;');
});

test('un champ contenant un point-virgule est échappé', () => {
  const csv = buildCsv([{ ...element, titre: 'Assurance; habitation' }]);
  expect(csv).toContain('"Assurance; habitation"');
});

test('un champ contenant un guillemet est échappé par doublement', () => {
  const csv = buildCsv([{ ...element, titre: 'Facture "Darty"' }]);
  expect(csv).toContain('"Facture ""Darty"""');
});

test('un montant est écrit avec une virgule décimale', () => {
  const csv = buildCsv([{ ...element, montant: 312.5 }]);
  expect(csv).toContain(';312,50');
});
