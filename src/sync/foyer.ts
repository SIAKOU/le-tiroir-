/**
 * Code de partage d'un foyer.
 *
 * Un code se dicte au téléphone et se recopie à la main sur un second appareil.
 * L'alphabet exclut donc 0/O et 1/I/L, que personne ne distingue dans une
 * conversation ou sur un écran fêlé. 16 caractères sur 31 symboles : environ
 * 79 bits d'entropie, hors de portée d'une attaque par force brute sur les
 * blobs volés.
 */

export const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export const LONGUEUR_CODE = 16;
const TAILLE_GROUPE = 4;
export const TAILLE_SEL = 16;

/** Tire un caractère uniformément dans l'alphabet. */
function caractere(): string {
  // Rejet des valeurs hors champ pour éviter le biais du modulo.
  const limite = 256 - (256 % ALPHABET.length);
  for (;;) {
    const octet = new Uint8Array(1);
    globalThis.crypto.getRandomValues(octet);
    if (octet[0] < limite) {
      return ALPHABET[octet[0] % ALPHABET.length];
    }
  }
}

/** Génère un code lisible, par groupes de quatre : `K7QM-3XV9-PL2B-RT4N`. */
export function genererCodePartage(): string {
  const groupes: string[] = [];
  for (let groupe = 0; groupe < LONGUEUR_CODE / TAILLE_GROUPE; groupe += 1) {
    let bloc = '';
    for (let i = 0; i < TAILLE_GROUPE; i += 1) {
      bloc += caractere();
    }
    groupes.push(bloc);
  }
  return groupes.join('-');
}

/** Supprime tout ce qui n'est pas un symbole du code, et passe en majuscules. */
export function normaliserCode(code: string): string {
  return (code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Vrai si le code est complet et n'utilise que l'alphabet autorisé. */
export function validerCode(code: string): boolean {
  const normalise = normaliserCode(code);
  if (normalise.length !== LONGUEUR_CODE) return false;
  return Array.from(normalise).every(symbole => ALPHABET.includes(symbole));
}

/** Le sel public du foyer : identique sur tous les appareils, il n'est pas secret. */
export function genererSel(): Uint8Array {
  const sel = new Uint8Array(TAILLE_SEL);
  globalThis.crypto.getRandomValues(sel);
  return sel;
}
