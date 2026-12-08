// PBKDF2 à 210 000 itérations : ces tests dépassent le délai par défaut sous charge.
jest.setTimeout(30_000);

import { deriveKey } from '../crypto';
import { openElement, sealElement } from '../envelope';
import { synchroniser, type SyncTransport } from '../engine';
import type { Element } from '../../db/elementRepo';

const cle = deriveKey('code-foyer-abc123', new Uint8Array(16).fill(5));

const base: Element = {
  id: 'local-1',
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
  creeLe: '2026-12-08T09:00:00.000Z',
  modifieLe: '2026-12-08T09:00:00.000Z',
};

function transportMemoire(distant: ReturnType<typeof sealElement>[]) {
  const pousses: ReturnType<typeof sealElement>[] = [];
  const transport: SyncTransport = {
    pull: async () => distant,
    push: async records => {
      pousses.push(...records);
    },
  };
  return { transport, pousses };
}

test('pousse un élément local inconnu du serveur', async () => {
  const { transport, pousses } = transportMemoire([]);
  const resultat = await synchroniser({
    cle,
    espaceId: 'perso',
    transport,
    elementsLocaux: [base],
    appliquer: jest.fn(async () => undefined),
    maintenant: () => '2026-12-08T12:00:00.000Z',
  });

  expect(resultat.envoyes).toBe(1);
  expect(pousses).toHaveLength(1);
  expect(pousses[0].id).toBe('local-1');
});

test('applique un élément distant inconnu en local, déchiffré', async () => {
  const distantElement: Element = { ...base, id: 'distant-1', titre: 'Assurance', modifieLe: '2026-12-09T09:00:00.000Z' };
  const { transport } = transportMemoire([sealElement(cle, distantElement)]);

  const appliques: Element[] = [];
  const resultat = await synchroniser({
    cle,
    espaceId: 'perso',
    transport,
    elementsLocaux: [],
    appliquer: async element => {
      appliques.push(element);
    },
    maintenant: () => '2026-12-09T12:00:00.000Z',
  });

  expect(resultat.appliques).toBe(1);
  expect(appliques[0].titre).toBe('Assurance');
});

test('un élément distant plus récent remplace la version locale', async () => {
  const distantElement: Element = { ...base, titre: 'Passeport (corrigé)', modifieLe: '2026-12-10T09:00:00.000Z' };
  const { transport, pousses } = transportMemoire([sealElement(cle, distantElement)]);

  const appliques: Element[] = [];
  await synchroniser({
    cle,
    espaceId: 'perso',
    transport,
    elementsLocaux: [base],
    appliquer: async element => {
      appliques.push(element);
    },
    maintenant: () => '2026-12-10T12:00:00.000Z',
  });

  expect(appliques.map(e => e.titre)).toEqual(['Passeport (corrigé)']);
  expect(pousses).toHaveLength(0);
});

test('une suppression distante retire l’élément en local', async () => {
  const tombeau = sealElement(cle, { ...base, modifieLe: '2026-12-10T09:00:00.000Z' }, { deleted: true });
  const { transport } = transportMemoire([tombeau]);

  const supprimes: string[] = [];
  await synchroniser({
    cle,
    espaceId: 'perso',
    transport,
    elementsLocaux: [base],
    appliquer: async () => undefined,
    supprimer: async id => {
      supprimes.push(id);
    },
    maintenant: () => '2026-12-10T12:00:00.000Z',
  });

  expect(supprimes).toEqual(['local-1']);
});

test('un blob indéchiffrable ne bloque pas les autres enregistrements', async () => {
  const autreCle = deriveKey('autre-code', new Uint8Array(16).fill(5));
  const corrompu = sealElement(autreCle, { ...base, id: 'x', modifieLe: '2026-12-10T09:00:00.000Z' });
  const valide = sealElement(cle, { ...base, id: 'y', modifieLe: '2026-12-10T09:00:00.000Z' });
  const { transport } = transportMemoire([corrompu, valide]);

  const appliques: string[] = [];
  const resultat = await synchroniser({
    cle,
    espaceId: 'perso',
    transport,
    elementsLocaux: [],
    appliquer: async element => {
      appliques.push(element.id);
    },
    maintenant: () => '2026-12-10T12:00:00.000Z',
  });

  expect(appliques).toEqual(['y']);
  expect(resultat.ignores).toBe(1);
});
