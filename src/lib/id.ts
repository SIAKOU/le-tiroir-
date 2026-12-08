/**
 * Génération d'identifiants.
 *
 * `expo-crypto` fournit l'implémentation native sur l'appareil. Sous Jest (et
 * sur toute plateforme où le module natif n'est pas monté), on retombe sur
 * `crypto.randomUUID()`, présent dans Node et dans les moteurs JS modernes.
 */
import * as Crypto from 'expo-crypto';

export function newId(): string {
  const native = (Crypto as { randomUUID?: () => string }).randomUUID;
  const fromExpo = typeof native === 'function' ? native() : undefined;
  if (typeof fromExpo === 'string' && fromExpo.length > 0) {
    return fromExpo;
  }
  return globalThis.crypto.randomUUID();
}
