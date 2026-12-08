/**
 * Base SQLite réelle en mémoire pour les tests, adossée à `node:sqlite`
 * (Node >= 22). Permet d'exécuter le SQL de production — y compris FTS5 — sans
 * appareil ni simulateur.
 */
import { DatabaseSync } from 'node:sqlite';
import type { SqlExecutor } from '../db/sql';
import { MIGRATIONS } from '../db/migrations';

export function createTestDb(): SqlExecutor {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');

  const executor: SqlExecutor = {
    async getAllAsync<T>(sql: string, params: readonly unknown[] = []): Promise<T[]> {
      return db.prepare(sql).all(...(params as never[])) as T[];
    },
    async getFirstAsync<T>(sql: string, params: readonly unknown[] = []): Promise<T | null> {
      const row = db.prepare(sql).get(...(params as never[]));
      return (row ?? null) as T | null;
    },
    async runAsync(sql: string, params: readonly unknown[] = []): Promise<void> {
      db.prepare(sql).run(...(params as never[]));
    },
    async execAsync(sql: string): Promise<void> {
      db.exec(sql);
    },
  };

  return executor;
}

/** Crée la base de test et y applique tout le schéma. */
export async function createMigratedTestDb(): Promise<SqlExecutor> {
  const db = createTestDb();
  for (const migration of MIGRATIONS) {
    await db.execAsync(migration.up);
  }
  return db;
}
