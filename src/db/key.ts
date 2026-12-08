/**
 * Clé de chiffrement de la base.
 *
 * La clé vit dans le Keychain (iOS) / Keystore (Android) via expo-secure-store.
 * Elle n'est jamais écrite en dur, jamais journalisée, jamais affichée.
 */
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export const DB_KEY_STORE = 'lettiroir.dbkey';

const HEX_32_BYTES = /^[0-9a-f]{64}$/;

/**
 * Convertit une clé hexadécimale de 32 octets au format littéral SQLCipher
 * `x'...'`. Rejette tout ce qui n'est pas exactement 64 caractères
 * hexadécimaux — ce qui interdit aussi toute injection dans le `PRAGMA key`.
 */
export function hexToSqlCipherKey(hex: string): string {
  if (!HEX_32_BYTES.test(hex)) {
    throw new Error('Clé de base invalide : 32 octets hexadécimaux attendus.');
  }
  return `x'${hex}'`;
}

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

/** Lit la clé existante ou en crée une nouvelle, puis la conserve. */
export async function getOrCreateDbKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DB_KEY_STORE);
  if (existing && HEX_32_BYTES.test(existing)) {
    return existing;
  }
  const bytes = await Crypto.getRandomBytesAsync(32);
  const hex = bytesToHex(bytes);
  await SecureStore.setItemAsync(DB_KEY_STORE, hex, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return hex;
}
