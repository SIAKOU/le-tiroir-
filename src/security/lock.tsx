/**
 * Verrouillage de l'interface et déverrouillage biométrique.
 *
 * La clé de base reste dans le Keychain : ce verrou protège l'accès à l'écran,
 * pas la clé elle-même. Une biométrie indisponible ou refusée n'enferme jamais
 * l'utilisateur dehors — il retombe sur la saisie du code de l'appareil.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { shouldRelock } from './relock';

export type LockState = 'verrouille' | 'ouvert';

export const BIOMETRIC_ENABLED_KEY = 'lettiroir.biometric';

export interface AppLock {
  state: LockState;
  unlock: () => Promise<boolean>;
  verrouiller: () => void;
}

export function useAppLock(initial: LockState = 'verrouille'): AppLock {
  const [state, setState] = useState<LockState>(initial);
  const backgroundSince = useRef<number | null>(null);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next === 'background' || next === 'inactive') {
        if (backgroundSince.current === null) backgroundSince.current = Date.now();
        return;
      }
      if (next === 'active' && backgroundSince.current !== null) {
        const since = backgroundSince.current;
        backgroundSince.current = null;
        if (shouldRelock(since, Date.now())) setState('verrouille');
      }
    };
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, []);

  const unlock = useCallback(async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !enrolled) {
      // Pas de biométrie : le code de l'appareil fait office de repli.
      const fallback = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Déverrouiller Le Tiroir',
        disableDeviceFallback: false,
      });
      setState(fallback.success ? 'ouvert' : 'verrouille');
      return fallback.success;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Déverrouiller Le Tiroir',
      cancelLabel: 'Annuler',
    });
    setState(result.success ? 'ouvert' : 'verrouille');
    return result.success;
  }, []);

  const verrouiller = useCallback(() => setState('verrouille'), []);

  return { state, unlock, verrouiller };
}
