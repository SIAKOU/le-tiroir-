/** Carte d'une échéance dans le tableau de bord. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { joursRestants, urgence } from '../domain/echeance';
import type { Element } from '../db/elementRepo';
import { formatEcheance } from '../lib/date';

const COULEURS = {
  retard: '#B3261E',
  semaine: '#B26A00',
  mois: '#1B5E20',
  ok: '#3A3A3A',
} as const;

export interface EcheanceCardProps {
  element: Pick<Element, 'id' | 'titre' | 'type' | 'dateEcheance'>;
  now: Date;
  onOuvrir?: (elementId: string) => void;
}

export function EcheanceCard({ element, now, onOuvrir }: EcheanceCardProps) {
  const jours = element.dateEcheance ? joursRestants(element.dateEcheance, now) : null;
  const bande = jours === null ? 'ok' : urgence(jours);

  return (
    <Pressable
      style={styles.card}
      onPress={() => onOuvrir?.(element.id)}
      accessibilityRole="button"
      accessibilityLabel={element.titre}
    >
      <View style={[styles.pastille, { backgroundColor: COULEURS[bande] }]} />
      <View style={styles.texte}>
        <Text style={styles.titre} numberOfLines={2}>
          {element.titre}
        </Text>
        <Text style={[styles.detail, { color: COULEURS[bande] }]}>
          {element.dateEcheance ? formatEcheance(new Date(element.dateEcheance)) : 'Sans date'}
          {jours === null
            ? ''
            : jours < 0
              ? ` · expiré depuis ${Math.abs(jours)} j`
              : jours === 0
                ? " · aujourd'hui"
                : ` · dans ${jours} j`}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  pastille: { width: 6, height: 36, borderRadius: 3, marginRight: 12 },
  texte: { flex: 1 },
  titre: { fontSize: 16, fontWeight: '600', color: '#1A1A1A' },
  detail: { fontSize: 13, marginTop: 2 },
});
