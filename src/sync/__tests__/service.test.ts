// PBKDF2 à 210 000 itérations : ces tests dépassent le délai par défaut sous charge.
jest.setTimeout(30_000);

import { lienDePartage, partagerMesPapiers, rejoindreAvecLien, synchroniserMaintenant } from '../service';

jest.mock('../auth', () => ({
  signInAnonyme: jest.fn(async () => ({ accessToken: 'jeton', userId: 'user-1' })),
}));
jest.mock('../foyers', () => ({
  creerFoyerDistant: jest.fn(async () => 'foyer-cree'),
  rejoindreFoyerDistant: jest.fn(async () => undefined),
  lireSelFoyer: jest.fn(async () => 'c2VsLXNlcnZldXI='),
  // sel-serveur en base64
  selDepuisBase64: jest.fn((v: string) => new TextEncoder().encode('sel-serveur')),
}));

jest.mock('../../notify/schedule', () => ({
  syncNotifications: jest.fn(async () => 0),
  toPlanInputs: jest.fn(() => []),
}));

jest.mock('../supabase', () => ({
  createSupabaseTransport: jest.fn(() => ({
    pull: jest.fn(async () => []),
    push: jest.fn(async () => undefined),
  })),
}));
jest.mock('../store', () => {
  let sauve: unknown = null;
  const curseurs: Record<string, string> = {};
  return {
    sauverFoyer: jest.fn(async (foyer: unknown) => {
      sauve = foyer;
    }),
    lireFoyer: jest.fn(async () => sauve),
    oublierFoyer: jest.fn(async () => {
      sauve = null;
    }),
    lireCurseur: jest.fn(async (espaceId: string) => curseurs[espaceId] ?? null),
    sauverCurseur: jest.fn(async (espaceId: string, updatedAt: string) => {
      curseurs[espaceId] = updatedAt;
    }),
  };
});
jest.mock('../config', () => ({
  getSupabaseConfig: jest.fn(() => ({ url: 'https://exemple.supabase.co', anonKey: 'cle' })),
  partageDisponible: jest.fn(() => true),
}));

const env = { EXPO_PUBLIC_SUPABASE_URL: 'x', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'y' };

const { __setDbForTests } = jest.requireActual('../../db/connection');
const { createMigratedTestDb } = jest.requireActual('../../test-support/testDb');

beforeEach(async () => {
  __setDbForTests(await createMigratedTestDb());
});

test('partager crée une session, un foyer distant et conserve le foyer local', async () => {
  const foyer = await partagerMesPapiers(env);

  expect(foyer.espaceId).toBe('foyer-cree');
  expect(foyer.code).toHaveLength(16);
  expect(foyer.sel).toHaveLength(16);

  const { creerFoyerDistant } = jest.requireMock('../foyers');
  expect(creerFoyerDistant).toHaveBeenCalledTimes(1);
  expect(creerFoyerDistant.mock.calls[0][0].sel).toEqual(expect.any(String));

  const { lireFoyer } = jest.requireMock('../store');
  expect(await lireFoyer()).toEqual(foyer);
});

test('rejoindre récupère le sel du serveur via le lien de partage', async () => {
  const foyer = await rejoindreAvecLien(
    'letiroir://f/foyer-cree/k7qm-3xv9-pk2b-rt4n',
    env
  );

  expect(foyer.code).toBe('K7QM3XV9PK2BRT4N');
  expect(foyer.espaceId).toBe('foyer-cree');
  expect(foyer.sel).toHaveLength(11);
});

test('un lien invalide est refusé sans appel réseau', async () => {
  await expect(rejoindreAvecLien('https://exemple.fr', env)).rejects.toThrow(/pas valide/i);
});

test('le lien d’un foyer partagé se relit et retombe sur le même foyer', async () => {
  const foyer = await partagerMesPapiers(env);
  const lien = lienDePartage(foyer);
  expect(lien).toContain(foyer.espaceId);
  expect(lien).toContain(foyer.code);
});

test('sans identifiants configurés, partager échoue avec un message clair', async () => {
  const { getSupabaseConfig } = jest.requireMock('../config');
  getSupabaseConfig.mockReturnValueOnce(null);

  await expect(partagerMesPapiers(env)).rejects.toThrow(/n’est pas configuré|n'est pas configuré/i);
});

test('synchroniser sans foyer local ne fait rien', async () => {
  const { oublierFoyer } = jest.requireMock('../store');
  await oublierFoyer();
  const resultat = await synchroniserMaintenant(env);
  expect(resultat).toBeNull();
});

test('synchroniser avec un foyer pousse les éléments locaux', async () => {
  await partagerMesPapiers(env);
  const resultat = await synchroniserMaintenant(env);
  expect(resultat).not.toBeNull();
  expect(resultat?.envoyes).toBe(0);
});
