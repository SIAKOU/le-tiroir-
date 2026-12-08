import { toPlanInputs } from '../schedule';
import { defaultDelais } from '../../domain/echeance';

test('construit les entrées du plan à partir des éléments', () => {
  const items = toPlanInputs(
    [
      {
        id: 'a',
        titre: 'Passeport',
        type: 'identite',
        dateEcheance: '2027-03-14',
        recurrence: 'aucune',
      },
    ],
    defaultDelais
  );

  expect(items).toEqual([
    {
      id: 'a',
      titre: 'Passeport',
      type: 'identite',
      dateEcheance: '2027-03-14',
      recurrence: 'aucune',
      delais: [90],
    },
  ]);
});

test('un élément sans date reste dans les entrées, le plan l’ignore', () => {
  const items = toPlanInputs(
    [{ id: 'b', titre: 'Sans date', type: 'autre', dateEcheance: null, recurrence: 'aucune' }],
    defaultDelais
  );
  expect(items[0].dateEcheance).toBeNull();
});
