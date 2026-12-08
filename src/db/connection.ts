/**
 * Accès à la base courante.
 *
 * En production, la première demande ouvre la base chiffrée (une seule fois).
 * En test, `__setDbForTests` injecte une base réelle en mémoire.
 */
import { openDatabase } from './open';
import type { SqlExecutor } from './sql';

let instance: SqlExecutor | null = null;
let opening: Promise<SqlExecutor> | null = null;

export async function getDb(): Promise<SqlExecutor> {
  if (instance) return instance;
  if (!opening) {
    opening = openDatabase().then(db => {
      instance = db as unknown as SqlExecutor;
      return instance;
    });
  }
  return opening;
}

/** Réservé aux tests : remplace la base ouverte par une base en mémoire. */
export function __setDbForTests(db: SqlExecutor | null): void {
  instance = db;
  opening = null;
}
