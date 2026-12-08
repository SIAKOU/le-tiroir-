import { decoderLienFoyer, encoderLienFoyer } from '../foyer';

const FOYER = '6f1b6c1e-1111-2222-3333-444455556666';

test('un lien de partage se relit', () => {
  const lien = encoderLienFoyer(FOYER, 'k7qm-3xv9-pk2b-rt4n');
  expect(decoderLienFoyer(lien)).toEqual({ foyerId: FOYER, code: 'K7QM3XV9PK2BRT4N' });
});

test('refuse un lien sans foyer ou sans code valide', () => {
  expect(decoderLienFoyer('')).toBeNull();
  expect(decoderLienFoyer('https://exemple.fr')).toBeNull();
  expect(decoderLienFoyer('letiroir://f/')).toBeNull();
  expect(decoderLienFoyer(`letiroir://f/${FOYER}`)).toBeNull();
  expect(decoderLienFoyer(`letiroir://f/${FOYER}/trop-court`)).toBeNull();
});

test('accepte un code tapé en minuscules dans le lien', () => {
  expect(decoderLienFoyer(`letiroir://f/${FOYER}/k7qm3xv9pk2brt4n`)?.code).toBe(
    'K7QM3XV9PK2BRT4N'
  );
});
