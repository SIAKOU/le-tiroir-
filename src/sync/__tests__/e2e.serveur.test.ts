/**
 * Preuve de bout en bout du partage, contre le vrai serveur.
 *
 * Ce fichier ne s'exécute que sur demande explicite :
 *
 *   SUPABASE_E2E=1 npx jest src/sync/__tests__/e2e.serveur.test.ts
 *
 * Il simule deux appareils distincts : le premier crée le foyer et y dépose un
 * document scellé avec la vraie cryptographie, le second rejoint le foyer par
 * lien, récupère le blob et le déchiffre. Un troisième, avec un mauvais code,
 * doit échouer à l'ouvrir.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { request } from 'undici';

/**
 * Adaptateur minimal `fetch` au-dessus d'`undici.request`.
 *
 * Le `fetch` global est mocké par jest-expo (statut indéfini) et le `fetch`
 * d'undici casse sur le ReadableStream du polyfill React Native. `request`
 * renvoie un corps texte sans flux, donc il fonctionne dans les deux mondes.
 */
const reseau = (async (url: string, init: RequestInit = {}) => {
  const { statusCode, body } = await request(url, {
    method: (init.method ?? 'GET') as 'GET' | 'POST',
    headers: (init.headers ?? {}) as Record<string, string>,
    body: init.body as string | undefined,
  });
  const texte = await body.text();
  return {
    ok: statusCode >= 200 && statusCode < 300,
    status: statusCode,
    json: async () => JSON.parse(texte),
    text: async () => texte,
  } as unknown as Response;
}) as unknown as typeof fetch;
// Sous jest-expo, le `fetch` global est un mock sans statut HTTP, et celui
// d'undici entre en conflit avec le ReadableStream du polyfill React Native.
// On utilise donc le client bas niveau d'undici, qui n'expose pas de flux.
import type { Element } from '../../db/elementRepo';
import { signInAnonyme } from '../auth';
import { getSupabaseConfig } from '../config';
import { decoderLienFoyer, encoderLienFoyer } from '../foyer';
import { creerFoyerDistant, lireSelFoyer, rejoindreFoyerDistant, selDepuisBase64 } from '../foyers';
import { bytesToBase64 } from '../base64';
import { cleFoyer, creerFoyerLocal, synchroniserFoyer } from '../partage';
import { createSupabaseTransport } from '../supabase';

jest.setTimeout(120_000);

const executer = process.env.SUPABASE_E2E === '1';
const decrire = executer ? describe : describe.skip;

function chargerEnv(): Record<string, string> {
  const contenu = readFileSync(resolve(__dirname, '../../../.env.local'), 'utf8');
  const env: Record<string, string> = {};
  for (const ligne of contenu.split(/\r?\n/)) {
    const egal = ligne.indexOf('=');
    if (egal > 0 && !ligne.trim().startsWith('#')) {
      env[ligne.slice(0, egal).trim()] = ligne.slice(egal + 1).trim();
    }
  }
  return env;
}

const elementFixture = (id: string, titre: string): Element => ({
  id,
  espaceId: 'a-remplacer',
  personneId: null,
  titre,
  type: 'identite',
  emetteur: 'Préfecture',
  dateEmission: '2026-03-14',
  dateEcheance: '2027-03-14',
  recurrence: 'aucune',
  montant: null,
  devise: 'EUR',
  emplacementOriginal: 'Tiroir du bureau',
  note: 'note privée qui ne doit jamais apparaître en clair côté serveur',
  creeLe: '2026-12-08T09:00:00.000Z',
  modifieLe: '2026-12-08T09:00:00.000Z',
});

decrire('partage réel entre deux appareils', () => {
  const env = executer ? chargerEnv() : {};
  const configBase = getSupabaseConfig(env);

  test('l’environnement est configuré', () => {
    expect(configBase).not.toBeNull();
  });

  test('un document scellé sur un appareil se déchiffre sur un autre', async () => {
    if (!configBase) throw new Error('Configuration Supabase absente.');
    const config = { ...configBase, fetchImpl: reseau };

    // --- Appareil A : crée le foyer et y dépose un document ---
    const sessionA = await signInAnonyme(config);
    const transportA = createSupabaseTransport({
      ...config,
      getAccessToken: async () => sessionA.accessToken,
    });

    const code = creerFoyerLocal('', undefined).code;
    const sel = creerFoyerLocal('', code).sel;
    const foyerId = await creerFoyerDistant({ config, session: sessionA, sel: bytesToBase64(sel) });
    const foyerA = { espaceId: foyerId, code, sel };

    const element = { ...elementFixture(`e2e-${Date.now()}`, 'Passeport Léa'), espaceId: foyerId };
    const envoi = await synchroniserFoyer({
      foyer: foyerA,
      transport: transportA,
      elementsLocaux: [element],
      appliquer: async () => undefined,
    });
    expect(envoi.envoyes).toBe(1);

    // --- Le serveur ne doit contenir aucune donnée lisible ---
    const brut = await (await reseau(
      `${config.url.replace(/\/$/, '')}/rest/v1/records?espace_id=eq.${foyerId}&select=blob`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${sessionA.accessToken}`,
        },
      }
    )).text();
    expect(brut).not.toContain('Passeport');
    expect(brut).not.toContain('Préfecture');
    expect(brut).not.toContain('note privée');

    // --- Appareil B : rejoint par lien et déchiffre ---
    const sessionB = await signInAnonyme(config);
    const lien = encoderLienFoyer(foyerId, code);
    const decode = decoderLienFoyer(lien);
    expect(decode).not.toBeNull();

    await rejoindreFoyerDistant({ config, session: sessionB, foyerId });
    const selServeur = await lireSelFoyer({ config, session: sessionB, foyerId });
    expect(selServeur).toBe(bytesToBase64(sel));

    const foyerB = {
      espaceId: foyerId,
      code: decode!.code,
      sel: selDepuisBase64(selServeur!),
    };
    expect(Array.from(cleFoyer(foyerB))).toEqual(Array.from(cleFoyer(foyerA)));

    const transportB = createSupabaseTransport({
      ...config,
      getAccessToken: async () => sessionB.accessToken,
    });
    const recus: Element[] = [];
    const reception = await synchroniserFoyer({
      foyer: foyerB,
      transport: transportB,
      elementsLocaux: [],
      appliquer: async e => {
        recus.push(e);
      },
    });

    expect(reception.appliques).toBe(1);
    expect(recus[0].titre).toBe('Passeport Léa');
    expect(recus[0].note).toContain('note privée');

    // --- Appareil C : membre du foyer mais mauvais code ---
    const sessionC = await signInAnonyme(config);
    await rejoindreFoyerDistant({ config, session: sessionC, foyerId });
    const foyerIntrus = {
      espaceId: foyerId,
      code: creerFoyerLocal('', undefined).code,
      sel: selDepuisBase64(selServeur!),
    };
    const transportC = createSupabaseTransport({
      ...config,
      getAccessToken: async () => sessionC.accessToken,
    });
    const vus: Element[] = [];
    const tentative = await synchroniserFoyer({
      foyer: foyerIntrus,
      transport: transportC,
      elementsLocaux: [],
      appliquer: async e => {
        vus.push(e);
      },
    });

    expect(vus).toEqual([]);
    expect(tentative.ignores).toBeGreaterThan(0);
  });
});
