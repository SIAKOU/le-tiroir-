/**
 * Cycle de vie d'un foyer côté serveur.
 *
 * Un foyer est une ligne dans `foyers` (qui porte le sel public) et une
 * appartenance dans `membres`. Rien d'autre ne circule en clair : le serveur
 * ignore le code de partage comme le contenu des papiers.
 */
import { base64ToBytes } from './base64';
import type { Session } from './auth';
import type { SupabaseConfig } from './supabase';

export interface FoyersConfig {
  config: SupabaseConfig;
  session: Session;
}

const base = (config: SupabaseConfig) => config.url.replace(/\/$/, '');

const entetes = (config: SupabaseConfig, session: Session): Record<string, string> => ({
  apikey: config.anonKey,
  Authorization: `Bearer ${session.accessToken}`,
  'Content-Type': 'application/json',
});

const verifier = async (reponse: Response, action: string): Promise<void> => {
  if (reponse.ok) return;
  const corps = await reponse.text().catch(() => '');
  throw new Error(`Foyer : ${action} refusé (${reponse.status}) ${corps}`.trim());
};

/**
 * Crée le foyer et y rattache l'utilisateur, en une seule transaction.
 *
 * On passe par la fonction SQL `creer_foyer` et non par deux insertions : un
 * `INSERT ... RETURNING` fait appliquer la politique SELECT à la ligne renvoyée,
 * et cette politique exige d'être déjà membre — impossible avant la seconde
 * insertion. La fonction fait tout côté serveur et ne renvoie que l'identifiant.
 */
export async function creerFoyerDistant(
  options: FoyersConfig & { sel: string }
): Promise<string> {
  const { config, session, sel } = options;
  const fetchImpl = config.fetchImpl ?? fetch;

  const reponse = await fetchImpl(`${base(config)}/rest/v1/rpc/creer_foyer`, {
    method: 'POST',
    headers: { ...entetes(config, session), Prefer: 'return=representation' },
    body: JSON.stringify({ p_sel: sel }),
  });
  await verifier(reponse, 'création');

  const foyerId = (await reponse.json()) as string | null;
  if (typeof foyerId !== 'string' || foyerId.length === 0) {
    throw new Error("Foyer : le serveur n'a pas renvoyé d'identifiant.");
  }
  return foyerId;
}

/** Rattache l'utilisateur courant à un foyer existant, via la fonction serveur. */
export async function rejoindreFoyerDistant(
  options: FoyersConfig & { foyerId: string }
): Promise<void> {
  const { config, session, foyerId } = options;
  const fetchImpl = config.fetchImpl ?? fetch;

  const reponse = await fetchImpl(`${base(config)}/rest/v1/rpc/rejoindre_foyer`, {
    method: 'POST',
    headers: entetes(config, session),
    body: JSON.stringify({ p_foyer_id: foyerId }),
  });
  await verifier(reponse, 'adhésion');
}

/** Récupère le sel public d'un foyer, ou `null` s'il n'existe pas. */
export async function lireSelFoyer(
  options: FoyersConfig & { foyerId: string }
): Promise<string | null> {
  const { config, session, foyerId } = options;
  const fetchImpl = config.fetchImpl ?? fetch;

  const reponse = await fetchImpl(
    `${base(config)}/rest/v1/foyers?id=eq.${encodeURIComponent(foyerId)}&select=sel`,
    { method: 'GET', headers: entetes(config, session) }
  );
  await verifier(reponse, 'lecture du sel');

  const lignes = (await reponse.json()) as { sel?: string }[];
  return lignes[0]?.sel ?? null;
}

/** Décode un sel transporté en base64. */
export const selDepuisBase64 = (sel: string): Uint8Array => base64ToBytes(sel);
