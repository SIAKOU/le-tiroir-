import { base64ToBytes, bytesToBase64 } from '../base64';

test('fait un aller-retour sur des octets binaires, zéros compris', () => {
  const octets = new Uint8Array([0, 1, 255, 128, 42, 0, 7]);
  expect(Array.from(base64ToBytes(bytesToBase64(octets)))).toEqual(Array.from(octets));
});

test('respecte le remplissage sur les longueurs non multiples de trois', () => {
  expect(bytesToBase64(new Uint8Array([1]))).toBe('AQ==');
  expect(bytesToBase64(new Uint8Array([1, 2]))).toBe('AQI=');
  expect(bytesToBase64(new Uint8Array([1, 2, 3]))).toBe('AQID');
});

test('encode un tableau vide sans erreur', () => {
  expect(bytesToBase64(new Uint8Array([]))).toBe('');
  expect(Array.from(base64ToBytes(''))).toEqual([]);
});

test('un contenu chiffré de 200 octets survit au transport', () => {
  const octets = new Uint8Array(200);
  globalThis.crypto.getRandomValues(octets);
  expect(Array.from(base64ToBytes(bytesToBase64(octets)))).toEqual(Array.from(octets));
});
