import { __setDbForTests } from '../connection';
import { createElement } from '../elementRepo';
import { ensurePersonalEspace } from '../espaceRepo';
import { addDocument, listDocuments } from '../documentRepo';
import { createMigratedTestDb } from '../../test-support/testDb';

beforeEach(async () => {
  __setDbForTests(await createMigratedTestDb());
});

test('liste les pages d’un élément dans l’ordre', async () => {
  const espace = await ensurePersonalEspace();
  const element = await createElement({
    espaceId: espace.id,
    titre: 'Passeport',
    type: 'identite',
    dateEcheance: '2027-03-14',
  });

  await addDocument({ elementId: element.id, type: 'photo', chemin: 'file:///p2.jpg', pages: 1 });
  await addDocument({ elementId: element.id, type: 'photo', chemin: 'file:///p1.jpg', pages: 1 });

  const documents = await listDocuments(element.id);
  expect(documents.map(d => d.chemin)).toEqual(['file:///p2.jpg', 'file:///p1.jpg']);
  expect(documents[0].elementId).toBe(element.id);
});

test('un élément sans document renvoie une liste vide', async () => {
  const espace = await ensurePersonalEspace();
  const element = await createElement({
    espaceId: espace.id,
    titre: 'Sans scan',
    type: 'autre',
    dateEcheance: null,
  });
  expect(await listDocuments(element.id)).toEqual([]);
});
