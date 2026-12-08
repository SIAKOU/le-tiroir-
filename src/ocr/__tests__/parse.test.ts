import { extractDates, extractMontant, parseDocument } from '../parse';

const today = new Date(2026, 11, 8);

test('reconnaît les formats de date français courants', () => {
  expect(extractDates('Valable jusqu’au 14/03/2027')).toEqual(['2027-03-14']);
  expect(extractDates('expire le 1er mars 2027')).toEqual(['2027-03-01']);
  expect(extractDates('échéance 03/2027')).toEqual(['2027-03-01']);
  expect(extractDates('au 12.03.27')).toEqual(['2027-03-12']);
});

test('ne produit jamais de date invalide', () => {
  expect(extractDates('réf. 4567890123456789')).toEqual([]);
  expect(extractDates('le 31/02/2027')).toEqual([]);
  expect(extractDates('')).toEqual([]);
});

test('lit les montants dans les trois conventions', () => {
  expect(extractMontant('Total TTC 1 234,56 €')).toBe(1234.56);
  expect(extractMontant('Total 1.234,56 €')).toBe(1234.56);
  expect(extractMontant('€1,234.56')).toBe(1234.56);
  expect(extractMontant('aucun montant')).toBeNull();
});

test('déduit le type et garde la date la plus tardive comme échéance', () => {
  const p = parseDocument(
    'MAIF — Attestation d’assurance habitation\nContrat n°12345\nValable du 01/01/2026 au 31/12/2026\nCotisation 312,00 €',
    { today }
  );
  expect(p.emetteur).toBe('MAIF');
  expect(p.dateEcheance).toBe('2026-12-31');
  expect(p.montant).toBe(312);
});

test('un texte illisible renvoie des champs nuls, sans lever', () => {
  const p = parseDocument('###', { today });
  expect(p.dateEcheance).toBeNull();
  expect(p.titre).toBeNull();
});
