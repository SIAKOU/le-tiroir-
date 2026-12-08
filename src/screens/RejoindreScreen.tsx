/**
 * Rejoindre un foyer existant : on saisit le code, on le corrige si besoin.
 *
 * Le champ accepte les minuscules, les espaces et les tirets — les gens tapent
 * comme ils parlent. La validation se fait sur le code normalisé.
 */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { decoderLienFoyer, encoderLienFoyer } from '../sync/foyer';

export interface RejoindreScreenProps {
  onRejoindre?: (lien: string) => void;
  onRetour?: () => void;
}

export function RejoindreScreen({ onRejoindre, onRetour }: RejoindreScreenProps) {
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const valider = () => {
    const decode = decoderLienFoyer(saisie);
    if (!decode) {
      setErreur(
        'Le lien de partage n’est pas valide. Il commence par letiroir://f/ et contient le code du foyer.'
      );
      return;
    }
    setErreur(null);
    onRejoindre?.(encoderLienFoyer(decode.foyerId, decode.code));
  };

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      {onRetour ? (
        <Pressable onPress={onRetour} accessibilityRole="button" style={styles.retour}>
          <Text style={styles.retourTexte}>Retour</Text>
        </Pressable>
      ) : null}

      <Text style={styles.titre}>Rejoindre un tiroir</Text>
      <Text style={styles.sousTitre}>
        Colle le lien que la personne qui partage t’a envoyé. Il commence par letiroir://f/ et
        contient le code du foyer.
      </Text>

      <TextInput
        style={styles.champ}
        value={saisie}
        onChangeText={texte => {
          setSaisie(texte);
          setErreur(null);
        }}
        accessibilityLabel="Lien de partage"
        placeholder="letiroir://f/…/K7QM-3XV9-PK2B-RT4N"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

      <Pressable style={styles.bouton} onPress={valider} accessibilityRole="button">
        <Text style={styles.boutonTexte}>Rejoindre</Text>
      </Pressable>

      <View style={styles.note}>
        <Text style={styles.noteTexte}>
          Tes papiers personnels restent séparés et ne partent pas dans ce foyer.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  retour: { paddingVertical: 8 },
  retourTexte: { color: '#6B6B6B', fontSize: 15 },
  titre: { fontSize: 26, fontWeight: '700', color: '#1A1A1A', marginTop: 8 },
  sousTitre: { fontSize: 15, color: '#4A4A4A', marginTop: 8, marginBottom: 24, lineHeight: 22 },
  champ: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DAD6CC',
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    color: '#1A1A1A',
  },
  erreur: { color: '#B3261E', marginTop: 10 },
  bouton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  note: { marginTop: 24, backgroundColor: '#EDEDED', borderRadius: 12, padding: 14 },
  noteTexte: { fontSize: 13, color: '#3A3A3A', lineHeight: 19 },
});
