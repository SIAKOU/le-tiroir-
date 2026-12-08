import { planMerge, type SealedRecord } from '../merge';

const rec = (id: string, updatedAt: string, deleted = false): SealedRecord => ({
  id,
  espaceId: 'perso',
  updatedAt,
  deleted,
  blob: new Uint8Array([1]),
});

test('un enregistrement local plus récent part vers le serveur', () => {
  const plan = planMerge([rec('a', '2026-12-08T10:00:00.000Z')], [rec('a', '2026-12-07T10:00:00.000Z')]);
  expect(plan.aEnvoyer.map(r => r.id)).toEqual(['a']);
  expect(plan.aAppliquer).toEqual([]);
});

test('un enregistrement distant plus récent est appliqué localement', () => {
  const plan = planMerge([rec('a', '2026-12-07T10:00:00.000Z')], [rec('a', '2026-12-08T10:00:00.000Z')]);
  expect(plan.aAppliquer.map(r => r.id)).toEqual(['a']);
  expect(plan.aEnvoyer).toEqual([]);
});

test('deux enregistrements identiques ne voyagent pas', () => {
  const plan = planMerge([rec('a', '2026-12-08T10:00:00.000Z')], [rec('a', '2026-12-08T10:00:00.000Z')]);
  expect(plan).toEqual({ aEnvoyer: [], aAppliquer: [] });
});

test('un enregistrement connu d’un seul côté est répliqué', () => {
  const plan = planMerge([rec('local-seul', '2026-12-08T10:00:00.000Z')], [rec('distant-seul', '2026-12-09T10:00:00.000Z')]);
  expect(plan.aEnvoyer.map(r => r.id)).toEqual(['local-seul']);
  expect(plan.aAppliquer.map(r => r.id)).toEqual(['distant-seul']);
});

test('une suppression distante plus récente gagne sur une modification locale', () => {
  const plan = planMerge(
    [rec('a', '2026-12-07T10:00:00.000Z')],
    [rec('a', '2026-12-08T10:00:00.000Z', true)]
  );
  expect(plan.aAppliquer).toHaveLength(1);
  expect(plan.aAppliquer[0].deleted).toBe(true);
});

test('une modification locale plus récente gagne sur une suppression distante', () => {
  const plan = planMerge(
    [rec('a', '2026-12-09T10:00:00.000Z')],
    [rec('a', '2026-12-08T10:00:00.000Z', true)]
  );
  expect(plan.aEnvoyer).toHaveLength(1);
  expect(plan.aEnvoyer[0].deleted).toBe(false);
});

test('deux listes vides ne produisent rien', () => {
  expect(planMerge([], [])).toEqual({ aEnvoyer: [], aAppliquer: [] });
});
