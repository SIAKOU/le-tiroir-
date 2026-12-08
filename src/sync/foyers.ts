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

/** Crée le foyer, y rattache l'utilisateur, et renvoie l'identifiant du foyer. */
export async function creerFoyerDistant(
  options: FoyersConfig & { sel: string }
): Promise<string> {
  const { config, session, sel } = options;
  const fetchImpl = config.fetchImpl ?? fetch;

  const creation = await fetchImpl(`${base(config)}/rest/v1/foyers`, {
    method: 'POST',
    headers: { ...entetes(config, session), Prefer: 'return=representation' },
    body: JSON.stringify({ sel }),
  });
  await verifier(creation, 'création');

  const lignes = (await creation.json()) as { id?: string }[];
  const foyerId = lignes[0]?.id;
  if (!foyerId) {
    throw new Error("Foyer : le serveur n'a pas renvoyé d'identifiant.");
  }

  await rejoindreFoyerDistant({ config, session, foyerId });
  return foyerId;
}

/** Rattache l'utilisateur courant à un foyer existant. */
export async function rejoindreFoyerDistant(
  options: FoyersConfig & { foyerId: string }
): Promise<void> {
  const { config, session, foyerId } = options;
  const fetchImpl = config.fetchImpl ?? fetch;

  const reponse = await fetchImpl(`${base(config)}/rest/v1/membres`, {
    method: 'POST',
    headers: { ...entetes(config, session), Prefer: 'return=minimal' },
    body: JSON.stringify({ foyer_id: foyerId, user_id: session.userId }),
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
