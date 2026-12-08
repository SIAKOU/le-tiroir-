import type { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS, SCHEMA_VERSION } from '../migrations';
import { runMigrations } from '../open';

const fakeDb = (userVersion: number) => {
  const executed: string[] = [];
  const db = {
    getFirstAsync: async () => ({ user_version: userVersion }),
    execAsync: async (sql: string) => {
      executed.push(sql.trim());
    },
  } as unknown as SQLiteDatabase;
  return { db, executed };
};

test('applique les migrations manquantes et met à jour user_version', async () => {
  const { db, executed } = fakeDb(0);
  await runMigrations(db);
  expect(executed).toHaveLength(2);
  expect(executed[0]).toContain('CREATE TABLE IF NOT EXISTS espace');
  expect(executed[1]).toBe(`PRAGMA user_version = ${SCHEMA_VERSION}`);
});

test('ne rejoue pas une migration déjà appliquée', async () => {
  const { db, executed } = fakeDb(SCHEMA_VERSION);
  await runMigrations(db);
  expect(executed).toEqual([]);
});
