/**
 * Racine de l'application : verrou d'abord, accueil ensuite, capture à la
 * demande.
 *
 * Pas de bibliothèque de navigation pour l'instant : trois écrans et un état
 * suffisent. Une pile complète serait de la dépendance sans usage.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppLock } from '../security/lock';
import { ensurePersonalEspace } from '../db/espaceRepo';
import { askPermission } from '../notify/schedule';
import { rafraichirRappels } from '../notify/refresh';
import { CaptureScreen } from '../screens/CaptureScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

type Ecran = 'accueil' | 'capture' | 'reglages';

export function Root() {
  const { state, unlock } = useAppLock();
  const [erreur, setErreur] = useState<string | null>(null);
  const [ecran, setEcran] = useState<Ecran>('accueil');
  const [espaceActif, setEspaceActif] = useState<string>('');

  // Reprogrammation des rappels à l'ouverture : un redémarrage du téléphone
  // peut avoir effacé les notifications planifiées.
  useEffect(() => {
    if (state !== 'ouvert') return;
    let annule = false;
    (async () => {
      await askPermission();
      if (annule) return;
      await rafraichirRappels(null);
    })();
    return () => {
      annule = true;
    };
  }, [state]);

  const onUnlock = useCallback(async () => {
    const ok = await unlock();
    setErreur(ok ? null : 'Déverrouillage annulé.');
  }, [unlock]);

  // « Tout voir » n'est pas un espace d'écriture : un nouveau document va
  // toujours dans l'espace personnel quand aucune entreprise n'est active.
  const demarrerCapture = useCallback(async (espaceId: string | null) => {
    const cible = espaceId ?? (await ensurePersonalEspace()).id;
    setEspaceActif(cible);
    setEcran('capture');
  }, []);

  if (state === 'verrouille') {
    return (
      <View style={styles.ecran}>
        <Text style={styles.titre}>Le Tiroir</Text>
        <Text style={styles.sous}>Tous tes papiers, toujours à jour.</Text>
        <Pressable style={styles.bouton} onPress={onUnlock} accessibilityRole="button">
          <Text style={styles.boutonTexte}>Déverrouiller</Text>
        </Pressable>
        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      </View>
    );
  }

  if (ecran === 'capture') {
    return (
      <CaptureScreen
        espaceId={espaceActif}
        onTermine={() => {
          void rafraichirRappels(null);
          setEcran('accueil');
        }}
        onAnnuler={() => setEcran('accueil')}
      />
    );
  }

  if (ecran === 'reglages') {
    return <SettingsScreen onEffacer={() => setEcran('accueil')} />;
  }

  return (
    <HomeScreen
      onScanner={demarrerCapture}
      onReglages={() => setEcran('reglages')}
    />
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F5F2', padding: 24 },
  titre: { fontSize: 32, fontWeight: '700', color: '#1A1A1A' },
  sous: { fontSize: 15, color: '#6B6B6B', marginTop: 8, marginBottom: 32 },
  bouton: { backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 16, paddingHorizontal: 32 },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  erreur: { color: '#B3261E', marginTop: 16 },
});
