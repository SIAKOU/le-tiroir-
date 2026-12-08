import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { EntrepriseScreen } from '../EntrepriseScreen';
import { createEntrepriseEspace } from '../../db/espaceRepo';

jest.mock('../../db/espaceRepo', () => ({
  createEntrepriseEspace: jest.fn(async () => ({
    id: 'pro',
    nom: 'Ma SARL',
    type: 'entreprise',
    actif: 1,
  })),
}));

const mockCreate = createEntrepriseEspace as jest.MockedFunction<typeof createEntrepriseEspace>;

beforeEach(() => {
  mockCreate.mockClear();
});

test('crée l’espace entreprise avec le nom saisi', async () => {
  const onCree = jest.fn();
  const r = await render(<EntrepriseScreen onCree={onCree} />);

  await fireEvent.changeText(r.getByLabelText('Nom de l’entreprise'), 'Ma SARL');
  await fireEvent.changeText(r.getByLabelText('Activité'), 'Plomberie');
  await fireEvent.press(r.getByText('Créer l’espace'));

  await waitFor(() => expect(mockCreate).toHaveBeenCalledWith('Ma SARL'));
  expect(onCree).toHaveBeenCalled();
});

test('n’appelle rien si le nom est vide', async () => {
  const r = await render(<EntrepriseScreen />);
  await fireEvent.press(r.getByText('Créer l’espace'));
  expect(mockCreate).not.toHaveBeenCalled();
  expect(r.getByText(/nom de l’entreprise est obligatoire/i)).toBeTruthy();
});
