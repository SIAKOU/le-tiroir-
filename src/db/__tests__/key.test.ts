import { hexToSqlCipherKey } from '../key';

test('produit une clé SQLCipher au format x\'...\'', () => {
  const hex = 'a'.repeat(64);
  expect(hexToSqlCipherKey(hex)).toBe(`x'${hex}'`);
});

test('refuse une valeur qui n’est pas 32 octets en hexadécimal', () => {
  expect(() => hexToSqlCipherKey('')).toThrow();
  expect(() => hexToSqlCipherKey('xyz')).toThrow();
  expect(() => hexToSqlCipherKey('a'.repeat(63))).toThrow();
  expect(() => hexToSqlCipherKey("x' OR 1=1 --")).toThrow();
});
