/**
 * Enveloppe d'un enregistrement destiné au serveur.
 *
 * Le serveur ne voit que : un identifiant, un espace, un horodatage, un drapeau
 * de suppression et un blob chiffré. Il ne peut ni lire, ni indexer, ni
 * rechercher le contenu — c'est le prix assumé d'une vraie confidentialité, et
 * c'est pour cela que la recherche reste locale.
 */
import type { Element } from '../db/elementRepo';
import { decryptText, encryptText } from './crypto';

export interface SealedRecord {
  id: string;
  espaceId: string;
  updatedAt: string;
  deleted: boolean;
  blob: Uint8Array;
}

export interface SealOptions {
  deleted?: boolean;
}

const encodeur = new TextEncoder();

/** Scelle un élément pour l'envoi. */
export function sealElement(
  cle: Uint8Array,
  element: Element,
  options: SealOptions = {}
): SealedRecord {
  const clair = encodeur.encode(JSON.stringify(element));
  return {
    id: element.id,
    espaceId: element.espaceId,
    updatedAt: element.modifieLe,
    deleted: options.deleted ?? false,
    blob: encryptText(cle, new TextDecoder().decode(clair)),
  };
}

/** Rouvre un enregistrement scellé. Lève si la clé est fausse. */
export function openElement(cle: Uint8Array, scelle: SealedRecord): Element {
  return JSON.parse(decryptText(cle, scelle.blob)) as Element;
}
