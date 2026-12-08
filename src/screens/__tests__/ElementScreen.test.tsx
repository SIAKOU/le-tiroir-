import { fireEvent, render } from '@testing-library/react-native';
import { ElementScreen } from '../ElementScreen';
import type { Element } from '../../db/elementRepo';

jest.mock('../../db/documentRepo', () => ({
  listDocuments: jest.fn(async () => []),
}));

const element: Element = {
  id: 'e1',
  espaceId: 'perso',
  personneId: null,
  titre: 'Passeport',
  type: 'identite',
  emetteur: 'Préfecture',
  dateEmission: '2026-03-14',
  dateEcheance: '2027-03-14',
  recurrence: 'aucune',
  montant: null,
  devise: 'EUR',
  emplacementOriginal: 'Tiroir du bureau',
  note: null,
  creeLe: '2026-12-08T10:00:00.000Z',
  modifieLe: '2026-12-08T10:00:00.000Z',
};

test('affiche l’échéance en clair et le nombre de jours restants', async () => {
  const r = await render(<ElementScreen element={element} now={new Date(2027, 2, 1)} />);
  expect(r.getByText('14/03/2027')).toBeTruthy();
  expect(r.getByText(/dans 13 jours/)).toBeTruthy();
});

test('affiche où se trouve l’original', async () => {
  const r = await render(<ElementScreen element={element} now={new Date(2027, 2, 1)} />);
  expect(r.getByText('Tiroir du bureau')).toBeTruthy();
});

test('permet de corriger une date mal lue par l’OCR', async () => {
  const onModifierDate = jest.fn();
  const r = await render(
    <ElementScreen element={element} now={new Date(2027, 2, 1)} onModifierDate={onModifierDate} />
  );

  await fireEvent.press(r.getByText('Corriger la date'));
  await fireEvent.changeText(r.getByLabelText('Nouvelle échéance'), '01/01/2028');
  await fireEvent.press(r.getByText('Valider'));

  expect(onModifierDate).toHaveBeenCalledWith('2028-01-01');
});
