/**
 * Persistance du foyer sur l'appareil.
 *
 * Le code de partage est aussi sensible que la clé de base : il vit dans le
 * Keychain (iOS) / Keystore (Android), jamais dans un fichier de préférences.
 * Il s'agit du seul endroit où le code existe en clair sur l'appareil.
 */
import * as SecureStore from 'expo-secure-store';
import { base64ToBytes, bytesToBase64 } from './base64';
import type { FoyerLocal } from './partage';

export const FOYER_STORE_KEY = 'lettiroir.foyer';

interface FoyerPersiste {
  espaceId: string;
  code: string;
  sel: string;
}

export async function sauverFoyer(foyer: FoyerLocal): Promise<void> {
  const valeur: FoyerPersiste = {
    espaceId: foyer.espaceId,
    code: foyer.code,
    sel: bytesToBase64(foyer.sel),
  };
  await SecureStore.setItemAsync(FOYER_STORE_KEY, JSON.stringify(valeur), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function lireFoyer(): Promise<FoyerLocal | null> {
  const brut = await SecureStore.getItemAsync(FOYER_STORE_KEY);
  if (!brut) return null;
  try {
    const valeur = JSON.parse(brut) as FoyerPersiste;
    if (!valeur.espaceId || !valeur.code || !valeur.sel) return null;
    return {
      espaceId: valeur.espaceId,
      code: valeur.code,
      sel: base64ToBytes(valeur.sel),
    };
  } catch {
    return null;
  }
}

export async function oublierFoyer(): Promise<void> {
  await SecureStore.deleteItemAsync(FOYER_STORE_KEY);
}

const curseurKey = (espaceId: string) => `lettiroir.curseur.${espaceId}`;

/**
 * Dernier horodatage synchronisé pour un foyer.
 *
 * Sans lui, chaque cycle redemande tout le foyer : coûteux sur un forfait
 * mobile, et inutile puisque le serveur sait filtrer par `updated_at`.
 */
export async function lireCurseur(espaceId: string): Promise<string | null> {
  return SecureStore.getItemAsync(curseurKey(espaceId));
}

export async function sauverCurseur(espaceId: string, updatedAt: string): Promise<void> {
  await SecureStore.setItemAsync(curseurKey(espaceId), updatedAt, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
