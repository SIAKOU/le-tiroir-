/**
 * Recherche : une barre, des résultats, et l'extrait qui montre pourquoi le
 * document remonte. C'est ce qui remplace l'arborescence de dossiers.
 */
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { searchElements, type SearchHit } from '../db/searchRepo';

export interface SearchScreenProps {
  espaceId: string | null;
  onOuvrir?: (elementId: string) => void;
}

export function SearchScreen({ espaceId, onOuvrir }: SearchScreenProps) {
  const [requete, setRequete] = useState('');
  const [resultats, setResultats] = useState<SearchHit[]>([]);
  const [cherche, setCherche] = useState(false);
  const numero = useRef(0);

  useEffect(() => {
    const courant = ++numero.current;
    if (requete.trim().length === 0) {
      setResultats([]);
      setCherche(false);
      return;
    }
    setCherche(true);
    searchElements(requete, espaceId).then(hits => {
      if (courant === numero.current) {
        setResultats(hits);
        setCherche(false);
      }
    });
  }, [requete, espaceId]);

  return (
    <View style={styles.ecran}>
      <TextInput
        style={styles.barre}
        value={requete}
        onChangeText={setRequete}
        placeholder="Passeport, facture, assurance…"
        accessibilityLabel="Rechercher"
        autoCorrect={false}
        returnKeyType="search"
      />

      {requete.trim().length === 0 ? (
        <Text style={styles.aide}>Cherche un papier par son nom, son contenu ou son émetteur.</Text>
      ) : cherche ? (
        <Text style={styles.aide}>Recherche…</Text>
      ) : resultats.length === 0 ? (
        <Text style={styles.aide}>Aucun document ne correspond.</Text>
      ) : (
        <FlatList
          data={resultats}
          keyExtractor={hit => hit.elementId}
          contentContainerStyle={styles.liste}
          renderItem={({ item }) => (
            <Pressable
              style={styles.resultat}
              onPress={() => onOuvrir?.(item.elementId)}
              accessibilityRole="button"
            >
              <Text style={styles.titre}>{item.titre}</Text>
              {item.extrait ? (
                <Text style={styles.extrait} numberOfLines={2}>
                  {item.extrait}
                </Text>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: '#F6F5F2', padding: 16 },
  barre: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
  },
  aide: { marginTop: 20, fontSize: 14, color: '#9B9B9B' },
  liste: { paddingTop: 16 },
  resultat: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 8 },
  titre: { fontSize: 16, fontWeight: '600', color: '#1A1A1A' },
  extrait: { fontSize: 13, color: '#6B6B6B', marginTop: 4 },
});
