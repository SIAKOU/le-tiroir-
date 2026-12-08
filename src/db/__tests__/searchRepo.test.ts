import { __setDbForTests } from '../connection';
import { createElement } from '../elementRepo';
import { ensurePersonalEspace } from '../espaceRepo';
import { addDocument, setOcrText } from '../documentRepo';
import { searchElements } from '../searchRepo';
import { createMigratedTestDb } from '../../test-support/testDb';

beforeEach(async () => {
  __setDbForTests(await createMigratedTestDb());
});

async function semerFacture() {
  const espace = await ensurePersonalEspace();
  const element = await createElement({
    espaceId: espace.id,
    titre: 'Facture électroménager',
    type: 'garantie',
    dateEcheance: '2027-06-01',
  });
  const document = await addDocument({
    elementId: element.id,
    type: 'photo',
    chemin: 'file:///facture.jpg',
  });
  await setOcrText(document.id, 'Darty — facture lave-linge 499,00 € garantie 2 ans');
  return element;
}

test('trouve un document par un mot présent seulement dans son texte OCR', async () => {
  await semerFacture();
  const hits = await searchElements('lave-linge', null);
  expect(hits).toHaveLength(1);
  expect(hits[0].titre).toBe('Facture électroménager');
  expect(hits[0].extrait).toContain('lave-linge');
});

test('tolère une requête en deux mots', async () => {
  await semerFacture();
  const hits = await searchElements('lave linge', null);
  expect(hits.length).toBeGreaterThan(0);
});

test('une requête vide ne renvoie rien', async () => {
  await semerFacture();
  expect(await searchElements('   ', null)).toEqual([]);
});

test('filtre par espace quand un espace est fourni', async () => {
  const element = await semerFacture();
  const autre = await searchElements('lave-linge', 'un-autre-espace');
  expect(autre).toEqual([]);
  const mien = await searchElements('lave-linge', element.espaceId);
  expect(mien).toHaveLength(1);
});
