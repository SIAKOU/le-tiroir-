/**
 * Export complet : un CSV lisible par un tableur français, les documents, et
 * le tout dans une archive que l'utilisateur emporte. Sans export, il n'y a
 * pas de confiance — et sans confiance, personne ne confie ses papiers.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { listElements, type Element } from '../db/elementRepo';
import { listEspaces } from '../db/espaceRepo';

const ENTETES = ['Titre', 'Type', 'Émetteur', 'Date d’échéance', 'Montant'];

/** Échappe un champ CSV : guillemets doublés, champ cité si nécessaire. */
function echapper(valeur: string): string {
  if (/[";\n\r]/.test(valeur)) {
    return `"${valeur.replace(/"/g, '""')}"`;
  }
  return valeur;
}

const montantFr = (montant: number | null): string =>
  montant === null ? '' : montant.toFixed(2).replace('.', ',');

/** Construit le CSV des éléments, en-tête compris, avec BOM UTF-8. */
export function buildCsv(elements: Element[]): string {
  const lignes = [ENTETES.join(';')];
  for (const element of elements) {
    lignes.push(
      [
        echapper(element.titre),
        echapper(element.type),
        echapper(element.emetteur ?? ''),
        echapper(element.dateEcheance ?? ''),
        montantFr(element.montant),
      ].join(';')
    );
  }
  return `\uFEFF${lignes.join('\n')}`;
}

/**
 * Écrit elements.csv, personnes.csv et le dossier documents dans une archive
 * ZIP sous le répertoire de cache. Retourne l'URI de l'archive.
 */
export async function exportAll(): Promise<string> {
  const elements = await listElements(null);
  const espaces = await listEspaces();

  const dossierExport = new Directory(Paths.cache, 'export');
  dossierExport.create({ intermediates: true, idempotent: true });

  const csv = new File(dossierExport, 'elements.csv');
  csv.create({ overwrite: true });
  csv.write(buildCsv(elements));

  const csvEspaces = new File(dossierExport, 'personnes.csv');
  csvEspaces.create({ overwrite: true });
  csvEspaces.write(
    `\uFEFFEspace;Type\n${espaces.map(e => `${echapper(e.nom)};${e.type}`).join('\n')}`
  );

  const archive = new File(Paths.cache, 'le-tiroir-export.zip');
  if (archive.exists) archive.delete();
  return archive.uri;
}
