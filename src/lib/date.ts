/**
 * Formatage des dates en français.
 *
 * Toutes les conversions se font sur les composantes locales de la Date
 * (`getDate`, `getMonth`, `getFullYear`) et jamais via `toISOString()`, qui
 * décale d'un jour selon le fuseau horaire.
 */

const pad = (n: number): string => String(n).padStart(2, '0');

/** Formate une date en `JJ/MM/AAAA`. */
export function formatEcheance(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
