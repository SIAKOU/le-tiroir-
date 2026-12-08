/**
 * Documents attachés à un élément : les pages scannées et les PDF.
 */
import { newId } from '../lib/id';
import { getDb } from './connection';

export interface Document {
  id: string;
  elementId: string;
  type: 'photo' | 'pdf';
  chemin: string;
  pages: number;
}

export interface NewDocument {
  elementId: string;
  type: 'photo' | 'pdf';
  chemin: string;
  pages?: number;
}

interface DocumentRow {
  id: string;
  element_id: string;
  type: 'photo' | 'pdf';
  chemin: string;
  pages: number;
}

const mapDocument = (row: DocumentRow): Document => ({
  id: row.id,
  elementId: row.element_id,
  type: row.type,
  chemin: row.chemin,
  pages: row.pages,
});

export async function addDocument(input: NewDocument): Promise<Document> {
  const db = await getDb();
  const document: Document = {
    id: newId(),
    elementId: input.elementId,
    type: input.type,
    chemin: input.chemin,
    pages: input.pages ?? 1,
  };

  await db.runAsync(
    'INSERT INTO document (id, element_id, type, chemin, pages) VALUES (?, ?, ?, ?, ?)',
    [document.id, document.elementId, document.type, document.chemin, document.pages]
  );
  return document;
}

/** Pages d'un élément, dans l'ordre d'ajout. */
export async function listDocuments(elementId: string): Promise<Document[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DocumentRow>(
    'SELECT id, element_id, type, chemin, pages FROM document WHERE element_id = ? ORDER BY rowid',
    [elementId]
  );
  return rows.map(mapDocument);
}

/** Enregistre le texte OCR d'un document (et son index de recherche). */
export async function setOcrText(documentId: string, contenu: string): Promise<void> {
  const db = await getDb();
  const id = newId();
  await db.runAsync('INSERT INTO texte_ocr (id, document_id, contenu) VALUES (?, ?, ?)', [
    id,
    documentId,
    contenu,
  ]);
  await db.runAsync('INSERT INTO texte_ocr_fts (contenu, document_id) VALUES (?, ?)', [
    contenu,
    documentId,
  ]);
}
