import { MIGRATIONS, SCHEMA_VERSION } from '../migrations';

test('les migrations sont numérotées de 1 à SCHEMA_VERSION sans trou', () => {
  expect(MIGRATIONS.map(m => m.version)).toEqual(
    Array.from({ length: SCHEMA_VERSION }, (_, i) => i + 1)
  );
});

test('la migration 1 crée les tables du noyau', () => {
  const sql = MIGRATIONS[0].up;
  for (const t of ['espace', 'personne', 'element', 'document', 'texte_ocr', 'rappel']) {
    expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${t}`);
  }
  expect(sql).toContain('CREATE VIRTUAL TABLE IF NOT EXISTS texte_ocr_fts USING fts5');
});
