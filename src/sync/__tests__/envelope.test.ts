// PBKDF2 à 210 000 itérations : ces tests dépassent le délai par défaut sous charge.
jest.setTimeout(30_000);

import { deriveKey } from '../crypto';
import { openElement, sealElement } from '../envelope';
import type { Element } from '../../db/elementRepo';

const cle = deriveKey('code-foyer-abc123', new Uint8Array(16).fill(5));

const element: Element = {
  id: 'e1',
  espaceId: 'perso',
  personneId: null,
  titre: 'Passeport Léa',
  type: 'identite',
  emetteur: 'Préfecture',
  dateEmission: '2026-03-14',
  dateEcheance: '2027-03-14',
  recurrence: 'aucune',
  montant: null,
  devise: 'EUR',
  emplacementOriginal: 'Tiroir du bureau',
  note: 'renouvellement possible dès décembre',
  creeLe: '2026-12-08T10:00:00.000Z',
  modifieLe: '2026-12-08T10:00:00.000Z',
};

test('un élément scellé se rouvre à l’identique', () => {
  const scelle = sealElement(cle, element);
  const rouvert = openElement(cle, scelle);
  expect(rouvert).toEqual(element);
});

test('le blob scellé ne contient aucune donnée en clair', () => {
  const scelle = sealElement(cle, element);
  const brut = new TextDecoder('utf-8', { fatal: false }).decode(scelle.blob);
  expect(brut).not.toContain('Passeport');
  expect(brut).not.toContain('Préfecture');
  expect(brut).not.toContain('Tiroir');
});

test('l’enveloppe expose seulement ce qui sert à router', () => {
  const scelle = sealElement(cle, element);
  expect(scelle.id).toBe('e1');
  expect(scelle.espaceId).toBe('perso');
  expect(scelle.updatedAt).toBe('2026-12-08T10:00:00.000Z');
  expect(Object.keys(scelle).sort()).toEqual(['blob', 'deleted', 'espaceId', 'id', 'updatedAt']);
});

test('une mauvaise clé ne rouvre pas un élément', () => {
  const scelle = sealElement(cle, element);
  const autreCle = deriveKey('autre-foyer', new Uint8Array(16).fill(5));
  expect(() => openElement(autreCle, scelle)).toThrow();
});

test('une suppression voyage comme un tombeau', () => {
  const scelle = sealElement(cle, element, { deleted: true });
  expect(scelle.deleted).toBe(true);
  expect(openElement(cle, scelle)).toEqual(element);
});
