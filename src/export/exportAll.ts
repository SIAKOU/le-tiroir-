/**
 * Export complet : un CSV lisible par un tableur français, les documents, et
 * le tout dans une archive que l'utilisateur emporte. Sans export, il n'y a
 * pas de confiance — et sans confiance, personne ne confie ses papiers.
 */
import { File, Paths } from 'expo-file-system';
import { listDocuments } from '../db/documentRepo';
import { listElements, type Element } from '../db/elementRepo';
import { listEspaces } from '../db/espaceRepo';
import { buildArchive, type FichierArchive } from './archive';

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

const encodeur = new TextEncoder();

/**
 * Rassemble le CSV des éléments, celui des espaces et les documents, dans une
 * archive ZIP écrite dans le cache. Retourne l'URI de l'archive.
 */
export async function exportAll(): Promise<string> {
  const elements = await listElements(null);
  const espaces = await listEspaces();

  const fichiers: FichierArchive[] = [
    { chemin: 'elements.csv', octets: encodeur.encode(buildCsv(elements)) },
    {
      chemin: 'espaces.csv',
      octets: encodeur.encode(
        `\uFEFFEspace;Type\n${espaces.map(e => `${echapper(e.nom)};${e.type}`).join('\n')}`
      ),
    },
  ];

  for (const element of elements) {
    for (const document of await listDocuments(element.id)) {
      const fichier = new File(document.chemin);
      if (!fichier.exists) continue;
      fichiers.push({
        chemin: `documents/${element.id}/${document.chemin.split('/').pop() ?? 'page'}`,
        octets: new Uint8Array(await fichier.arrayBuffer()),
      });
    }
  }

  const archive = new File(Paths.cache, 'le-tiroir-export.zip');
  archive.create({ overwrite: true });
  await archive.write(buildArchive(fichiers));
  return archive.uri;
}
