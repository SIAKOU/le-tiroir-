// PBKDF2 à 210 000 itérations : ces tests dépassent le délai par défaut sous charge.
jest.setTimeout(30_000);

import type { Element } from '../../db/elementRepo';
import { sealElement } from '../envelope';
import { cleFoyer, creerFoyerLocal, synchroniserFoyer } from '../partage';
import type { SyncTransport } from '../engine';

const base: Element = {
  id: 'e1',
  espaceId: 'f1',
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
  creeLe: '2026-12-08T09:00:00.000Z',
  modifieLe: '2026-12-08T09:00:00.000Z',
};

test('un foyer créé normalise son code et possède un sel', () => {
  const foyer = creerFoyerLocal('f1', 'k7qm-3xv9-pk2b-rt4n');
  expect(foyer.espaceId).toBe('f1');
  expect(foyer.code).toBe('K7QM3XV9PK2BRT4N');
  expect(foyer.sel).toHaveLength(16);
});

test('deux appareils avec le même code et le même sel partagent la clé', () => {
  const a = creerFoyerLocal('f1');
  const b = { ...a, code: a.code.toLowerCase() };
  expect(Array.from(cleFoyer(a))).toEqual(Array.from(cleFoyer(b)));
});

test('un foyer voisin avec un autre sel ne peut pas lire les blobs', async () => {
  const foyer = creerFoyerLocal('f1');
  const intrus = { espaceId: 'f1', code: foyer.code, sel: new Uint8Array(16).fill(1) };

  const blob = sealElement(cleFoyer(foyer), base);
  const transport: SyncTransport = {
    pull: async () => [blob],
    push: async () => undefined,
  };

  const appliques: Element[] = [];
  const resultat = await synchroniserFoyer({
    foyer: intrus,
    transport,
    elementsLocaux: [],
    appliquer: async element => {
      appliques.push(element);
    },
  });

  expect(appliques).toEqual([]);
  expect(resultat.ignores).toBe(1);
});

test('un appareil du foyer récupère bien l’élément scellé par l’autre', async () => {
  const foyer = creerFoyerLocal('f1');
  const blob = sealElement(cleFoyer(foyer), base);

  const transport: SyncTransport = {
    pull: async () => [blob],
    push: async () => undefined,
  };

  const appliques: Element[] = [];
  await synchroniserFoyer({
    foyer,
    transport,
    elementsLocaux: [],
    appliquer: async element => {
      appliques.push(element);
    },
  });

  expect(appliques.map(e => e.titre)).toEqual(['Passeport']);
});
