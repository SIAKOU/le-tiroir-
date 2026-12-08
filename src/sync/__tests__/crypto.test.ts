// PBKDF2 à 210 000 itérations : ces tests dépassent le délai par défaut sous charge.
jest.setTimeout(30_000);

import { decryptBytes, deriveKey, encryptBytes } from '../crypto';

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();
const sel = new Uint8Array(16).fill(9);

test('déchiffre ce qui a été chiffré', () => {
  const cle = deriveKey('code de foyer', sel);
  const chiffre = encryptBytes(cle, encodeur.encode('Passeport Léa — 14/03/2027'));
  expect(decodeur.decode(decryptBytes(cle, chiffre))).toBe('Passeport Léa — 14/03/2027');
});

test('le chiffré ne laisse filtrer aucun mot du clair', () => {
  const cle = deriveKey('code de foyer', sel);
  const chiffre = encryptBytes(cle, encodeur.encode('Passeport Léa'));
  const brut = decodeur.decode(chiffre);
  expect(brut).not.toContain('Passeport');
  expect(brut).not.toContain('Léa');
});

test('deux chiffrements du même contenu diffèrent (vecteur aléatoire)', () => {
  const cle = deriveKey('code de foyer', sel);
  const a = encryptBytes(cle, encodeur.encode('même texte'));
  const b = encryptBytes(cle, encodeur.encode('même texte'));
  expect(Array.from(a)).not.toEqual(Array.from(b));
});

test('un mauvais code ne déchiffre pas', () => {
  const bon = deriveKey('code de foyer', sel);
  const mauvais = deriveKey('autre code', sel);
  const chiffre = encryptBytes(bon, encodeur.encode('secret'));
  expect(() => decryptBytes(mauvais, chiffre)).toThrow();
});

test('un chiffré altéré est rejeté (intégrité)', () => {
  const cle = deriveKey('code de foyer', sel);
  const chiffre = encryptBytes(cle, encodeur.encode('secret'));
  const altere = new Uint8Array(chiffre);
  altere[altere.length - 1] ^= 0xff;
  expect(() => decryptBytes(cle, altere)).toThrow();
});

test('le même code et le même sel donnent la même clé', () => {
  expect(Array.from(deriveKey('abc', sel))).toEqual(Array.from(deriveKey('abc', sel)));
});

test('un sel différent donne une clé différente', () => {
  expect(Array.from(deriveKey('abc', sel))).not.toEqual(
    Array.from(deriveKey('abc', new Uint8Array(16).fill(3)))
  );
});
