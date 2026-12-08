/**
 * Base64 sans dépendance.
 *
 * `atob`/`btoa` n'existent pas partout sur React Native, et `Buffer` n'y est pas
 * non plus. Cette implémentation est donc la seule qui fonctionne à l'identique
 * sur iOS, Android et dans les tests.
 */

const ALPHABET_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const VALEURS = new Map(Array.from(ALPHABET_B64, (symbole, index) => [symbole, index]));

export function bytesToBase64(octets: Uint8Array): string {
  let sortie = '';
  for (let i = 0; i < octets.length; i += 3) {
    const a = octets[i];
    const b = octets[i + 1];
    const c = octets[i + 2];

    sortie += ALPHABET_B64[a >> 2];
    sortie += ALPHABET_B64[((a & 3) << 4) | ((b ?? 0) >> 4)];

    if (b === undefined) {
      sortie += '==';
      break;
    }
    sortie += ALPHABET_B64[((b & 15) << 2) | ((c ?? 0) >> 6)];

    if (c === undefined) {
      sortie += '=';
      break;
    }
    sortie += ALPHABET_B64[c & 63];
  }
  return sortie;
}

export function base64ToBytes(base64: string): Uint8Array {
  const propre = (base64 ?? '').replace(/[^A-Za-z0-9+/]/g, '');
  if (propre.length === 0) return new Uint8Array([]);

  const octets: number[] = [];
  for (let i = 0; i < propre.length; i += 4) {
    const v1 = VALEURS.get(propre[i]) ?? 0;
    const v2 = VALEURS.get(propre[i + 1]) ?? 0;
    const v3 = VALEURS.get(propre[i + 2]);
    const v4 = VALEURS.get(propre[i + 3]);

    octets.push((v1 << 2) | (v2 >> 4));
    if (v3 !== undefined) octets.push(((v2 & 15) << 4) | (v3 >> 2));
    if (v4 !== undefined) octets.push(((v3 ?? 0) & 3) << 6 | v4);
  }
  return new Uint8Array(octets);
}
