/**
 * Racine de l'application : verrou, accueil, et les écrans qui s'ouvrent
 * depuis l'accueil.
 *
 * Pas de bibliothèque de navigation : un état d'écran suffit pour six vues, et
 * une pile complète serait de la dépendance sans usage.
 */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getElement, updateElement, type Element } from '../db/elementRepo';
import { ensurePersonalEspace, getEntrepriseEspace } from '../db/espaceRepo';
import { askPermission } from '../notify/schedule';
import { rafraichirRappels } from '../notify/refresh';
import { synchroniserMaintenant } from '../sync/service';
import { useAppLock } from '../security/lock';
import { CaptureScreen } from '../screens/CaptureScreen';
import { ElementScreen } from '../screens/ElementScreen';
import { EntrepriseScreen } from '../screens/EntrepriseScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { PartageScreen } from '../screens/PartageScreen';
import { RejoindreScreen } from '../screens/RejoindreScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

type Ecran =
  | 'accueil'
  | 'capture'
  | 'fiche'
  | 'recherche'
  | 'reglages'
  | 'entreprise'
  | 'partage'
  | 'rejoindre';

export function Root() {
  const { state, unlock } = useAppLock();
  const [erreur, setErreur] = useState<string | null>(null);
  const [ecran, setEcran] = useState<Ecran>('accueil');
  const [espaceActif, setEspaceActif] = useState<string>('');
  const [typeEspace, setTypeEspace] = useState<'personnel' | 'entreprise'>('personnel');
  const [element, setElement] = useState<Element | null>(null);

  // Reprogrammation des rappels à l'ouverture : un redémarrage du téléphone
  // peut avoir effacé les notifications planifiées.
  useEffect(() => {
    if (state !== 'ouvert') return;
    let annule = false;
    (async () => {
      await askPermission();
      if (annule) return;
      await rafraichirRappels(null);
      // Hors ligne, l'échec est normal et silencieux : les données locales
      // restent la source de vérité.
      try {
        await synchroniserMaintenant();
      } catch {
        // ignoré volontairement
      }
    })();
    return () => {
      annule = true;
    };
  }, [state]);

  const onUnlock = useCallback(async () => {
    const ok = await unlock();
    setErreur(ok ? null : 'Déverrouillage annulé.');
  }, [unlock]);

  const ouvrirFiche = useCallback(async (elementId: string) => {
    const trouve = await getElement(elementId);
    if (!trouve) return;
    setElement(trouve);
    setEcran('fiche');
  }, []);

  // « Tout voir » n'est pas un espace d'écriture : un nouveau document va
  // toujours dans l'espace personnel quand aucune entreprise n'est active.
  const demarrerCapture = useCallback(async (espaceId: string | null) => {
    const cible = espaceId ?? (await ensurePersonalEspace()).id;
    const entreprise = await getEntrepriseEspace();
    setTypeEspace(entreprise && entreprise.id === cible ? 'entreprise' : 'personnel');
    setEspaceActif(cible);
    setEcran('capture');
  }, []);

  const retour = useCallback(() => setEcran('accueil'), []);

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
        typeEspace={typeEspace}
        onTermine={() => {
          void rafraichirRappels(null);
          void synchroniserMaintenant().catch(() => undefined);
          setEcran('accueil');
        }}
        onAnnuler={retour}
      />
    );
  }

  if (ecran === 'fiche' && element) {
    return (
      <ElementScreen
        element={element}
        onRetour={retour}
        onModifierDate={async iso => {
          const corrige = await updateElement(element.id, { dateEcheance: iso });
          if (corrige) setElement(corrige);
          await rafraichirRappels(null);
        }}
      />
    );
  }

  if (ecran === 'recherche') {
    return <SearchScreen espaceId={null} onOuvrir={ouvrirFiche} />;
  }

  if (ecran === 'entreprise') {
    return (
      <EntrepriseScreen
        onCree={async () => {
          await rafraichirRappels(null);
          setEcran('accueil');
        }}
        onAnnuler={retour}
      />
    );
  }

  if (ecran === 'partage') {
    return <PartageScreen onRetour={retour} onContinuer={retour} />;
  }

  if (ecran === 'rejoindre') {
    return <RejoindreScreen onRetour={retour} onRejoindre={retour} />;
  }

  if (ecran === 'reglages') {
    return (
      <SettingsScreen
        onEffacer={retour}
        onAjouterEntreprise={() => setEcran('entreprise')}
        onVoirRappels={retour}
        onPartager={() => setEcran('partage')}
        onRejoindre={() => setEcran('rejoindre')}
      />
    );
  }

  return (
    <HomeScreen
      onScanner={demarrerCapture}
      onOuvrir={ouvrirFiche}
      onRecherche={() => setEcran('recherche')}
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
