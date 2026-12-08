import {
  ALPHABET,
  genererCodePartage,
  genererSel,
  normaliserCode,
  validerCode,
} from '../foyer';

test('le code de partage se lit et se recopie à la main', () => {
  const code = genererCodePartage();
  expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
});

test('l’alphabet exclut les caractères qu’on confond en recopiant', () => {
  for (const ambigu of ['0', 'O', '1', 'I', 'L']) {
    expect(ALPHABET).not.toContain(ambigu);
  }
});

test('deux codes générés ne se ressemblent pas', () => {
  const codes = new Set(Array.from({ length: 100 }, () => genererCodePartage()));
  expect(codes.size).toBe(100);
});

test('la normalisation pardonne les minuscules et les espaces', () => {
  expect(normaliserCode('k7qm 3xv9-pk2b rt4n')).toBe('K7QM3XV9PK2BRT4N');
  expect(normaliserCode('K7QM-3XV9-PK2B-RT4N')).toBe('K7QM3XV9PK2BRT4N');
});

test('un code incomplet ou hors alphabet est refusé', () => {
  expect(validerCode('K7QM-3XV9-PK2B-RT4N')).toBe(true);
  expect(validerCode('k7qm 3xv9 pk2b rt4n')).toBe(true);
  expect(validerCode('K7QM-3XV9-PK2B')).toBe(false);
  expect(validerCode('K7QM-3XV9-PK2B-RT4N5')).toBe(false);
  expect(validerCode('K7QM-3XV9-PK2B-RT0N')).toBe(false);
  expect(validerCode('')).toBe(false);
});

test('le sel fait 16 octets aléatoires', () => {
  const a = genererSel();
  const b = genererSel();
  expect(a).toHaveLength(16);
  expect(Array.from(a)).not.toEqual(Array.from(b));
});
