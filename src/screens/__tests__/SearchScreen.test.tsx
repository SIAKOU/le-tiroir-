import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SearchScreen } from '../SearchScreen';

jest.mock('../../db/searchRepo', () => ({
  searchElements: jest.fn(async () => [
    {
      elementId: 'e1',
      titre: 'Facture électroménager',
      extrait: 'Darty — facture lave-linge 499,00 €',
      pertinence: 0,
    },
  ]),
}));

test('cherche à chaque frappe et affiche l’extrait', async () => {
  const r = await render(<SearchScreen espaceId={null} />);
  await fireEvent.changeText(r.getByLabelText('Rechercher'), 'lave-linge');
  await waitFor(() => expect(r.getByText('Facture électroménager')).toBeTruthy());
  expect(r.getByText(/lave-linge/)).toBeTruthy();
});

test('affiche un état vide avant toute recherche', async () => {
  const r = await render(<SearchScreen espaceId={null} />);
  expect(r.getByText(/Cherche un papier/i)).toBeTruthy();
});

test('ouvre la fiche quand on touche un résultat', async () => {
  const onOuvrir = jest.fn();
  const r = await render(<SearchScreen espaceId={null} onOuvrir={onOuvrir} />);
  await fireEvent.changeText(r.getByLabelText('Rechercher'), 'lave-linge');
  await waitFor(() => expect(r.getByText('Facture électroménager')).toBeTruthy());
  await fireEvent.press(r.getByText('Facture électroménager'));
  expect(onOuvrir).toHaveBeenCalledWith('e1');
});
