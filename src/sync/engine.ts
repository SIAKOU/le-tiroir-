/**
 * Moteur de synchronisation.
 *
 * Le transport (réseau) est injecté : le moteur ne connaît ni Supabase ni HTTP.
 * Il scelle, compare, applique et pousse — et il continue quand un
 * enregistrement est indéchiffrable, parce qu'un appareil qui rejoint un foyer
 * avec un mauvais code ne doit pas bloquer les autres.
 */
import type { Element } from '../db/elementRepo';
import { decryptBytes } from './crypto';
import { openElement, sealElement, type SealedRecord } from './envelope';
import { planMerge } from './merge';

export interface SyncTransport {
  /** Récupère les enregistrements de l'espace, éventuellement depuis un horodatage. */
  pull(espaceId: string, since: string | null): Promise<SealedRecord[]>;
  /** Envoie des enregistrements scellés. */
  push(records: SealedRecord[]): Promise<void>;
}

export interface SyncOptions {
  cle: Uint8Array;
  espaceId: string;
  transport: SyncTransport;
  /** État local, déjà scellé par l'appelant. */
  elementsLocaux: Element[];
  appliquer: (element: Element) => Promise<void>;
  supprimer?: (id: string) => Promise<void>;
  /** Dernier horodatage connu, pour ne demander que le delta. */
  depuis?: string | null;
  maintenant?: () => string;
}

export interface SyncResultat {
  envoyes: number;
  appliques: number;
  supprimes: number;
  ignores: number;
}

/** Exécute un cycle de synchronisation complet. */
export async function synchroniser(options: SyncOptions): Promise<SyncResultat> {
  const { cle, espaceId, transport, elementsLocaux, appliquer, supprimer } = options;
  const maintenant = options.maintenant ?? (() => new Date().toISOString());

  const locauxScelles: SealedRecord[] = elementsLocaux.map(element => sealElement(cle, element));

  // Le pull peut échouer (hors ligne) : on pousse quand même ce qui est local.
  let distants: SealedRecord[] = [];
  try {
    distants = await transport.pull(espaceId, options.depuis ?? null);
  } catch {
    distants = [];
  }

  const verifiables: SealedRecord[] = [];
  let ignores = 0;

  for (const distant of distants) {
    try {
      // On refuse d'appliquer un blob qu'on ne sait pas ouvrir : il ne
      // rejoindra jamais l'ensemble local et sera re-tenté plus tard.
      decryptBytes(cle, distant.blob);
      verifiables.push(distant);
    } catch {
      ignores += 1;
    }
  }

  const plan = planMerge(locauxScelles, verifiables);
  const resultat: SyncResultat = { envoyes: 0, appliques: 0, supprimes: 0, ignores };

  for (const rec of plan.aAppliquer) {
    if (rec.deleted) {
      if (supprimer) {
        await supprimer(rec.id);
        resultat.supprimes += 1;
      }
      continue;
    }
    await appliquer(openElement(cle, rec));
    resultat.appliques += 1;
  }

  if (plan.aEnvoyer.length > 0) {
    await transport.push(plan.aEnvoyer);
    resultat.envoyes = plan.aEnvoyer.length;
  }

  void maintenant;
  return resultat;
}
