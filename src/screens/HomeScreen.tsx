/**
 * Accueil : ce qui est en retard, cette semaine, ce mois-ci, et le reste.
 *
 * L'écran ne décide de rien : il lit les repositories et affiche. Le tri et les
 * bandes d'urgence viennent de `elementRepo`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EcheanceCard } from '../components/EcheanceCard';
import { EspaceSwitcher } from '../components/EspaceSwitcher';
import { listDashboard, type Dashboard } from '../db/elementRepo';
import { ensurePersonalEspace, listEspaces, type Espace } from '../db/espaceRepo';

const VIDE: Dashboard = { retard: [], semaine: [], mois: [], aJour: 0 };

export interface HomeScreenProps {
  now?: Date;
  onScanner?: (espaceId: string | null) => void;
  onReglages?: () => void;
  onRecherche?: () => void;
  onOuvrir?: (elementId: string) => void;
}

export function HomeScreen({
  now,
  onScanner,
  onReglages,
  onRecherche,
  onOuvrir,
}: HomeScreenProps) {
  // La date de référence est figée au montage : sans cela, `new Date()` crée un
  // objet neuf à chaque rendu et relance l'effet de chargement en boucle.
  const reference = useRef(now ?? new Date()).current;
  const [espaces, setEspaces] = useState<Espace[]>([]);
  const [espaceId, setEspaceId] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard>(VIDE);
  const [chargement, setChargement] = useState(true);

  const charger = useCallback(
    async (selection: string | null) => {
      setDashboard(await listDashboard(selection, reference));
    },
    [reference]
  );

  useEffect(() => {
    let annule = false;
    (async () => {
      const personnel = await ensurePersonalEspace();
      const tous = await listEspaces();
      if (annule) return;
      setEspaces(tous);
      const initial = tous.some(e => e.id === personnel.id) ? personnel.id : (tous[0]?.id ?? null);
      setEspaceId(initial);
      setDashboard(await listDashboard(initial, reference));
      if (!annule) setChargement(false);
    })();
    return () => {
      annule = true;
    };
  }, [reference]);

  const onChange = useCallback(
    (selection: string | null) => {
      setEspaceId(selection);
      void charger(selection);
    },
    [charger]
  );

  if (chargement) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.ecran}>
      <View style={styles.entete}>
        <Text style={styles.marque}>Le Tiroir</Text>
        <View style={styles.liens}>
          <Pressable onPress={onRecherche} accessibilityRole="button" accessibilityLabel="Rechercher">
            <Text style={styles.reglages}>Rechercher</Text>
          </Pressable>
          <Pressable onPress={onReglages} accessibilityRole="button" accessibilityLabel="Réglages">
            <Text style={styles.reglages}>Réglages</Text>
          </Pressable>
        </View>
      </View>
      <EspaceSwitcher espaces={espaces} value={espaceId} onChange={onChange} />

      <ScrollView contentContainerStyle={styles.contenu}>
        <Section
          titre="En retard"
          elements={dashboard.retard}
          now={reference}
          onOuvrir={onOuvrir}
          accent
        />
        <Section
          titre="Cette semaine"
          elements={dashboard.semaine}
          now={reference}
          onOuvrir={onOuvrir}
        />
        <Section titre="Ce mois-ci" elements={dashboard.mois} now={reference} onOuvrir={onOuvrir} />
        <Text style={styles.aJour}>{dashboard.aJour} à jour</Text>
      </ScrollView>

      <Pressable
        style={styles.scanner}
        onPress={() => onScanner?.(espaceId)}
        accessibilityRole="button"
      >
        <Text style={styles.scannerTexte}>Scanner</Text>
      </Pressable>
    </View>
  );
}

function Section({
  titre,
  elements,
  now,
  onOuvrir,
  accent = false,
}: {
  titre: string;
  elements: Dashboard['retard'];
  now: Date;
  onOuvrir?: (elementId: string) => void;
  accent?: boolean;
}) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitre, accent && styles.sectionTitreAccent]}>{titre}</Text>
      {elements.length === 0 ? (
        <Text style={styles.vide}>Rien pour l’instant</Text>
      ) : (
        elements.map(element => (
          <EcheanceCard key={element.id} element={element} now={now} onOuvrir={onOuvrir} />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: '#F6F5F2' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  marque: { fontSize: 28, fontWeight: '700', color: '#1A1A1A' },
  liens: { flexDirection: 'row', gap: 16 },
  reglages: { fontSize: 15, color: '#6B6B6B' },
  contenu: { padding: 16, paddingBottom: 120 },
  section: { marginBottom: 20 },
  sectionTitre: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: '#6B6B6B', marginBottom: 8 },
  sectionTitreAccent: { color: '#B3261E' },
  vide: { fontSize: 14, color: '#9B9B9B' },
  aJour: { fontSize: 14, color: '#3A3A3A', marginTop: 8 },
  scanner: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 28,
    backgroundColor: '#1A1A1A',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  scannerTexte: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
