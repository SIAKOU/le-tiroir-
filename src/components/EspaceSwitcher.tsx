/**
 * Sélecteur d'espace : « Personnel », le nom de l'entreprise s'il existe, et
 * « Tout voir ». La valeur `null` signifie « tous les espaces ».
 */
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import type { Espace } from '../db/espaceRepo';

export interface EspaceSwitcherProps {
  espaces: Espace[];
  value: string | null;
  onChange: (espaceId: string | null) => void;
}

export function EspaceSwitcher({ espaces, value, onChange }: EspaceSwitcherProps) {
  const segments: { id: string | null; label: string }[] = [
    ...espaces.map(e => ({ id: e.id as string | null, label: e.nom })),
    { id: null, label: 'Tout voir' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
      {segments.map(segment => {
        const actif = segment.id === value;
        return (
          <Pressable
            key={segment.id ?? 'tout'}
            onPress={() => onChange(segment.id)}
            style={[styles.segment, actif && styles.segmentActif]}
            accessibilityRole="button"
            accessibilityState={{ selected: actif }}
          >
            <Text style={[styles.label, actif && styles.labelActif]}>{segment.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  segment: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: '#EDEDED' },
  segmentActif: { backgroundColor: '#1A1A1A' },
  label: { fontSize: 14, color: '#3A3A3A', fontWeight: '500' },
  labelActif: { color: '#FFFFFF' },
});
