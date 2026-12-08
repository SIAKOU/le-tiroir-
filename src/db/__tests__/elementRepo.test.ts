import { __setDbForTests } from '../connection';
import { createElement, deleteElement, getElement, listDashboard, updateElement } from '../elementRepo';
import { createEntrepriseEspace, ensurePersonalEspace } from '../espaceRepo';
import { createMigratedTestDb } from '../../test-support/testDb';

beforeEach(async () => {
  __setDbForTests(await createMigratedTestDb());
});

test('l’espace personnel est créé une seule fois', async () => {
  const a = await ensurePersonalEspace();
  const b = await ensurePersonalEspace();
  expect(a.id).toBe(b.id);
  expect(a.type).toBe('personnel');
  expect(a.nom).toBe('Personnel');
});

test('le tableau de bord range par urgence et sépare les espaces', async () => {
  const perso = await ensurePersonalEspace();
  const pro = await createEntrepriseEspace('Ma SARL');
  await createElement({
    espaceId: pro.id,
    titre: 'Kbis',
    type: 'attestation',
    dateEcheance: '2026-12-10',
  });
  await createElement({
    espaceId: perso.id,
    titre: 'Passeport',
    type: 'identite',
    dateEcheance: '2026-12-09',
  });

  const persoOnly = await listDashboard(perso.id, new Date(2026, 11, 8));
  expect(persoOnly.semaine.map(e => e.titre)).toEqual(['Passeport']);

  const tout = await listDashboard(null, new Date(2026, 11, 8));
  expect(tout.semaine.map(e => e.titre)).toEqual(['Passeport', 'Kbis']);
});

test('un élément sans date n’apparaît pas dans les échéances mais compte dans « à jour »', async () => {
  const perso = await ensurePersonalEspace();
  await createElement({
    espaceId: perso.id,
    titre: 'Carte grise',
    type: 'vehicule',
    dateEcheance: null,
  });
  const d = await listDashboard(perso.id, new Date(2026, 11, 8));
  expect(d.retard).toHaveLength(0);
  expect(d.semaine).toHaveLength(0);
  expect(d.aJour).toBe(1);
});

test('une échéance dépassée tombe dans « en retard »', async () => {
  const perso = await ensurePersonalEspace();
  await createElement({
    espaceId: perso.id,
    titre: 'Assurance habitation',
    type: 'assurance',
    dateEcheance: '2026-12-04',
  });
  const d = await listDashboard(perso.id, new Date(2026, 11, 8));
  expect(d.retard.map(e => e.titre)).toEqual(['Assurance habitation']);
});

test('corrige une date lue de travers par l’OCR', async () => {
  const perso = await ensurePersonalEspace();
  const cree = await createElement({
    espaceId: perso.id,
    titre: 'Attestation',
    type: 'attestation',
    dateEcheance: '2026-01-01',
  });

  const corrige = await updateElement(cree.id, { dateEcheance: '2027-01-01' });
  expect(corrige?.dateEcheance).toBe('2027-01-01');
  expect(corrige?.titre).toBe('Attestation');
  expect(new Date(corrige!.modifieLe).getTime()).toBeGreaterThanOrEqual(new Date(cree.creeLe).getTime());
});

test('efface une échéance en la passant à null', async () => {
  const perso = await ensurePersonalEspace();
  const cree = await createElement({
    espaceId: perso.id,
    titre: 'Sans importance',
    type: 'autre',
    dateEcheance: '2027-01-01',
  });
  const corrige = await updateElement(cree.id, { dateEcheance: null });
  expect(corrige?.dateEcheance).toBeNull();
});

test('supprime un élément et ses documents', async () => {
  const perso = await ensurePersonalEspace();
  const cree = await createElement({
    espaceId: perso.id,
    titre: 'À jeter',
    type: 'autre',
    dateEcheance: null,
  });
  await deleteElement(cree.id);
  expect(await getElement(cree.id)).toBeNull();
});
