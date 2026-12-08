/**
 * Politique de reverrouillage : pure, sans dépendance native.
 *
 * L'application se reverrouille après deux minutes passées en arrière-plan.
 * En deçà, l'utilisateur revient sur ce qu'il faisait sans se réauthentifier.
 */
export const SEUIL_REVERROUILLAGE_MS = 120_000;

/** Vrai si le temps passé en arrière-plan impose de reverrouiller. */
export function shouldRelock(backgroundSince: number, now: number): boolean {
  if (!Number.isFinite(backgroundSince) || !Number.isFinite(now)) return true;
  return now - backgroundSince >= SEUIL_REVERROUILLAGE_MS;
}
