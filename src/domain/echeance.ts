/**
 * Domaine des échéances : fonctions pures, sans dépendance native.
 *
 * Règle de fuseau : toutes les comparaisons de jours se font sur les
 * composantes calendaires (via `Date.UTC` sur l'année/le mois/le jour), jamais
 * sur des durées en millisecondes calculées depuis des dates locales. Le
 * passage à l'heure d'été décalerait sinon un jour d'un cran.
 */

export type TypeElement =
  | 'identite'
  | 'logement'
  | 'vehicule'
  | 'sante'
  | 'famille'
  | 'travail'
  | 'garantie'
  | 'abonnement'
  | 'impots'
  | 'contrat'
  | 'attestation'
  | 'habilitation'
  | 'controle'
  | 'assurance'
  | 'autre';

export type Recurrence = 'aucune' | 'mensuelle' | 'annuelle' | 'bisannuelle' | 'libre';

export type Urgence = 'retard' | 'semaine' | 'mois' | 'ok';

const DELAIS_90: TypeElement[] = ['identite', 'controle', 'habilitation'];
const DELAIS_30: TypeElement[] = ['garantie', 'abonnement', 'attestation'];

/** Délais de rappel par défaut, en jours avant l'échéance. */
export function defaultDelais(type: TypeElement): number[] {
  if (DELAIS_90.includes(type)) return [90];
  if (DELAIS_30.includes(type)) return [30];
  return [1];
}

interface Ymd {
  year: number;
  month: number; // 1-12
  day: number;
}

/** Décompose une date ISO `YYYY-MM-DD` en composantes, sans passer par `Date`. */
export function parseIsoDate(iso: string): Ymd | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

export function toIsoDate({ year, month, day }: Ymd): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function ymdOf(date: Date): Ymd {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

/** Rang du jour dans le calendrier, immunisé contre l'heure d'été. */
function dayNumber({ year, month, day }: Ymd): number {
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

function addMonths({ year, month, day }: Ymd, months: number): Ymd {
  const zeroBased = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(zeroBased / 12);
  const targetMonth = (zeroBased % 12) + 1;
  return {
    year: targetYear,
    month: targetMonth,
    day: Math.min(day, daysInMonth(targetYear, targetMonth)),
  };
}

/**
 * Prochaine occurrence d'une échéance à partir de `now`.
 *
 * Renvoie la date telle quelle si elle est encore à venir, la suivante si la
 * récurrence la fait revenir, et `null` quand elle est passée sans récurrence.
 */
export function nextOccurrence(
  echeance: string,
  recurrence: Recurrence,
  now: Date
): string | null {
  const start = parseIsoDate(echeance);
  if (!start) return null;

  const today = dayNumber(ymdOf(now));
  if (dayNumber(start) >= today) return echeance;

  const stepMonths =
    recurrence === 'mensuelle' ? 1 : recurrence === 'annuelle' ? 12 : recurrence === 'bisannuelle' ? 24 : 0;
  if (stepMonths === 0) return null;

  // On avance par multiples du pas depuis la date d'origine, en gardant le jour
  // d'origine (le 31 reste le 31 quand le mois le permet).
  let k = 1;
  for (;;) {
    const candidate = addMonths(start, stepMonths * k);
    if (dayNumber(candidate) >= today) return toIsoDate(candidate);
    k += 1;
    if (k > 1200) return null; // garde-fou : 100 ans
  }
}

/** Nombre de jours calendaires entre `now` et l'échéance (négatif si dépassée). */
export function joursRestants(echeance: string, now: Date): number {
  const target = parseIsoDate(echeance);
  if (!target) return Number.NaN;
  return dayNumber(target) - dayNumber(ymdOf(now));
}

/** Bande d'affichage d'une échéance selon les jours restants. */
export function urgence(jours: number): Urgence {
  if (jours < 0) return 'retard';
  if (jours <= 7) return 'semaine';
  if (jours <= 31) return 'mois';
  return 'ok';
}
