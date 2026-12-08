/**
 * Confirmation d'un scan : le formulaire arrive pré-rempli par l'OCR, et
 * l'utilisateur corrige au lieu de saisir.
 *
 * Un document sans date lisible s'enregistre quand même, puis l'écran demande
 * la date. Refuser l'enregistrement ferait perdre le scan.
 */
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { addDocument, setOcrText } from '../db/documentRepo';
import { createElement } from '../db/elementRepo';
import type { TypeElement } from '../domain/echeance';
import { formatEcheance, parseFrDate } from '../lib/date';
import { guessType, parseDocument, type ParsedDocument } from '../ocr/parse';
import { conserverPage, reconnaitreTexte } from '../ocr/scan';

export interface ConfirmScreenProps {
  pages: string[];
  espaceId: string;
  typeEspace?: 'personnel' | 'entreprise';
  onEnregistre?: () => void;
  onAnnuler?: () => void;
  now?: Date;
}

const TYPES_PERSONNEL: { value: TypeElement; label: string }[] = [
  { value: 'identite', label: 'Identité' },
  { value: 'logement', label: 'Logement' },
  { value: 'vehicule', label: 'Véhicule' },
  { value: 'sante', label: 'Santé' },
  { value: 'famille', label: 'Famille' },
  { value: 'garantie', label: 'Garantie' },
  { value: 'abonnement', label: 'Abonnement' },
  { value: 'impots', label: 'Impôts' },
  { value: 'travail', label: 'Travail' },
];

const TYPES_ENTREPRISE: { value: TypeElement; label: string }[] = [
  { value: 'contrat', label: 'Contrat' },
  { value: 'attestation', label: 'Attestation' },
  { value: 'habilitation', label: 'Habilitation' },
  { value: 'controle', label: 'Contrôle' },
  { value: 'assurance', label: 'Assurance' },
  { value: 'autre', label: 'Autre' },
];

export function ConfirmScreen({
  pages,
  espaceId,
  typeEspace = 'personnel',
  onEnregistre,
  onAnnuler,
  now,
}: ConfirmScreenProps) {
  // Référence de date figée : recréée à chaque rendu, elle relancerait l'OCR
  // et écraserait la saisie de l'utilisateur à chaque frappe.
  const reference = useRef(now ?? new Date()).current;
  const [lecture, setLecture] = useState(true);
  const [titre, setTitre] = useState('');
  const [emetteur, setEmetteur] = useState('');
  const [dateSaisie, setDateSaisie] = useState('');
  const [montant, setMontant] = useState('');
  const [type, setType] = useState<TypeElement>('autre');
  const types = typeEspace === 'entreprise' ? TYPES_ENTREPRISE : TYPES_PERSONNEL;
  const [textes, setTextes] = useState<string[]>([]);
  const [demandeDate, setDemandeDate] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    let annule = false;
    (async () => {
      const textes = await Promise.all(pages.map(reconnaitreTexte));
      const brut = textes.join('\n');
      const parsed: ParsedDocument = parseDocument(brut, { today: reference });
      if (annule) return;

      setTitre(parsed.titre ?? '');
      setEmetteur(parsed.emetteur ?? '');
      setDateSaisie(parsed.dateEcheance ? formatEcheance(new Date(parsed.dateEcheance)) : '');
      setMontant(parsed.montant !== null ? String(parsed.montant) : '');
      setType(guessType(brut) ?? 'autre');
      setTextes(textes);
      setLecture(false);
    })();
    return () => {
      annule = true;
    };
  }, [pages, reference]);

  const onEnregistrer = async () => {
    setEnregistrement(true);
    const dateEcheance = dateSaisie.trim() ? parseFrDate(dateSaisie) : null;
    const montantNombre = montant.trim() ? Number(montant.replace(',', '.')) : null;

    const cree = await createElement({
      espaceId,
      titre: titre.trim() || 'Document sans titre',
      type,
      dateEcheance,
      emetteur: emetteur.trim() || null,
      montant: Number.isFinite(montantNombre) ? montantNombre : null,
      note: null,
    });

    // Chaque page est conservée hors du cache et son texte versé dans l'index :
    // sans cela, la fiche serait vide et la recherche ne trouverait rien.
    for (let index = 0; index < pages.length; index += 1) {
      const chemin = await conserverPage(pages[index], cree.id, index);
      const document = await addDocument({ elementId: cree.id, type: 'photo', chemin });
      await setOcrText(document.id, textes[index] ?? '');
    }

    setEnregistrement(false);
    setDemandeDate(dateEcheance === null);
    if (dateEcheance !== null) onEnregistre?.();
  };

  if (lecture) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator />
        <Text style={styles.lectureTexte}>Lecture du document…</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenu}>
      <Text style={styles.titreEcran}>Vérifie et corrige</Text>
      <Text style={styles.sousTitre}>Ce qui a été lu sur le papier.</Text>

      <Champ label="Titre">
        <TextInput
          style={styles.input}
          value={titre}
          onChangeText={setTitre}
          accessibilityLabel="Titre"
          placeholder="Attestation d’assurance"
        />
      </Champ>

      <Champ label="Émetteur">
        <TextInput
          style={styles.input}
          value={emetteur}
          onChangeText={setEmetteur}
          accessibilityLabel="Émetteur"
          placeholder="MAIF"
        />
      </Champ>

      <Champ label="Date d’échéance">
        <TextInput
          style={styles.input}
          value={dateSaisie}
          onChangeText={setDateSaisie}
          accessibilityLabel="Date d’échéance"
          placeholder="JJ/MM/AAAA"
          keyboardType="numbers-and-punctuation"
        />
      </Champ>

      <Champ label="Montant">
        <TextInput
          style={styles.input}
          value={montant}
          onChangeText={setMontant}
          accessibilityLabel="Montant"
          placeholder="0,00"
          keyboardType="decimal-pad"
        />
      </Champ>

      <Text style={styles.label}>Type</Text>
      <View style={styles.types}>
        {types.map(option => {
          const actif = option.value === type;
          return (
            <Pressable
              key={option.value}
              onPress={() => setType(option.value)}
              style={[styles.type, actif && styles.typeActif]}
              accessibilityRole="button"
              accessibilityState={{ selected: actif }}
            >
              <Text style={[styles.typeTexte, actif && styles.typeTexteActif]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {demandeDate ? (
        <Text style={styles.aide}>
          Quand faut-il te prévenir ? Le document est enregistré sans date : ajoute-la pour
          recevoir un rappel.
        </Text>
      ) : null}

      <Pressable
        style={[styles.bouton, enregistrement && styles.boutonInactif]}
        onPress={onEnregistrer}
        disabled={enregistrement}
        accessibilityRole="button"
      >
        <Text style={styles.boutonTexte}>Enregistrer</Text>
      </Pressable>

      {onAnnuler ? (
        <Pressable style={styles.annuler} onPress={onAnnuler} accessibilityRole="button">
          <Text style={styles.annulerTexte}>Annuler</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.champ}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6F5F2' },
  lectureTexte: { marginTop: 12, color: '#6B6B6B' },
  contenu: { padding: 16, paddingBottom: 48, backgroundColor: '#F6F5F2' },
  titreEcran: { fontSize: 24, fontWeight: '700', color: '#1A1A1A' },
  sousTitre: { fontSize: 14, color: '#6B6B6B', marginTop: 4, marginBottom: 20 },
  champ: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: '#6B6B6B', marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1A1A1A',
  },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  type: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#EDEDED' },
  typeActif: { backgroundColor: '#1A1A1A' },
  typeTexte: { fontSize: 13, color: '#3A3A3A' },
  typeTexteActif: { color: '#FFFFFF' },
  aide: { fontSize: 14, color: '#B26A00', marginBottom: 16 },
  bouton: {
    backgroundColor: '#1A1A1A',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  boutonInactif: { opacity: 0.5 },
  boutonTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  annuler: { alignItems: 'center', paddingVertical: 14 },
  annulerTexte: { color: '#6B6B6B', fontSize: 15 },
});
