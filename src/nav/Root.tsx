/**
 * Racine de l'application : verrou d'abord, accueil ensuite.
 *
 * Pas de bibliothèque de navigation pour l'instant : les écrans de la v1
 * s'empilent depuis l'accueil et reviennent par un bouton. Une pile complète
 * serait de la dépendance sans usage.
 */
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppLock } from '../security/lock';
import { HomeScreen } from '../screens/HomeScreen';

export function Root() {
  const { state, unlock } = useAppLock();
  const [erreur, setErreur] = useState<string | null>(null);

  const onUnlock = useCallback(async () => {
    const ok = await unlock();
    setErreur(ok ? null : 'Déverrouillage annulé.');
  }, [unlock]);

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

  return <HomeScreen />;
}

const styles = StyleSheet.create({
  ecran: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F5F2', padding: 24 },
  titre: { fontSize: 32, fontWeight: '700', color: '#1A1A1A' },
  sous: { fontSize: 15, color: '#6B6B6B', marginTop: 8, marginBottom: 32 },
  bouton: { backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 16, paddingHorizontal: 32 },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  erreur: { color: '#B3261E', marginTop: 16 },
});
