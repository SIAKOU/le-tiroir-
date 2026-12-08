import { buildPlan } from '../plan';

const FIXTURE = { recurrence: 'aucune' as const };

test('une échéance produit un rappel par palier', () => {
  const plan = buildPlan(
    [
      {
        ...FIXTURE,
        id: 'a',
        titre: 'Passeport',
        type: 'identite',
        dateEcheance: '2027-03-14',
        delais: [90, 30],
      },
    ],
    new Date(2026, 11, 8)
  );
  expect(plan.map(p => p.date)).toEqual(['2026-12-14', '2027-02-12']);
});

test('deux échéances le même jour donnent une seule notification', () => {
  const plan = buildPlan(
    [
      {
        ...FIXTURE,
        id: 'a',
        titre: 'Assurance',
        type: 'assurance',
        dateEcheance: '2026-12-20',
        delais: [1],
      },
      {
        ...FIXTURE,
        id: 'b',
        titre: 'Contrôle technique',
        type: 'controle',
        dateEcheance: '2026-12-20',
        delais: [1],
      },
    ],
    new Date(2026, 11, 8)
  );
  expect(plan).toHaveLength(1);
  expect(plan[0].elementIds).toEqual(['a', 'b']);
});

test('un rappel dans le passé n’est pas programmé', () => {
  const plan = buildPlan(
    [
      {
        ...FIXTURE,
        id: 'a',
        titre: 'Vieux',
        type: 'autre',
        dateEcheance: '2026-01-01',
        delais: [30],
      },
    ],
    new Date(2026, 11, 8)
  );
  expect(plan).toEqual([]);
});

test('une échéance récurrente dépassée programme la prochaine occurrence', () => {
  const plan = buildPlan(
    [
      {
        id: 'a',
        titre: 'Abonnement',
        type: 'abonnement',
        dateEcheance: '2026-06-01',
        recurrence: 'annuelle',
        delais: [30],
      },
    ],
    new Date(2026, 11, 8)
  );
  expect(plan.map(p => p.date)).toEqual(['2027-05-02']);
});

test('un élément sans date ne programme rien', () => {
  const plan = buildPlan(
    [{ ...FIXTURE, id: 'a', titre: 'Sans date', type: 'autre', dateEcheance: null, delais: [1] }],
    new Date(2026, 11, 8)
  );
  expect(plan).toEqual([]);
});

test('le rappel du jour même est conservé, celui d’hier est écarté', () => {
  const plan = buildPlan(
    [
      { ...FIXTURE, id: 'today', titre: 'Aujourd’hui', type: 'autre', dateEcheance: '2026-12-08', delais: [0] },
      { ...FIXTURE, id: 'past', titre: 'Hier', type: 'autre', dateEcheance: '2026-12-07', delais: [0] },
    ],
    new Date(2026, 11, 8)
  );
  expect(plan.map(p => p.elementIds)).toEqual([['today']]);
});
