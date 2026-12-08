/**
 * Sous-ensemble de l'API `expo-sqlite` utilisé par les repositories.
 *
 * Cette interface existe pour que le SQL réel puisse être exécuté dans les
 * tests (via le module `node:sqlite` de Node) alors qu'`expo-sqlite` exige un
 * appareil ou un simulateur.
 */
export interface SqlExecutor {
  getAllAsync<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: readonly unknown[]): Promise<T | null>;
  runAsync(sql: string, params?: readonly unknown[]): Promise<void>;
  execAsync(sql: string): Promise<void>;
}
