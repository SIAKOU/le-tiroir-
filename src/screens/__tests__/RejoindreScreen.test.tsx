import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { RejoindreScreen } from '../RejoindreScreen';

const FOYER = '6f1b6c1e-1111-2222-3333-444455556666';

test('refuse un lien incomplet', async () => {
  const onRejoindre = jest.fn();
  const r = await render(<RejoindreScreen onRejoindre={onRejoindre} />);

  await fireEvent.changeText(r.getByLabelText('Lien de partage'), 'K7QM-3XV9');
  await fireEvent.press(r.getByText('Rejoindre'));

  expect(onRejoindre).not.toHaveBeenCalled();
  await waitFor(() => expect(r.getByText(/lien de partage n’est pas valide/i)).toBeTruthy());
});

test('accepte un lien complet tapé en minuscules', async () => {
  const onRejoindre = jest.fn();
  const r = await render(<RejoindreScreen onRejoindre={onRejoindre} />);

  await fireEvent.changeText(
    r.getByLabelText('Lien de partage'),
    `letiroir://f/${FOYER}/k7qm-3xv9-pk2b-rt4n`
  );
  await fireEvent.press(r.getByText('Rejoindre'));

  await waitFor(() => expect(onRejoindre).toHaveBeenCalled());
  const lien = onRejoindre.mock.calls[0][0] as string;
  expect(lien).toContain(FOYER);
  expect(lien).toContain('K7QM3XV9PK2BRT4N');
});
