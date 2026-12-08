import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { RejoindreScreen } from '../RejoindreScreen';

test('refuse un code incomplet', async () => {
  const onRejoindre = jest.fn();
  const r = await render(<RejoindreScreen onRejoindre={onRejoindre} />);

  await fireEvent.changeText(r.getByLabelText('Code de partage'), 'K7QM-3XV9');
  await fireEvent.press(r.getByText('Rejoindre'));

  expect(onRejoindre).not.toHaveBeenCalled();
  await waitFor(() => expect(r.getByText(/code n’est pas complet/i)).toBeTruthy());
});

test('accepte un code valide tapé en minuscules avec des espaces', async () => {
  const onRejoindre = jest.fn();
  const r = await render(<RejoindreScreen onRejoindre={onRejoindre} />);

  await fireEvent.changeText(
    r.getByLabelText('Code de partage'),
    'k7qm 3xv9 pk2b rt4n'
  );
  await fireEvent.press(r.getByText('Rejoindre'));

  await waitFor(() => expect(onRejoindre).toHaveBeenCalledWith('K7QM3XV9PK2BRT4N'));
});
