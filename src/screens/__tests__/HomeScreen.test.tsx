import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { HomeScreen } from '../HomeScreen';

jest.mock('../../db/espaceRepo', () => ({
  ensurePersonalEspace: jest.fn(async () => ({
    id: 'perso',
    nom: 'Personnel',
    type: 'personnel',
    actif: 1,
  })),
  listEspaces: jest.fn(async () => [
    { id: 'perso', nom: 'Personnel', type: 'personnel', actif: 1 },
    { id: 'pro', nom: 'Ma SARL', type: 'entreprise', actif: 1 },
  ]),
}));

jest.mock('../../db/elementRepo', () => ({
  listDashboard: jest.fn(async () => ({
    retard: [
      { id: 'e1', titre: 'Assurance habitation', type: 'assurance', dateEcheance: '2026-12-04' },
    ],
    semaine: [
      { id: 'e2', titre: 'Contrôle technique', type: 'controle', dateEcheance: '2026-12-14' },
    ],
    mois: [{ id: 'e3', titre: 'Passeport Léa', type: 'identite', dateEcheance: '2026-12-30' }],
    aJour: 14,
  })),
}));

test('affiche les sections dans l’ordre urgence et le compteur « à jour »', async () => {
  const r = await render(<HomeScreen />);
  await waitFor(() => expect(r.getByText('En retard')).toBeTruthy());
  expect(r.getByText('Cette semaine')).toBeTruthy();
  expect(r.getByText('Ce mois-ci')).toBeTruthy();
  expect(r.getByText('14 à jour')).toBeTruthy();
  expect(r.getByText('Assurance habitation')).toBeTruthy();
});

test('le sélecteur propose Personnel, l’entreprise et Tout voir', async () => {
  const r = await render(<HomeScreen />);
  await waitFor(() => expect(r.getByText('Tout voir')).toBeTruthy());
  expect(r.getByText('Personnel')).toBeTruthy();
  expect(r.getByText('Ma SARL')).toBeTruthy();
});

test('ouvre la fiche d’un document quand on touche sa carte', async () => {
  const onOuvrir = jest.fn();
  const r = await render(<HomeScreen onOuvrir={onOuvrir} />);
  await waitFor(() => expect(r.getByText('Assurance habitation')).toBeTruthy());
  await fireEvent.press(r.getByText('Assurance habitation'));
  expect(onOuvrir).toHaveBeenCalledWith('e1');
});
