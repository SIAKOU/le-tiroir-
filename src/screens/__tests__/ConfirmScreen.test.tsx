import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { ConfirmScreen } from '../ConfirmScreen';
import { createElement } from '../../db/elementRepo';

jest.mock('../../ocr/scan', () => ({
  reconnaitreTexte: jest.fn(async () => 'MAIF — Attestation d’assurance habitation'),
  conserverPage: jest.fn(async (uri: string) => uri),
  scanDocument: jest.fn(),
}));

jest.mock('../../ocr/parse', () => ({
  parseDocument: jest.fn(() => ({
    titre: 'Attestation MAIF',
    emetteur: 'MAIF',
    dateEmission: null,
    dateEcheance: '2026-12-31',
    montant: 312,
  })),
  guessType: jest.fn(() => 'attestation'),
}));

jest.mock('../../db/elementRepo', () => ({
  createElement: jest.fn(async (input: unknown) => ({ id: 'nouvel-element', ...(input as object) })),
}));

jest.mock('../../db/documentRepo', () => ({
  addDocument: jest.fn(async (input: { chemin: string }) => ({ id: `doc-${input.chemin}`, ...input })),
  setOcrText: jest.fn(async () => undefined),
}));

const mockCreate = createElement as jest.MockedFunction<typeof createElement>;

beforeEach(() => {
  mockCreate.mockClear();
});

test('pré-remplit le formulaire mais permet de tout corriger', async () => {
  const r = await render(<ConfirmScreen pages={['file:///p1.jpg']} espaceId="perso" />);

  await waitFor(() => expect(r.getByDisplayValue('Attestation MAIF')).toBeTruthy());
  await fireEvent.changeText(r.getByLabelText('Date d’échéance'), '31/12/2027');
  await fireEvent.press(r.getByText('Enregistrer'));

  expect(mockCreate).toHaveBeenCalledWith(
    expect.objectContaining({ dateEcheance: '2027-12-31', espaceId: 'perso' })
  );
});

test('un scan sans date s’enregistre quand même et demande la date', async () => {
  const { parseDocument } = jest.requireMock('../../ocr/parse');
  (parseDocument as jest.Mock).mockReturnValueOnce({
    titre: 'DOC',
    emetteur: null,
    dateEmission: null,
    dateEcheance: null,
    montant: null,
  });

  const r = await render(<ConfirmScreen pages={['file:///p2.jpg']} espaceId="perso" />);
  await waitFor(() => expect(r.getByDisplayValue('DOC')).toBeTruthy());

  await fireEvent.press(r.getByText('Enregistrer'));

  expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ dateEcheance: null }));
  await waitFor(() => expect(r.getByText(/Quand faut-il te prévenir/i)).toBeTruthy());
});

test('propose les types professionnels dans un espace entreprise', async () => {
  const r = await render(
    <ConfirmScreen pages={['file:///p.jpg']} espaceId="pro" typeEspace="entreprise" />
  );
  await waitFor(() => expect(r.getByText('Attestation')).toBeTruthy());
  expect(r.getByText('Habilitation')).toBeTruthy();
  expect(r.getByText('Contrat')).toBeTruthy();
  expect(r.queryByText('Logement')).toBeNull();
});

test('enregistre chaque page scannée et son texte OCR', async () => {
  const { addDocument, setOcrText } = jest.requireMock('../../db/documentRepo');
  addDocument.mockClear();
  setOcrText.mockClear();

  const r = await render(<ConfirmScreen pages={['file:///p1.jpg', 'file:///p2.jpg']} espaceId="perso" />);
  await waitFor(() => expect(r.getByDisplayValue('Attestation MAIF')).toBeTruthy());
  await fireEvent.press(r.getByText('Enregistrer'));

  await waitFor(() => expect(addDocument).toHaveBeenCalledTimes(2));
  expect(setOcrText).toHaveBeenCalledTimes(2);
  expect(addDocument).toHaveBeenCalledWith(
    expect.objectContaining({ elementId: 'nouvel-element', chemin: 'file:///p1.jpg' })
  );
});
