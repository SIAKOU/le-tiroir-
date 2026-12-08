/**
 * Éléments à suivre : l'unité centrale du produit. Un papier, une date, une
 * personne, un espace.
 */
import { newId } from '../lib/id';
import { joursRestants, urgence, type Recurrence, type TypeElement } from '../domain/echeance';
import { getDb } from './connection';

export interface Element {
  id: string;
  espaceId: string;
  personneId: string | null;
  titre: string;
  type: TypeElement;
  emetteur: string | null;
  dateEmission: string | null;
  dateEcheance: string | null;
  recurrence: Recurrence;
  montant: number | null;
  devise: string;
  emplacementOriginal: string | null;
  note: string | null;
  creeLe: string;
  modifieLe: string;
}

export interface NewElement {
  espaceId: string;
  titre: string;
  type: TypeElement;
  dateEcheance: string | null;
  personneId?: string | null;
  emetteur?: string | null;
  dateEmission?: string | null;
  recurrence?: Recurrence;
  montant?: number | null;
  emplacementOriginal?: string | null;
  note?: string | null;
}

export interface Dashboard {
  retard: Element[];
  semaine: Element[];
  mois: Element[];
  aJour: number;
}

interface ElementRow {
  id: string;
  espace_id: string;
  personne_id: string | null;
  titre: string;
  type: TypeElement;
  emetteur: string | null;
  date_emission: string | null;
  date_echeance: string | null;
  recurrence: Recurrence;
  montant: number | null;
  devise: string;
  emplacement_original: string | null;
  note: string | null;
  cree_le: string;
  modifie_le: string;
}

const mapElement = (row: ElementRow): Element => ({
  id: row.id,
  espaceId: row.espace_id,
  personneId: row.personne_id,
  titre: row.titre,
  type: row.type,
  emetteur: row.emetteur,
  dateEmission: row.date_emission,
  dateEcheance: row.date_echeance,
  recurrence: row.recurrence,
  montant: row.montant,
  devise: row.devise,
  emplacementOriginal: row.emplacement_original,
  note: row.note,
  creeLe: row.cree_le,
  modifieLe: row.modifie_le,
});

const SELECT_COLUMNS = `id, espace_id, personne_id, titre, type, emetteur, date_emission,
  date_echeance, recurrence, montant, devise, emplacement_original, note, cree_le, modifie_le`;

/** Enregistre un élément. `dateEcheance` peut être nulle sans bloquer. */
export async function createElement(input: NewElement): Promise<Element> {
  const titre = input.titre.trim();
  if (!titre) {
    throw new Error("Le titre de l'élément est obligatoire.");
  }
  const db = await getDb();
  const id = newId();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO element (
      id, espace_id, personne_id, titre, type, emetteur, date_emission, date_echeance,
      recurrence, montant, devise, emplacement_original, note, cree_le, modifie_le
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.espaceId,
      input.personneId ?? null,
      titre,
      input.type,
      input.emetteur ?? null,
      input.dateEmission ?? null,
      input.dateEcheance,
      input.recurrence ?? 'aucune',
      input.montant ?? null,
      'EUR',
      input.emplacementOriginal ?? null,
      input.note ?? null,
      now,
      now,
    ]
  );

  const created = await getElement(id);
  if (!created) {
    throw new Error("L'élément n'a pas pu être relu après insertion.");
  }
  return created;
}

export async function getElement(id: string): Promise<Element | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ElementRow>(
    `SELECT ${SELECT_COLUMNS} FROM element WHERE id = ?`,
    [id]
  );
  return row ? mapElement(row) : null;
}

export interface ElementPatch {
  titre?: string;
  type?: TypeElement;
  emetteur?: string | null;
  dateEcheance?: string | null;
  recurrence?: Recurrence;
  montant?: number | null;
  emplacementOriginal?: string | null;
  note?: string | null;
}

/**
 * Corrige un élément. L'OCR se trompe : l'utilisateur doit toujours pouvoir
 * rectifier une date sans resaisir le document.
 */
export async function updateElement(id: string, patch: ElementPatch): Promise<Element | null> {
  const db = await getDb();
  const champs: string[] = [];
  const valeurs: unknown[] = [];

  const colonnes: Record<keyof ElementPatch, string> = {
    titre: 'titre',
    type: 'type',
    emetteur: 'emetteur',
    dateEcheance: 'date_echeance',
    recurrence: 'recurrence',
    montant: 'montant',
    emplacementOriginal: 'emplacement_original',
    note: 'note',
  };

  for (const [cle, colonne] of Object.entries(colonnes) as [keyof ElementPatch, string][]) {
    if (cle in patch) {
      champs.push(`${colonne} = ?`);
      valeurs.push(patch[cle] ?? null);
    }
  }

  if (champs.length === 0) return getElement(id);

  champs.push('modifie_le = ?');
  valeurs.push(new Date().toISOString(), id);

  await db.runAsync(`UPDATE element SET ${champs.join(', ')} WHERE id = ?`, valeurs);
  return getElement(id);
}

/**
 * Insère ou remplace un élément venu d'un autre appareil.
 *
 * L'horodatage distant est conservé tel quel : c'est lui qui arbitre les
 * conflits, et le réécrire avec l'heure locale ferait gagner la mauvaise
 * version au cycle suivant.
 */
export async function upsertElement(element: Element): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO element (
      id, espace_id, personne_id, titre, type, emetteur, date_emission, date_echeance,
      recurrence, montant, devise, emplacement_original, note, cree_le, modifie_le
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      espace_id = excluded.espace_id,
      personne_id = excluded.personne_id,
      titre = excluded.titre,
      type = excluded.type,
      emetteur = excluded.emetteur,
      date_emission = excluded.date_emission,
      date_echeance = excluded.date_echeance,
      recurrence = excluded.recurrence,
      montant = excluded.montant,
      devise = excluded.devise,
      emplacement_original = excluded.emplacement_original,
      note = excluded.note,
      modifie_le = excluded.modifie_le`,
    [
      element.id,
      element.espaceId,
      element.personneId,
      element.titre,
      element.type,
      element.emetteur,
      element.dateEmission,
      element.dateEcheance,
      element.recurrence,
      element.montant,
      element.devise,
      element.emplacementOriginal,
      element.note,
      element.creeLe,
      element.modifieLe,
    ]
  );
}

/** Supprime un élément ; ses documents et son texte OCR suivent (ON DELETE CASCADE). */
export async function deleteElement(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM element WHERE id = ?', [id]);
}

/** Tous les éléments d'un espace (`null` = tous les espaces), échéance d'abord. */
export async function listElements(espaceId: string | null): Promise<Element[]> {
  const db = await getDb();
  const rows = espaceId
    ? await db.getAllAsync<ElementRow>(
        `SELECT ${SELECT_COLUMNS} FROM element WHERE espace_id = ? ORDER BY date_echeance IS NULL, date_echeance`,
        [espaceId]
      )
    : await db.getAllAsync<ElementRow>(
        `SELECT ${SELECT_COLUMNS} FROM element ORDER BY date_echeance IS NULL, date_echeance`
      );
  return rows.map(mapElement);
}

/** Regroupe les éléments en bandes d'urgence pour l'accueil. */
export function groupByUrgence(elements: Element[], now: Date): Dashboard {
  const dashboard: Dashboard = { retard: [], semaine: [], mois: [], aJour: 0 };

  for (const element of elements) {
    if (!element.dateEcheance) {
      dashboard.aJour += 1;
      continue;
    }
    const jours = joursRestants(element.dateEcheance, now);
    switch (urgence(jours)) {
      case 'retard':
        dashboard.retard.push(element);
        break;
      case 'semaine':
        dashboard.semaine.push(element);
        break;
      case 'mois':
        dashboard.mois.push(element);
        break;
      default:
        dashboard.aJour += 1;
    }
  }

  const byDate = (a: Element, b: Element) =>
    (a.dateEcheance ?? '').localeCompare(b.dateEcheance ?? '');
  dashboard.retard.sort(byDate);
  dashboard.semaine.sort(byDate);
  dashboard.mois.sort(byDate);

  return dashboard;
}

/** Tableau de bord de l'accueil. `espaceId` à `null` réunit tous les espaces. */
export async function listDashboard(espaceId: string | null, now: Date): Promise<Dashboard> {
  return groupByUrgence(await listElements(espaceId), now);
}
