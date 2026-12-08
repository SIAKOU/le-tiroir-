/**
 * Construction du plan de rappels : pure, testable, sans natif.
 *
 * Règle produit : au maximum une notification par jour, qui liste les
 * échéances concernées. Une échéance passée ne génère rien ; une échéance
 * récurrente dépassée génère la prochaine occurrence.
 */
import {
  nextOccurrence,
  parseIsoDate,
  toIsoDate,
  type Recurrence,
  type TypeElement,
} from '../domain/echeance';

export interface PlanInput {
  id: string;
  titre: string;
  type: TypeElement;
  dateEcheance: string | null;
  recurrence: Recurrence;
  delais: number[];
}

export interface PlannedNotification {
  date: string;
  corps: string;
  elementIds: string[];
}

const pad = (n: number): string => String(n).padStart(2, '0');

const ymdOf = (date: Date) => ({
  year: date.getFullYear(),
  month: date.getMonth() + 1,
  day: date.getDate(),
});

/** Soustrait `days` jours calendaires à une date ISO, sans dérive de fuseau. */
function minusDays(iso: string, days: number): string | null {
  const start = parseIsoDate(iso);
  if (!start) return null;
  const shifted = new Date(Date.UTC(start.year, start.month - 1, start.day) - days * 86_400_000);
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

const todayIso = (now: Date): string => toIsoDate(ymdOf(now));

/**
 * Construit la liste des notifications à programmer, triées par date, une
 * entrée par jour.
 */
export function buildPlan(items: PlanInput[], now: Date): PlannedNotification[] {
  const today = todayIso(now);
  const parDate = new Map<string, { titres: string[]; ids: string[] }>();

  for (const item of items) {
    if (!item.dateEcheance) continue;

    const occurrence = nextOccurrence(item.dateEcheance, item.recurrence, now);
    if (!occurrence) continue;

    for (const delai of item.delais) {
      const date = minusDays(occurrence, delai);
      if (!date || date < today) continue;

      const entry = parDate.get(date) ?? { titres: [], ids: [] };
      if (!entry.ids.includes(item.id)) {
        entry.ids.push(item.id);
        entry.titres.push(item.titre);
      }
      parDate.set(date, entry);
    }
  }

  return Array.from(parDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, { titres, ids }]) => ({
      date,
      corps: titres.join(' · '),
      elementIds: ids,
    }));
}
