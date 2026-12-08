/**
 * Programmation des rappels dans le système de notifications.
 *
 * Enveloppe native : toute la logique vit dans `plan.ts`. On annule tout puis
 * on reprogramme à chaque synchronisation — c'est plus simple et plus sûr que
 * de tenter un delta, et une échéance modifiée ne laisse jamais de rappel
 * fantôme.
 */
import * as Notifications from 'expo-notifications';
import { buildPlan, type PlanInput, type PlannedNotification } from './plan';

export const HEURE_RAPPEL = 9;

/** Convertit une date ISO en Date locale à 9 h. */
export function atNine(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, HEURE_RAPPEL, 0, 0, 0);
}

/** Demande l'autorisation d'envoyer des notifications. */
export async function askPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Reprogramme tous les rappels. Retourne le nombre de notifications
 * réellement programmées.
 */
export async function syncNotifications(items: PlanInput[]): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const plan = buildPlan(items, new Date());
  for (const notification of plan) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Le Tiroir',
        body: notification.corps,
        data: { elementIds: notification.elementIds },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: atNine(notification.date),
      },
    });
  }
  return plan.length;
}

/** Les rappels réellement programmés, pour l'écran de diagnostic. */
export async function listScheduled(): Promise<{ date: string; resume: string }[]> {
  const requests = await Notifications.getAllScheduledNotificationsAsync();
  return requests
    .map((request): { date: Date; resume: string } | null => {
      const trigger = request.trigger;
      if (!trigger || typeof trigger !== 'object' || !('date' in trigger)) return null;
      const value = (trigger as { date: number | string | Date }).date;
      const date = value instanceof Date ? value : new Date(value);
      if (Number.isNaN(date.getTime())) return null;
      return { date, resume: request.content.body ?? '' };
    })
    .filter((entry): entry is { date: Date; resume: string } => entry !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(({ date, resume }) => ({
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate()
      ).padStart(2, '0')}`,
      resume,
    }));
}

/** Construit les entrées du plan à partir des éléments de la base. */
export function toPlanInputs(
  elements: {
    id: string;
    titre: string;
    type: PlanInput['type'];
    dateEcheance: string | null;
    recurrence: PlanInput['recurrence'];
  }[],
  delaisFor: (type: PlanInput['type']) => number[]
): PlanInput[] {
  return elements.map(element => ({
    id: element.id,
    titre: element.titre,
    type: element.type,
    dateEcheance: element.dateEcheance,
    recurrence: element.recurrence,
    delais: delaisFor(element.type),
  }));
}

export type { PlanInput, PlannedNotification };
