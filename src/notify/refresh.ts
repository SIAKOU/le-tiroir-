/**
 * Remise à niveau des rappels après toute modification.
 *
 * Les systèmes annulent parfois les notifications planifiées après un
 * redémarrage : on reprogramme donc à chaque ouverture de l'application et
 * après chaque enregistrement.
 */
import { listElements } from '../db/elementRepo';
import { defaultDelais } from '../domain/echeance';
import { syncNotifications, toPlanInputs } from './schedule';

export async function rafraichirRappels(espaceId: string | null = null): Promise<number> {
  const elements = await listElements(espaceId);
  const items = toPlanInputs(elements, defaultDelais);
  return syncNotifications(items);
}
