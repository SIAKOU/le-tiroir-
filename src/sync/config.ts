/**
 * Configuration du partage.
 *
 * Les identifiants sont lus au moment de l'appel, pas à l'import : l'application
 * doit démarrer normalement quand ils sont absents, et le partage se présente
 * simplement comme indisponible.
 *
 * L'environnement est injectable pour les tests : Metro remplace
 * `process.env.EXPO_PUBLIC_*` à la compilation, donc ces variables ne peuvent
 * pas être modifiées à l'exécution.
 *
 * On accepte les noms Expo (`EXPO_PUBLIC_…`) et les noms Next.js
 * (`NEXT_PUBLIC_…`) parce que le même projet Supabase peut être réutilisé par
 * une application web. Les noms Expo priment.
 *
 * La clé publiable (`publishable` / `anon`) est publique par nature : elle
 * identifie le projet, elle n'autorise rien. La confidentialité repose
 * entièrement sur le chiffrement de bout en bout et sur les politiques RLS.
 */
import type { SupabaseConfig } from './supabase';

type Environnement = Record<string, string | undefined>;

function premier(...valeurs: (string | undefined)[]): string | undefined {
  for (const valeur of valeurs) {
    if (valeur && valeur.trim().length > 0) return valeur.trim();
  }
  return undefined;
}

export function getSupabaseConfig(
  env: Environnement = process.env
): Omit<SupabaseConfig, 'fetchImpl'> | null {
  const url = premier(env.EXPO_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = premier(
    env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/** Vrai si le partage peut fonctionner sur cette installation. */
export function partageDisponible(env: Environnement = process.env): boolean {
  return getSupabaseConfig(env) !== null;
}
