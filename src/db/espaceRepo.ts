/**
 * Espaces : « Personnel » (toujours présent) et « Entreprise » (optionnel).
 */
import { newId } from '../lib/id';
import { getDb } from './connection';

export type EspaceType = 'personnel' | 'entreprise';

export interface Espace {
  id: string;
  nom: string;
  type: EspaceType;
  actif: number;
}

interface EspaceRow {
  id: string;
  nom: string;
  type: EspaceType;
  actif: number;
}

const mapEspace = (row: EspaceRow): Espace => ({
  id: row.id,
  nom: row.nom,
  type: row.type,
  actif: row.actif,
});

/** Retourne l'espace personnel, en le créant à la première ouverture. */
export async function ensurePersonalEspace(): Promise<Espace> {
  const db = await getDb();
  const existing = await db.getFirstAsync<EspaceRow>(
    "SELECT id, nom, type, actif FROM espace WHERE type = 'personnel' LIMIT 1"
  );
  if (existing) return mapEspace(existing);

  const espace: Espace = {
    id: newId(),
    nom: 'Personnel',
    type: 'personnel',
    actif: 1,
  };
  await db.runAsync(
    'INSERT INTO espace (id, nom, type, actif) VALUES (?, ?, ?, ?)',
    [espace.id, espace.nom, espace.type, espace.actif]
  );
  return espace;
}

/** Crée l'espace professionnel d'une entreprise. */
export async function createEntrepriseEspace(nom: string): Promise<Espace> {
  const trimmed = nom.trim();
  if (!trimmed) {
    throw new Error("Le nom de l'entreprise est obligatoire.");
  }
  const db = await getDb();
  const espace: Espace = {
    id: newId(),
    nom: trimmed,
    type: 'entreprise',
    actif: 1,
  };
  await db.runAsync(
    'INSERT INTO espace (id, nom, type, actif) VALUES (?, ?, ?, ?)',
    [espace.id, espace.nom, espace.type, espace.actif]
  );
  return espace;
}

/** Tous les espaces, le personnel d'abord. */
export async function listEspaces(): Promise<Espace[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<EspaceRow>(
    "SELECT id, nom, type, actif FROM espace ORDER BY CASE type WHEN 'personnel' THEN 0 ELSE 1 END, nom"
  );
  return rows.map(mapEspace);
}

/** L'espace professionnel s'il existe déjà, sinon `null`. */
export async function getEntrepriseEspace(): Promise<Espace | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<EspaceRow>(
    "SELECT id, nom, type, actif FROM espace WHERE type = 'entreprise' ORDER BY nom LIMIT 1"
  );
  return row ? mapEspace(row) : null;
}
