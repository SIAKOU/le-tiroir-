/**
 * Activation de l'espace professionnel : trois champs, et l'application reste
 * la même. L'espace personnel n'est jamais remplacé.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { createEntrepriseEspace, type Espace } from '../db/espaceRepo';

export interface EntrepriseScreenProps {
  onCree?: (espace: Espace) => void;
  onAnnuler?: () => void;
}

export function EntrepriseScreen({ onCree, onAnnuler }: EntrepriseScreenProps) {
  const [nom, setNom] = useState('');
  const [activite, setActivite] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);

  const creer = async () => {
    if (nom.trim().length === 0) {
      setErreur('Le nom de l’entreprise est obligatoire.');
      return;
    }
    setErreur(null);
    setCreation(true);
    try {
      const espace = await createEntrepriseEspace(nom);
      onCree?.(espace);
    } catch {
      setErreur("L’espace n’a pas pu être créé.");
    } finally {
      setCreation(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      <Text style={styles.titre}>Ajouter un espace entreprise</Text>
      <Text style={styles.sousTitre}>
        Tes papiers personnels restent séparés : rien ne se mélange.
      </Text>

      <Text style={styles.label}>Nom de l’entreprise</Text>
      <TextInput
        style={styles.input}
        value={nom}
        onChangeText={setNom}
        accessibilityLabel="Nom de l’entreprise"
        placeholder="Ma SARL"
      />

      <Text style={styles.label}>Activité</Text>
      <TextInput
        style={styles.input}
        value={activite}
        onChangeText={setActivite}
        accessibilityLabel="Activité"
        placeholder="Plomberie, conseil, restauration…"
      />

      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

      <Pressable
        style={[styles.bouton, creation && styles.boutonInactif]}
        onPress={creer}
        disabled={creation}
        accessibilityRole="button"
      >
        <Text style={styles.boutonTexte}>Créer l’espace</Text>
      </Pressable>

      {onAnnuler ? (
        <Pressable style={styles.annuler} onPress={onAnnuler} accessibilityRole="button">
          <Text style={styles.annulerTexte}>Plus tard</Text>
        </Pressable>
      ) : null}

      <View style={styles.note}>
        <Text style={styles.noteTexte}>
          En espace entreprise, les types changent : contrats, attestations, habilitations,
          contrôles obligatoires.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  titre: { fontSize: 24, fontWeight: '700', color: '#1A1A1A' },
  sousTitre: { fontSize: 14, color: '#6B6B6B', marginTop: 6, marginBottom: 24 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#6B6B6B', marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
    marginBottom: 16,
  },
  erreur: { color: '#B3261E', marginBottom: 12 },
  bouton: { backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  boutonInactif: { opacity: 0.5 },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  annuler: { alignItems: 'center', paddingVertical: 14 },
  annulerTexte: { color: '#6B6B6B', fontSize: 15 },
  note: { marginTop: 24, backgroundColor: '#EDEDED', borderRadius: 12, padding: 14 },
  noteTexte: { fontSize: 13, color: '#3A3A3A', lineHeight: 19 },
});
