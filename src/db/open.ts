/**
 * Ouverture de la base chiffrée.
 *
 * Ordre impératif : ouvrir, poser la clé, vérifier que la clé est la bonne,
 * puis seulement migrer. Un `PRAGMA key` posé après une lecture de schéma
 * laisse la base en clair ou échoue plus tard, au hasard.
 */
import * as SQLite from 'expo-sqlite';
import { getOrCreateDbKey, hexToSqlCipherKey } from './key';
import { MIGRATIONS } from './migrations';

export const DB_NAME = 'lettiroir.db';

/** Applique les migrations dont la version dépasse `user_version`. */
export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (const migration of MIGRATIONS) {
    if (migration.version > current) {
      await db.execAsync(migration.up);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    }
  }
}

/** Ouvre la base chiffrée, vérifie la clé et applique les migrations. */
export async function openDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  const hexKey = await getOrCreateDbKey();

  await db.execAsync(`PRAGMA key = ${hexToSqlCipherKey(hexKey)}`);
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');

  // Lecture témoin : avec une mauvaise clé, SQLite répond
  // « file is not a database » ici et pas trois écrans plus loin.
  await db.getAllAsync('SELECT count(*) AS n FROM sqlite_master');

  await runMigrations(db);
  return db;
}
