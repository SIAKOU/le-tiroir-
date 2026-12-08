import { render, waitFor } from '@testing-library/react-native';
import { SettingsScreen } from '../SettingsScreen';

jest.mock('../../notify/schedule', () => ({
  listScheduled: jest.fn(async () => [
    { date: '2027-03-14', resume: 'Passeport' },
    { date: '2026-12-14', resume: 'Contrôle technique' },
  ]),
  syncNotifications: jest.fn(async () => 2),
}));

jest.mock('../../export/exportAll', () => ({
  exportAll: jest.fn(async () => 'file:///export.zip'),
}));

test('affiche les rappels réellement programmés pour le diagnostic', async () => {
  const r = await render(<SettingsScreen />);
  await waitFor(() => expect(r.getByText('Rappels programmés')).toBeTruthy());
  await waitFor(() => expect(r.getByText(/Contrôle technique/)).toBeTruthy());
});

test('propose l’export et l’effacement', async () => {
  const r = await render(<SettingsScreen />);
  expect(r.getByText('Exporter mes données')).toBeTruthy();
  expect(r.getByText('Tout effacer')).toBeTruthy();
});
