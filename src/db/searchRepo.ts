/**
 * Recherche plein texte sur le contenu OCR.
 *
 * L'utilisateur ne classe pas : il cherche. La pertinence vient de l'index FTS5
 * alimenté à l'enregistrement du texte lu sur le papier.
 */
import { getDb } from './connection';

export interface SearchHit {
  elementId: string;
  titre: string;
  extrait: string;
  pertinence: number;
}

/**
 * Assainit une requête utilisateur pour FTS5 : chaque terme est mis entre
 * guillemets (ce qui neutralise `-`, `:` et les opérateurs) et préfixé pour
 * accepter une saisie partielle.
 */
export function buildFtsQuery(raw: string): string {
  const termes = raw
    .replace(/["']/g, ' ')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(terme => terme.length > 0);

  if (termes.length === 0) return '';
  return termes.map(terme => `"${terme}"*`).join(' ');
}

interface SearchRow {
  element_id: string;
  titre: string;
  extrait: string;
  pertinence: number;
}

/** Cherche dans le texte OCR et les titres. Requête vide : aucun résultat. */
export async function searchElements(
  query: string,
  espaceId: string | null
): Promise<SearchHit[]> {
  const ftsQuery = buildFtsQuery(query);
  if (!ftsQuery) return [];

  const db = await getDb();
  const parametres: unknown[] = [ftsQuery];
  let filtreEspace = '';
  if (espaceId) {
    filtreEspace = 'AND e.espace_id = ?';
    parametres.push(espaceId);
  }

  const rows = await db.getAllAsync<SearchRow>(
    `SELECT
       e.id AS element_id,
       e.titre AS titre,
       snippet(texte_ocr_fts, 0, '', '', '…', 12) AS extrait,
       bm25(texte_ocr_fts) AS pertinence
     FROM texte_ocr_fts
     JOIN document d ON d.id = texte_ocr_fts.document_id
     JOIN element e ON e.id = d.element_id
     WHERE texte_ocr_fts MATCH ? ${filtreEspace}
     ORDER BY pertinence
     LIMIT 50`,
    parametres
  );

  return rows.map(row => ({
    elementId: row.element_id,
    titre: row.titre,
    extrait: (row.extrait ?? '').trim(),
    pertinence: Number(row.pertinence ?? 0),
  }));
}
