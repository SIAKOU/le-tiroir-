import { bytesToBase64 } from '../base64';
import { createSupabaseTransport } from '../supabase';

const config = { url: 'https://exemple.supabase.co/', anonKey: 'cle-anonyme' };

const reponse = (corps: unknown, ok = true, status = 200) =>
  ({
    ok,
    status,
    json: async () => corps,
    text: async () => JSON.stringify(corps),
  }) as unknown as Response;

test('pull interroge le bon espace avec la clé anonyme', async () => {
  const appels: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    appels.push({ url, init });
    return reponse([]);
  }) as unknown as typeof fetch;

  const transport = createSupabaseTransport({ ...config, fetchImpl });
  await transport.pull('foyer-1', null);

  expect(appels[0].url).toContain('https://exemple.supabase.co/rest/v1/records?');
  expect(appels[0].url).toContain('espace_id=eq.foyer-1');
  expect((appels[0].init.headers as Record<string, string>).apikey).toBe('cle-anonyme');
  expect((appels[0].init.headers as Record<string, string>).Authorization).toBe(
    'Bearer cle-anonyme'
  );
});

test('pull ne demande que le delta quand un horodatage est fourni', async () => {
  let urlAppelee = '';
  const fetchImpl = (async (url: string) => {
    urlAppelee = url;
    return reponse([]);
  }) as unknown as typeof fetch;

  await createSupabaseTransport({ ...config, fetchImpl }).pull(
    'foyer-1',
    '2026-12-08T10:00:00.000Z'
  );
  expect(urlAppelee).toContain('updated_at=gt.');
});

test('pull reconstruit des enregistrements scellés avec leur blob', async () => {
  const blob = new Uint8Array([7, 8, 9]);
  const fetchImpl = (async () =>
    reponse([
      {
        id: 'a',
        espace_id: 'foyer-1',
        updated_at: '2026-12-08T10:00:00.000Z',
        deleted: false,
        blob: bytesToBase64(blob),
      },
    ])) as unknown as typeof fetch;

  const records = await createSupabaseTransport({ ...config, fetchImpl }).pull('foyer-1', null);
  expect(records).toHaveLength(1);
  expect(records[0].id).toBe('a');
  expect(records[0].espaceId).toBe('foyer-1');
  expect(records[0].deleted).toBe(false);
  expect(Array.from(records[0].blob)).toEqual([7, 8, 9]);
});

test('push fait un upsert et transmet le blob en base64', async () => {
  let corps: unknown = null;
  let entetes: Record<string, string> = {};
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    entetes = init.headers as Record<string, string>;
    corps = JSON.parse(String(init.body));
    return reponse(null, true, 201);
  }) as unknown as typeof fetch;

  await createSupabaseTransport({ ...config, fetchImpl }).push([
    {
      id: 'a',
      espaceId: 'foyer-1',
      updatedAt: '2026-12-08T10:00:00.000Z',
      deleted: false,
      blob: new Uint8Array([1, 2, 3]),
    },
  ]);

  expect(entetes.Prefer).toContain('resolution=merge-duplicates');
  expect(corps).toEqual([
    {
      id: 'a',
      espace_id: 'foyer-1',
      updated_at: '2026-12-08T10:00:00.000Z',
      deleted: false,
      blob: bytesToBase64(new Uint8Array([1, 2, 3])),
    },
  ]);
});

test('push sans enregistrement n’appelle pas le réseau', async () => {
  let appels = 0;
  const fetchImpl = (async () => {
    appels += 1;
    return reponse(null);
  }) as unknown as typeof fetch;

  await createSupabaseTransport({ ...config, fetchImpl }).push([]);
  expect(appels).toBe(0);
});

test('une réponse en erreur lève un message lisible', async () => {
  const fetchImpl = (async () =>
    reponse({ message: 'permission denied' }, false, 403)) as unknown as typeof fetch;

  await expect(
    createSupabaseTransport({ ...config, fetchImpl }).pull('foyer-1', null)
  ).rejects.toThrow(/403/);
});

test('utilise le jeton de session comme Bearer, pas la clé publiable', async () => {
  let entetes: Record<string, string> = {};
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    entetes = init.headers as Record<string, string>;
    return reponse([]);
  }) as unknown as typeof fetch;

  const transport = createSupabaseTransport({
    ...config,
    fetchImpl,
    getAccessToken: async () => 'jeton-session',
  });
  await transport.pull('foyer-1', null);

  expect(entetes.Authorization).toBe('Bearer jeton-session');
  expect(entetes.apikey).toBe('cle-anonyme');
});
