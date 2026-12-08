/**
 * Transport Supabase (PostgREST).
 *
 * Aucune dépendance : un `fetch` et des en-têtes. Les blobs voyagent en base64
 * dans une colonne texte, ce qui évite les conversions hexadécimales de
 * PostgREST sur `bytea`.
 */
import { base64ToBytes, bytesToBase64 } from './base64';
import type { SealedRecord } from './envelope';
import type { SyncTransport } from './engine';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  fetchImpl?: typeof fetch;
  /**
   * Fournit le jeton de la session en cours. Les politiques RLS s'appuient sur
   * `auth.uid()` : sans jeton de session, la clé publiable seule ne donne accès
   * à rien.
   */
  getAccessToken?: () => Promise<string>;
}

interface RecordRow {
  id: string;
  espace_id: string;
  updated_at: string;
  deleted: boolean;
  blob: string;
}

async function enTetes(config: SupabaseConfig): Promise<Record<string, string>> {
  const jeton = config.getAccessToken ? await config.getAccessToken() : config.anonKey;
  return {
    apikey: config.anonKey,
    Authorization: `Bearer ${jeton}`,
    'Content-Type': 'application/json',
  };
}

const verifierReponse = async (reponse: Response, action: string): Promise<void> => {
  if (!reponse.ok) {
    const corps = await reponse.text().catch(() => '');
    throw new Error(`Synchronisation ${action} refusée (${reponse.status}) ${corps}`.trim());
  }
};

/** Construit le transport de synchronisation adossé à Supabase. */
export function createSupabaseTransport(config: SupabaseConfig): SyncTransport {
  const fetchImpl = config.fetchImpl ?? fetch;
  const base = config.url.replace(/\/$/, '');

  return {
    async pull(espaceId: string, since: string | null): Promise<SealedRecord[]> {
      const parametres = new URLSearchParams({
        espace_id: `eq.${espaceId}`,
        select: 'id,espace_id,updated_at,deleted,blob',
        order: 'updated_at.asc',
      });
      if (since) {
        parametres.set('updated_at', `gt.${since}`);
      }

      const reponse = await fetchImpl(`${base}/rest/v1/records?${parametres.toString()}`, {
        method: 'GET',
        headers: await enTetes(config),
      });
      await verifierReponse(reponse, 'pull');

      const lignes = (await reponse.json()) as RecordRow[];
      return lignes.map(ligne => ({
        id: ligne.id,
        espaceId: ligne.espace_id,
        updatedAt: ligne.updated_at,
        deleted: Boolean(ligne.deleted),
        blob: base64ToBytes(ligne.blob),
      }));
    },

    async push(records: SealedRecord[]): Promise<void> {
      if (records.length === 0) return;

      const corps = records.map(record => ({
        id: record.id,
        espace_id: record.espaceId,
        updated_at: record.updatedAt,
        deleted: record.deleted,
        blob: bytesToBase64(record.blob),
      }));

      const reponse = await fetchImpl(`${base}/rest/v1/records`, {
        method: 'POST',
        headers: {
          ...(await enTetes(config)),
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(corps),
      });
      await verifierReponse(reponse, 'push');
    },
  };
}
