import { creerFoyerDistant, lireSelFoyer, rejoindreFoyerDistant } from '../foyers';

const config = { url: 'https://exemple.supabase.co', anonKey: 'cle-publiable' };
const session = { accessToken: 'jeton-session', userId: 'user-1' };

interface Appel {
  url: string;
  methode: string;
  corps: unknown;
  entetes: Record<string, string>;
}

function fauxServeur(reponses: unknown[]) {
  const appels: Appel[] = [];
  let index = 0;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    appels.push({
      url,
      methode: init.method ?? 'GET',
      corps: init.body ? JSON.parse(String(init.body)) : null,
      entetes: init.headers as Record<string, string>,
    });
    const corps = reponses[index++] ?? [];
    return {
      ok: true,
      status: 201,
      json: async () => corps,
      text: async () => JSON.stringify(corps),
    } as unknown as Response;
  }) as unknown as typeof fetch;
  return { appels, fetchImpl };
}

test('créer un foyer insère le foyer puis l’appartenance', async () => {
  const { appels, fetchImpl } = fauxServeur([[{ id: 'foyer-1' }], []]);

  const foyerId = await creerFoyerDistant({
    config: { ...config, fetchImpl },
    session,
    sel: 'c2VsLTE2LW9jdGV0cw==',
  });

  expect(foyerId).toBe('foyer-1');
  expect(appels[0].url).toContain('/rest/v1/foyers');
  expect(appels[0].methode).toBe('POST');
  expect(appels[0].corps).toEqual({ sel: 'c2VsLTE2LW9jdGV0cw==' });
  expect(appels[1].url).toContain('/rest/v1/membres');
  expect(appels[1].corps).toEqual({ foyer_id: 'foyer-1', user_id: 'user-1' });
});

test('les appels portent le jeton de session', async () => {
  const { appels, fetchImpl } = fauxServeur([[{ id: 'foyer-1' }], []]);
  await creerFoyerDistant({ config: { ...config, fetchImpl }, session, sel: 'c2Vs' });
  expect(appels[0].entetes.Authorization).toBe('Bearer jeton-session');
});

test('rejoindre un foyer insère seulement l’appartenance', async () => {
  const { appels, fetchImpl } = fauxServeur([[]]);
  await rejoindreFoyerDistant({ config: { ...config, fetchImpl }, session, foyerId: 'foyer-9' });
  expect(appels).toHaveLength(1);
  expect(appels[0].corps).toEqual({ foyer_id: 'foyer-9', user_id: 'user-1' });
});

test('lire le sel d’un foyer distant', async () => {
  const { fetchImpl } = fauxServeur([[{ sel: 'c2VsLTE2' }]]);
  const sel = await lireSelFoyer({ config: { ...config, fetchImpl }, session, foyerId: 'foyer-1' });
  expect(sel).toBe('c2VsLTE2');
});

test('un foyer inexistant ne renvoie pas de sel', async () => {
  const { fetchImpl } = fauxServeur([[]]);
  const sel = await lireSelFoyer({ config: { ...config, fetchImpl }, session, foyerId: 'absent' });
  expect(sel).toBeNull();
});
