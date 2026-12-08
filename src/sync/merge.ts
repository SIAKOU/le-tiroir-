/**
 * Réconciliation locale / distante.
 *
 * Règle unique et assumée : le plus récent gagne, par enregistrement. Pas de
 * fusion de champs — deux personnes qui modifient le même papier à la même
 * minute ne doivent pas produire un document hybride impossible à expliquer.
 * Perdre une modification est visible et réparable ; fusionner silencieusement
 * deux versions ne l'est pas.
 */
import type { SealedRecord } from './envelope';

export type { SealedRecord };

export interface MergePlan {
  /** À pousser vers le serveur. */
  aEnvoyer: SealedRecord[];
  /** À écrire en base locale. */
  aAppliquer: SealedRecord[];
}

/**
 * Compare les deux côtés et décide, enregistrement par enregistrement, ce qui
 * monte et ce qui descend.
 */
export function planMerge(local: SealedRecord[], distant: SealedRecord[]): MergePlan {
  const plan: MergePlan = { aEnvoyer: [], aAppliquer: [] };

  const distantsParId = new Map(distant.map(rec => [rec.id, rec]));
  const locauxParId = new Map(local.map(rec => [rec.id, rec]));

  for (const localRec of local) {
    const distantRec = distantsParId.get(localRec.id);
    if (!distantRec) {
      plan.aEnvoyer.push(localRec);
      continue;
    }
    if (localRec.updatedAt > distantRec.updatedAt) {
      plan.aEnvoyer.push(localRec);
    } else if (distantRec.updatedAt > localRec.updatedAt) {
      plan.aAppliquer.push(distantRec);
    }
  }

  for (const distantRec of distant) {
    if (!locauxParId.has(distantRec.id)) {
      plan.aAppliquer.push(distantRec);
    }
  }

  return plan;
}
