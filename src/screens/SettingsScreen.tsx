/**
 * Réglages : les délais de rappel, le verrouillage, le diagnostic des rappels
 * réellement programmés, l'export et l'effacement total.
 *
 * Le diagnostic est une fonctionnalité, pas un écran de développeur : sans lui,
 * personne ne peut vérifier qu'un rappel existe vraiment.
 */
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { listScheduled } from '../notify/schedule';
import { exportAll } from '../export/exportAll';

export interface SettingsScreenProps {
  onEffacer?: () => void;
  onAjouterEntreprise?: () => void;
  onVoirRappels?: () => void;
  onPartager?: () => void;
  onRejoindre?: () => void;
}

interface RappelProgramme {
  date: string;
  resume: string;
}

export function SettingsScreen({
  onEffacer,
  onAjouterEntreprise,
  onPartager,
  onRejoindre,
}: SettingsScreenProps) {
  const [rappels, setRappels] = useState<RappelProgramme[]>([]);
  const [biometrie, setBiometrie] = useState(true);

  useEffect(() => {
    let annule = false;
    listScheduled()
      .then(liste => {
        if (!annule) setRappels(liste);
      })
      .catch(() => {
        if (!annule) setRappels([]);
      });
    return () => {
      annule = true;
    };
  }, []);

  const onExport = async () => {
    const chemin = await exportAll();
    Alert.alert('Export prêt', chemin);
  };

  const onEffacerDemande = () => {
    Alert.alert(
      'Tout effacer ?',
      'Tous tes papiers, toutes tes dates et tous tes rappels seront supprimés de ce téléphone. Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Effacer', style: 'destructive', onPress: () => onEffacer?.() },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      <Text style={styles.titre}>Réglages</Text>

      <View style={styles.bloc}>
        <View style={styles.ligne}>
          <Text style={styles.ligneTexte}>Déverrouillage biométrique</Text>
          <Switch value={biometrie} onValueChange={setBiometrie} />
        </View>
        <Text style={styles.aide}>
          L’application se reverrouille après deux minutes en arrière-plan.
        </Text>
      </View>

      <Text style={styles.sectionTitre}>Rappels programmés</Text>
      <View style={styles.bloc}>
        {rappels.length === 0 ? (
          <Text style={styles.aide}>Aucun rappel programmé pour l’instant.</Text>
        ) : (
          rappels.map(rappel => (
            <View key={`${rappel.date}-${rappel.resume}`} style={styles.ligne}>
              <Text style={styles.ligneTexte} numberOfLines={1}>
                {rappel.resume}
              </Text>
              <Text style={styles.dateRappel}>{rappel.date}</Text>
            </View>
          ))
        )}
      </View>

      <Pressable style={styles.bouton} onPress={onExport} accessibilityRole="button">
        <Text style={styles.boutonTexte}>Exporter mes données</Text>
      </Pressable>

      {onPartager ? (
        <Pressable style={styles.bouton} onPress={onPartager} accessibilityRole="button">
          <Text style={styles.boutonTexte}>Partager mes papiers</Text>
        </Pressable>
      ) : null}

      {onRejoindre ? (
        <Pressable style={styles.bouton} onPress={onRejoindre} accessibilityRole="button">
          <Text style={styles.boutonTexte}>Rejoindre un tiroir</Text>
        </Pressable>
      ) : null}

      {onAjouterEntreprise ? (
        <Pressable style={styles.bouton} onPress={onAjouterEntreprise} accessibilityRole="button">
          <Text style={styles.boutonTexte}>Ajouter un espace entreprise</Text>
        </Pressable>
      ) : null}

      <Pressable style={styles.danger} onPress={onEffacerDemande} accessibilityRole="button">
        <Text style={styles.dangerTexte}>Tout effacer</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  titre: { fontSize: 26, fontWeight: '700', color: '#1A1A1A', marginBottom: 20 },
  sectionTitre: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#6B6B6B', marginBottom: 8 },
  bloc: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 20 },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  ligneTexte: { fontSize: 15, color: '#1A1A1A', flexShrink: 1 },
  dateRappel: { fontSize: 13, color: '#6B6B6B' },
  aide: { fontSize: 13, color: '#9B9B9B', marginTop: 8 },
  bouton: {
    backgroundColor: '#EDEDED',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginBottom: 12,
  },
  boutonTexte: { color: '#1A1A1A', fontSize: 16, fontWeight: '600' },
  danger: { borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  dangerTexte: { color: '#B3261E', fontSize: 16, fontWeight: '600' },
});
