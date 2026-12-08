/**
 * Schéma de la base locale et migrations versionnées.
 *
 * Les dates sont stockées en `TEXT` au format `YYYY-MM-DD`. `date_echeance`
 * est nullable : un élément sans date doit pouvoir être enregistré.
 */

export interface Migration {
  version: number;
  up: string;
}

export const SCHEMA_VERSION = 1;

const MIGRATION_1 = `
CREATE TABLE IF NOT EXISTS espace (
  id TEXT PRIMARY KEY NOT NULL,
  nom TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('personnel', 'entreprise')),
  code_invitation TEXT,
  actif INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS personne (
  id TEXT PRIMARY KEY NOT NULL,
  espace_id TEXT NOT NULL REFERENCES espace(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  couleur TEXT,
  date_naissance TEXT
);

CREATE TABLE IF NOT EXISTS element (
  id TEXT PRIMARY KEY NOT NULL,
  espace_id TEXT NOT NULL REFERENCES espace(id) ON DELETE CASCADE,
  personne_id TEXT REFERENCES personne(id) ON DELETE SET NULL,
  titre TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'autre',
  emetteur TEXT,
  date_emission TEXT,
  date_echeance TEXT,
  recurrence TEXT NOT NULL DEFAULT 'aucune',
  montant REAL,
  devise TEXT NOT NULL DEFAULT 'EUR',
  emplacement_original TEXT,
  note TEXT,
  cree_le TEXT NOT NULL DEFAULT (datetime('now')),
  modifie_le TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document (
  id TEXT PRIMARY KEY NOT NULL,
  element_id TEXT NOT NULL REFERENCES element(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('photo', 'pdf')),
  chemin TEXT NOT NULL,
  pages INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS texte_ocr (
  id TEXT PRIMARY KEY NOT NULL,
  document_id TEXT NOT NULL REFERENCES document(id) ON DELETE CASCADE,
  contenu TEXT NOT NULL DEFAULT ''
);

CREATE VIRTUAL TABLE IF NOT EXISTS texte_ocr_fts USING fts5(
  contenu,
  document_id UNINDEXED
);

CREATE TABLE IF NOT EXISTS rappel (
  id TEXT PRIMARY KEY NOT NULL,
  element_id TEXT NOT NULL REFERENCES element(id) ON DELETE CASCADE,
  jours_avant INTEGER NOT NULL,
  heure TEXT NOT NULL DEFAULT '09:00',
  actif INTEGER NOT NULL DEFAULT 1,
  dernier_envoi TEXT
);

CREATE TABLE IF NOT EXISTS journal (
  id TEXT PRIMARY KEY NOT NULL,
  element_id TEXT NOT NULL REFERENCES element(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  quand TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tag (
  id TEXT PRIMARY KEY NOT NULL,
  espace_id TEXT NOT NULL REFERENCES espace(id) ON DELETE CASCADE,
  nom TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS element_tag (
  element_id TEXT NOT NULL REFERENCES element(id) ON DELETE CASCADE,
  tag_id TEXT NOT NULL REFERENCES tag(id) ON DELETE CASCADE,
  PRIMARY KEY (element_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_element_espace ON element(espace_id);
CREATE INDEX IF NOT EXISTS idx_element_echeance ON element(date_echeance);
CREATE INDEX IF NOT EXISTS idx_rappel_element ON rappel(element_id);
CREATE INDEX IF NOT EXISTS idx_document_element ON document(element_id);
`;

export const MIGRATIONS: Migration[] = [{ version: 1, up: MIGRATION_1 }];
