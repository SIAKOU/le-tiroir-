import { signInAnonyme } from '../auth';

const config = { url: 'https://exemple.supabase.co', anonKey: 'cle-publiable' };

const reponse = (corps: unknown, ok = true, status = 200) =>
  ({
    ok,
    status,
    json: async () => corps,
    text: async () => JSON.stringify(corps),
  }) as unknown as Response;

test('crée une session anonyme et renvoie le jeton et l’utilisateur', async () => {
  const fetchImpl = (async () =>
    reponse({
      access_token: 'jeton-session',
      user: { id: 'user-1' },
    })) as unknown as typeof fetch;

  const session = await signInAnonyme({ ...config, fetchImpl });
  expect(session).toEqual({ accessToken: 'jeton-session', userId: 'user-1' });
});

test('appelle bien /auth/v1/signup avec la clé publiable', async () => {
  let url = '';
  let entetes: Record<string, string> = {};
  const fetchImpl = (async (u: string, init: RequestInit) => {
    url = u;
    entetes = init.headers as Record<string, string>;
    return reponse({ access_token: 't', user: { id: 'u' } });
  }) as unknown as typeof fetch;

  await signInAnonyme({ ...config, fetchImpl });
  expect(url).toBe('https://exemple.supabase.co/auth/v1/signup');
  expect(entetes.apikey).toBe('cle-publiable');
});

test('explique clairement quand l’authentification anonyme est désactivée', async () => {
  const fetchImpl = (async () =>
    reponse(
      { error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' },
      false,
      422
    )) as unknown as typeof fetch;

  await expect(signInAnonyme({ ...config, fetchImpl })).rejects.toThrow(
    /authentification anonyme est désactivée/i
  );
});

test('une réponse sans jeton lève', async () => {
  const fetchImpl = (async () => reponse({ user: { id: 'u' } })) as unknown as typeof fetch;
  await expect(signInAnonyme({ ...config, fetchImpl })).rejects.toThrow();
});
