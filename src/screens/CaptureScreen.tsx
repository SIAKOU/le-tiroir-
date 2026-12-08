/**
 * Capture : ouvre le scanner du système, puis laisse la main à l'écran de
 * confirmation. Aucune logique ici — le scanner est natif et non testable.
 */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { scanDocument } from '../ocr/scan';
import { ConfirmScreen } from './ConfirmScreen';

export interface CaptureScreenProps {
  espaceId: string;
  typeEspace?: 'personnel' | 'entreprise';
  onTermine: () => void;
  onAnnuler: () => void;
}

export function CaptureScreen({
  espaceId,
  typeEspace,
  onTermine,
  onAnnuler,
}: CaptureScreenProps) {
  const [pages, setPages] = useState<string[] | null>(null);

  const scanner = useCallback(async () => {
    setPages(null);
    const resultat = await scanDocument();
    setPages(resultat?.pages ?? []);
  }, []);

  useEffect(() => {
    void scanner();
  }, [scanner]);

  if (pages === null) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator />
        <Text style={styles.texte}>Ouverture du scanner…</Text>
      </View>
    );
  }

  if (pages.length === 0) {
    return (
      <View style={styles.centre}>
        <Text style={styles.texte}>Aucune page capturée.</Text>
        <Pressable style={styles.bouton} onPress={scanner} accessibilityRole="button">
          <Text style={styles.boutonTexte}>Réessayer</Text>
        </Pressable>
        <Pressable onPress={onAnnuler} accessibilityRole="button" style={styles.annuler}>
          <Text style={styles.annulerTexte}>Retour</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ConfirmScreen
      pages={pages}
      espaceId={espaceId}
      typeEspace={typeEspace}
      onEnregistre={onTermine}
      onAnnuler={onAnnuler}
    />
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F5F2', padding: 24 },
  texte: { marginTop: 12, fontSize: 15, color: '#6B6B6B' },
  bouton: { marginTop: 20, backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28 },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  annuler: { marginTop: 12, padding: 10 },
  annulerTexte: { color: '#6B6B6B' },
});
