/**
 * Fiche d'un élément : l'échéance en grand, où est l'original, les pages, et
 * ce qui s'est passé avant.
 */
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { listDocuments, type Document } from '../db/documentRepo';
import type { Element } from '../db/elementRepo';
import { joursRestants, parseIsoDate, urgence } from '../domain/echeance';
import { formatEcheance, parseFrDate } from '../lib/date';

export interface ElementScreenProps {
  element: Element;
  now?: Date;
  onRetour?: () => void;
  onModifier?: () => void;
  onAjouterPage?: () => void;
  onModifierDate?: (iso: string | null) => void;
}

const COULEURS = {
  retard: '#B3261E',
  semaine: '#B26A00',
  mois: '#1B5E20',
  ok: '#3A3A3A',
} as const;

function jourLisible(jours: number): string {
  if (jours < 0) return `expiré depuis ${Math.abs(jours)} jours`;
  if (jours === 0) return "expire aujourd'hui";
  if (jours === 1) return 'expire demain';
  return `dans ${jours} jours`;
}

export function ElementScreen({
  element,
  now,
  onRetour,
  onModifier,
  onAjouterPage,
  onModifierDate,
}: ElementScreenProps) {
  const reference = now ?? new Date();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [edition, setEdition] = useState(false);
  const [dateEditee, setDateEditee] = useState(
    element.dateEcheance ? formatEcheance(new Date(element.dateEcheance)) : ''
  );

  useEffect(() => {
    let annule = false;
    listDocuments(element.id).then(resultat => {
      if (!annule) setDocuments(resultat);
    });
    return () => {
      annule = true;
    };
  }, [element.id]);

  const iso = element.dateEcheance ? parseIsoDate(element.dateEcheance) : null;
  const jours = element.dateEcheance ? joursRestants(element.dateEcheance, reference) : null;
  const bande = jours === null ? 'ok' : urgence(jours);

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      {onRetour ? (
        <Pressable onPress={onRetour} accessibilityRole="button" style={styles.retour}>
          <Text style={styles.retourTexte}>Retour</Text>
        </Pressable>
      ) : null}

      <Text style={styles.titre}>{element.titre}</Text>
      {element.emetteur ? <Text style={styles.emetteur}>{element.emetteur}</Text> : null}

      <View style={[styles.bandeau, { borderLeftColor: COULEURS[bande] }]}>
        <Text style={styles.date}>
          {iso ? formatEcheance(new Date(iso.year, iso.month - 1, iso.day)) : 'Sans date'}
        </Text>
        <Text style={[styles.jours, { color: COULEURS[bande] }]}>
          {jours === null ? 'Aucun rappel programmé' : jourLisible(jours)}
        </Text>
      </View>

      {edition ? (
        <View style={styles.bloc}>
          <Text style={styles.blocTitre}>Nouvelle échéance</Text>
          <TextInput
            style={styles.input}
            value={dateEditee}
            onChangeText={setDateEditee}
            accessibilityLabel="Nouvelle échéance"
            placeholder="JJ/MM/AAAA"
            keyboardType="numbers-and-punctuation"
          />
          <Pressable
            style={styles.bouton}
            accessibilityRole="button"
            onPress={() => {
              onModifierDate?.(dateEditee.trim() ? parseFrDate(dateEditee) : null);
              setEdition(false);
            }}
          >
            <Text style={styles.boutonTexte}>Valider</Text>
          </Pressable>
        </View>
      ) : onModifierDate ? (
        <Pressable
          style={styles.corriger}
          accessibilityRole="button"
          onPress={() => setEdition(true)}
        >
          <Text style={styles.corrigerTexte}>Corriger la date</Text>
        </Pressable>
      ) : null}

      {element.emplacementOriginal ? (
        <View style={styles.bloc}>
          <Text style={styles.blocTitre}>Où est l’original</Text>
          <Text style={styles.blocTexte}>{element.emplacementOriginal}</Text>
        </View>
      ) : null}

      {documents.length > 0 ? (
        <View style={styles.bloc}>
          <Text style={styles.blocTitre}>Pages</Text>
          {documents.map(document =>
            document.type === 'photo' ? (
              <Image
                key={document.id}
                source={{ uri: document.chemin }}
                style={styles.page}
                resizeMode="contain"
              />
            ) : (
              <Text key={document.id} style={styles.blocTexte}>
                PDF · {document.chemin.split('/').pop()}
              </Text>
            )
          )}
        </View>
      ) : null}

      <View style={styles.actions}>
        {onModifier ? (
          <Pressable style={styles.bouton} onPress={onModifier} accessibilityRole="button">
            <Text style={styles.boutonTexte}>Modifier</Text>
          </Pressable>
        ) : null}
        {onAjouterPage ? (
          <Pressable style={styles.boutonSecondaire} onPress={onAjouterPage} accessibilityRole="button">
            <Text style={styles.boutonSecondaireTexte}>Ajouter une page</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  retour: { paddingVertical: 8 },
  retourTexte: { color: '#6B6B6B', fontSize: 15 },
  titre: { fontSize: 26, fontWeight: '700', color: '#1A1A1A', marginTop: 8 },
  emetteur: { fontSize: 15, color: '#6B6B6B', marginTop: 4 },
  bandeau: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderLeftWidth: 6,
    padding: 16,
    marginTop: 20,
    marginBottom: 20,
  },
  date: { fontSize: 20, fontWeight: '600', color: '#1A1A1A' },
  jours: { fontSize: 14, marginTop: 4 },
  bloc: { marginBottom: 20 },
  blocTitre: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#6B6B6B', marginBottom: 6 },
  blocTexte: { fontSize: 15, color: '#1A1A1A' },
  page: { width: '100%', height: 220, backgroundColor: '#FFFFFF', borderRadius: 12, marginBottom: 8 },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
    marginBottom: 10,
  },
  corriger: { paddingVertical: 10, marginBottom: 10 },
  corrigerTexte: { color: '#6B6B6B', fontSize: 15, textDecorationLine: 'underline' },
  actions: { gap: 10 },
  bouton: { backgroundColor: '#1A1A1A', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  boutonSecondaire: {
    backgroundColor: '#EDEDED',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  boutonSecondaireTexte: { color: '#1A1A1A', fontSize: 16, fontWeight: '600' },
});
