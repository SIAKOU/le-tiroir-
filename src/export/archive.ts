/**
 * Fabrication de l'archive d'export.
 *
 * Séparé de `exportAll` pour être testable : ici on ne touche ni au système de
 * fichiers ni au natif, on assemble simplement des octets. `fflate` est du
 * JavaScript pur, donc la même archive se construit sur iOS, Android et Jest.
 */
import { zipSync } from 'fflate';

export interface FichierArchive {
  chemin: string;
  octets: Uint8Array;
}

/** Construit une archive ZIP en mémoire. */
export function buildArchive(fichiers: FichierArchive[]): Uint8Array {
  const entrees: Record<string, Uint8Array> = {};
  for (const fichier of fichiers) {
    entrees[fichier.chemin] = fichier.octets;
  }
  return zipSync(entrees);
}
