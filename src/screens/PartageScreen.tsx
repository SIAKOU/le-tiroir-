/**
 * Partage d'un foyer.
 *
 * Le code est l'objet central de cet écran, traité comme un en-tête de document
 * administratif : chasse fixe, quatre blocs, une règle au-dessus et au-dessous.
 * Rien d'autre ne doit rivaliser avec lui, parce que c'est la seule chose que
 * l'utilisateur devra recopier à la main.
 */
import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { genererCodePartage } from '../sync/foyer';

export interface PartageScreenProps {
  code?: string;
  /** Lien complet à envoyer : il porte aussi l'identifiant du foyer. */
  lien?: string;
  onRetour?: () => void;
  onContinuer?: () => void;
}

export function PartageScreen({ code, lien, onRetour, onContinuer }: PartageScreenProps) {
  const codePartage = useMemo(() => code ?? genererCodePartage(), [code]);
  const blocs = codePartage.split('-');

  const partager = useCallback(async () => {
    await Share.share({
      message: lien
        ? `Rejoins mon tiroir Le Tiroir : ${lien}`
        : `Rejoins mon foyer Le Tiroir avec ce code : ${codePartage}`,
    });
  }, [codePartage, lien]);

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      {onRetour ? (
        <Pressable onPress={onRetour} accessibilityRole="button" style={styles.retour}>
          <Text style={styles.retourTexte}>Retour</Text>
        </Pressable>
      ) : null}

      <Text style={styles.titre}>Partager mes papiers</Text>
      <Text style={styles.sousTitre}>
        Saisis ce code sur l’autre appareil. Il ouvre le même tiroir, sans que personne
        d’autre puisse le lire.
      </Text>

      <View style={styles.entete}>
        <Text style={styles.mention}>Code du foyer</Text>
        <View style={styles.blocs}>
          {blocs.map((bloc, index) => (
            <Text
              key={`${bloc}-${index}`}
              style={styles.bloc}
              accessibilityLabel={`bloc de code ${index + 1}`}
            >
              {bloc}
            </Text>
          ))}
        </View>
        <Text style={styles.legende}>À recopier tel quel, seize caractères.</Text>
      </View>

      {lien ? (
        <View style={styles.blocLien}>
          <Text style={styles.mentionLien}>Lien à transmettre</Text>
          <Text style={styles.lien} selectable>
            {lien}
          </Text>
        </View>
      ) : null}

      <Pressable style={styles.bouton} onPress={partager} accessibilityRole="button">
        <Text style={styles.boutonTexte}>Envoyer le code</Text>
      </Pressable>

      <View style={styles.avertissement}>
        <Text style={styles.avertissementTitre}>Sans ce code, tout est perdu</Text>
        <Text style={styles.avertissementTexte}>
          Le tiroir partagé est chiffré sur ton téléphone, avec une clé qui vient de ce code.
          Personne ne peut la retrouver, ni nous, ni ton hébergeur. Si tu perds le code,
          l’accès aux papiers partagés devient définitivement impossible.
        </Text>
      </View>

      {onContinuer ? (
        <Pressable style={styles.continuer} onPress={onContinuer} accessibilityRole="button">
          <Text style={styles.continuerTexte}>J’ai noté le code</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  retour: { paddingVertical: 8 },
  retourTexte: { color: '#6B6B6B', fontSize: 15 },
  titre: { fontSize: 26, fontWeight: '700', color: '#1A1A1A', marginTop: 8 },
  sousTitre: { fontSize: 15, color: '#4A4A4A', marginTop: 8, marginBottom: 24, lineHeight: 22 },
  entete: {
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#1A1A1A',
    paddingVertical: 18,
    marginBottom: 24,
  },
  mention: { fontSize: 13, color: '#6B6B6B', letterSpacing: 1, marginBottom: 10 },
  blocs: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bloc: {
    fontFamily: 'Courier',
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A1A',
    letterSpacing: 2,
  },
  legende: { fontSize: 13, color: '#6B6B6B', marginTop: 10 },
  blocLien: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 20 },
  mentionLien: { fontSize: 12, color: '#6B6B6B', letterSpacing: 1, marginBottom: 6 },
  lien: { fontSize: 13, color: '#1A1A1A', lineHeight: 19 },
  bouton: { backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  avertissement: { backgroundColor: '#F5E9E7', borderRadius: 12, padding: 16, marginTop: 24 },
  avertissementTitre: { fontSize: 15, fontWeight: '700', color: '#8C1D18', marginBottom: 8 },
  avertissementTexte: { fontSize: 14, color: '#5A2A26', lineHeight: 21 },
  continuer: { alignItems: 'center', paddingVertical: 18 },
  continuerTexte: { color: '#1A1A1A', fontSize: 15, fontWeight: '600' },
});
