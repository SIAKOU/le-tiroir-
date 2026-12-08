/**
 * Chiffrement de bout en bout du partage.
 *
 * Le serveur ne reçoit que des blobs opaques : la clé du foyer est dérivée d'un
 * code de partage qui ne quitte jamais les appareils. XChaCha20-Poly1305 avec
 * un vecteur aléatoire par enregistrement, et une étiquette d'authentification
 * qui rejette toute altération.
 *
 * Conséquence assumée : perdre le code de partage, c'est perdre les données
 * partagées. Aucune récupération n'est possible, par construction.
 */
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

export const TAILLE_CLE = 32;
export const TAILLE_NONCE = 24;
export const ITERATIONS_KDF = 210_000;

/**
 * Dérive la clé du foyer depuis le code de partage.
 *
 * PBKDF2-SHA256 avec 210 000 itérations : lent pour un attaquant qui aurait
 * volé les blobs, imperceptible pour un téléphone qui déverrouille une fois.
 */
export function deriveKey(code: string, sel: Uint8Array): Uint8Array {
  if (sel.length < 16) {
    throw new Error('Le sel doit faire au moins 16 octets.');
  }
  return Uint8Array.from(
    pbkdf2(sha256, code.normalize('NFKC'), sel, { c: ITERATIONS_KDF, dkLen: TAILLE_CLE })
  );
}

function nonceAleatoire(): Uint8Array {
  const nonce = new Uint8Array(TAILLE_NONCE);
  globalThis.crypto.getRandomValues(nonce);
  return nonce;
}

/** Chiffre des octets : renvoie `nonce || chiffré`. */
export function encryptBytes(cle: Uint8Array, clair: Uint8Array): Uint8Array {
  const nonce = nonceAleatoire();
  const chiffre = xchacha20poly1305(cle, nonce).encrypt(clair);
  const sortie = new Uint8Array(nonce.length + chiffre.length);
  sortie.set(nonce, 0);
  sortie.set(chiffre, nonce.length);
  return sortie;
}

/** Déchiffre `nonce || chiffré`. Lève si la clé est fausse ou le contenu altéré. */
export function decryptBytes(cle: Uint8Array, paquet: Uint8Array): Uint8Array {
  if (paquet.length <= TAILLE_NONCE) {
    throw new Error('Paquet chiffré trop court.');
  }
  const nonce = paquet.subarray(0, TAILLE_NONCE);
  const chiffre = paquet.subarray(TAILLE_NONCE);
  return xchacha20poly1305(cle, nonce).decrypt(chiffre);
}

const encodeur = new TextEncoder();
const decodeur = new TextDecoder();

export const encryptText = (cle: Uint8Array, clair: string): Uint8Array =>
  encryptBytes(cle, encodeur.encode(clair));

export const decryptText = (cle: Uint8Array, paquet: Uint8Array): string =>
  decodeur.decode(decryptBytes(cle, paquet));
