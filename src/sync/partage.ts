import { deriveKey } from './crypto';
import { sealElement, type SealedRecord } from './envelope';
import { genererCodePartage, genererSel, normaliserCode } from './foyer';
import { synchroniser, type SyncResultat, type SyncTransport } from './engine';
import type { Element } from '../db/elementRepo';

/** Ce qu'un appareil doit conserver pour rejoindre un foyer. */
export interface FoyerLocal {
  espaceId: string;
  /** Code de partage en clair (16 symboles), conservé dans le Keychain. */
  code: string;
  /** Sel public, identique sur tous les appareils. */
  sel: Uint8Array;
}

export function creerFoyerLocal(espaceId: string, code?: string): FoyerLocal {
  return {
    espaceId,
    code: code ? normaliserCode(code) : normaliserCode(genererCodePartage()),
    sel: genererSel(),
  };
}

/**
 * Clé de chiffrement du foyer, dérivée du code et du sel.
 *
 * Le code est normalisé ici aussi : un code saisi en minuscules sur un appareil
 * et en majuscules sur l'autre doit produire la même clé, sinon deux personnes
 * du même foyer ne se lisent pas.
 */
export function cleFoyer(foyer: FoyerLocal): Uint8Array {
  return deriveKey(normaliserCode(foyer.code), foyer.sel);
}

export interface SyncFoyerOptions {
  foyer: FoyerLocal;
  transport: SyncTransport;
  elementsLocaux: Element[];
  appliquer: (element: Element) => Promise<void>;
  supprimer?: (id: string) => Promise<void>;
  depuis?: string | null;
}

/** Un cycle de synchronisation pour un foyer donné. */
export async function synchroniserFoyer(options: SyncFoyerOptions): Promise<SyncResultat> {
  return synchroniser({
    cle: cleFoyer(options.foyer),
    espaceId: options.foyer.espaceId,
    transport: options.transport,
    elementsLocaux: options.elementsLocaux,
    appliquer: options.appliquer,
    supprimer: options.supprimer,
    depuis: options.depuis ?? null,
  });
}

export { sealElement };
export type { SealedRecord };
