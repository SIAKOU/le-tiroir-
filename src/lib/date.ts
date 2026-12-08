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

const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/**
 * Convertit une date saisie en français (`31/12/2027`, `01-02-2027`,
 * `1.2.27`) au format ISO `AAAA-MM-JJ`. Renvoie `null` si la date n'existe pas.
 */
export function parseFrDate(input: string): string | null {
  const match = /^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})\s*$/.exec(input ?? '');
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = match[3].length === 2 ? 2000 + Number(match[3]) : Number(match[3]);

  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;

  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
}
