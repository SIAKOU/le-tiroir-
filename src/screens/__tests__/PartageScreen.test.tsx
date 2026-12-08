import { render } from '@testing-library/react-native';
import { PartageScreen } from '../PartageScreen';

test('affiche le code de foyer en blocs lisibles', async () => {
  const r = await render(<PartageScreen code="K7QM-3XV9-PK2B-RT4N" />);
  expect(r.getByText('K7QM')).toBeTruthy();
  expect(r.getByText('3XV9')).toBeTruthy();
  expect(r.getByText('PK2B')).toBeTruthy();
  expect(r.getByText('RT4N')).toBeTruthy();
});

test('avertit clairement de la perte irréversible du code', async () => {
  const r = await render(<PartageScreen code="K7QM-3XV9-PK2B-RT4N" />);
  expect(r.getByText(/sans ce code/i)).toBeTruthy();
  expect(r.getByText(/impossible/i)).toBeTruthy();
});

test('génère un code si aucun n’est fourni', async () => {
  const r = await render(<PartageScreen />);
  const blocs = r.getAllByLabelText(/bloc de code/);
  expect(blocs).toHaveLength(4);
});
