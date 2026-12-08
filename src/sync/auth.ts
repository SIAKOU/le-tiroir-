/**
 * Session anonyme Supabase.
 *
 * Les politiques RLS s'appuient sur `auth.uid()` : sans session, la table
 * `records` est inaccessible. On ouvre donc une session anonyme au premier
 * partage — pas de mot de passe, pas d'e-mail, un identifiant opaque qui ne dit
 * rien de la personne.
 *
 * Prérequis côté projet Supabase : Authentication → Sign In / Providers →
 * « Anonymous sign-ins » doit être activé. Sinon le serveur répond
 * `anonymous_provider_disabled`.
 */
export interface SupabaseAuthConfig {
  url: string;
  anonKey: string;
  fetchImpl?: typeof fetch;
}

export interface Session {
  accessToken: string;
  userId: string;
}

interface SignupReponse {
  access_token?: string;
  user?: { id?: string };
  error_code?: string;
  msg?: string;
  message?: string;
}

/** Ouvre une session anonyme et renvoie le jeton d'accès. */
export async function signInAnonyme(config: SupabaseAuthConfig): Promise<Session> {
  const fetchImpl = config.fetchImpl ?? fetch;
  const base = config.url.replace(/\/$/, '');

  const reponse = await fetchImpl(`${base}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: config.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });

  const corps = (await reponse.json().catch(() => ({}))) as SignupReponse;

  if (!reponse.ok) {
    if (corps.error_code === 'anonymous_provider_disabled') {
      throw new Error(
        "L'authentification anonyme est désactivée sur ce projet Supabase : active-la dans Authentication → Providers."
      );
    }
    throw new Error(
      `Création de session refusée (${reponse.status}) ${corps.msg ?? corps.message ?? ''}`.trim()
    );
  }

  if (!corps.access_token || !corps.user?.id) {
    throw new Error("Le serveur n'a pas renvoyé de session valide.");
  }

  return { accessToken: corps.access_token, userId: corps.user.id };
}
