/**
 * Lecture du texte OCR d'un document : dates, montant, émetteur, titre.
 *
 * Aucune de ces fonctions ne lève d'exception sur un texte illisible : elles
 * renvoient des champs nuls. Un document sans date lisible doit pouvoir être
 * enregistré, et une date inventée est pire qu'une date manquante.
 */
import type { TypeElement } from '../domain/echeance';

export interface ParsedDocument {
  titre: string | null;
  emetteur: string | null;
  dateEmission: string | null;
  dateEcheance: string | null;
  montant: number | null;
}

const MOIS: Record<string, number> = {
  janvier: 1,
  fevrier: 2,
  février: 2,
  mars: 3,
  avril: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  aout: 8,
  août: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  decembre: 12,
  décembre: 12,
};

const MOIS_ALT = Object.keys(MOIS).join('|');

const pad = (n: number, size = 2): string => String(n).padStart(size, '0');

const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

const isRealDate = (year: number, month: number, day: number): boolean =>
  month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);

const isoOf = (year: number, month: number, day: number): string =>
  `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

const DATE_PATTERN = new RegExp(
  [
    // 1-3 : 14/03/2027, 14-03-2027, 12.03.27
    '(\\d{1,2})[\\/.\\-](\\d{1,2})[\\/.\\-](\\d{4}|\\d{2})',
    // 4-6 : 1er mars 2027
    `(\\d{1,2})(?:er)?\\s+(${MOIS_ALT})\\s+(\\d{4})`,
    // 7-8 : 03/2027 (mois / année, pas de jour)
    '(?<![\\d/.-])(\\d{1,2})[\\/.\\-](\\d{4})(?![\\d/.-])',
  ].join('|'),
  'gi'
);

/** Toutes les dates reconnues, dans l'ordre d'apparition, au format ISO. */
export function extractDates(raw: string): string[] {
  const found: string[] = [];
  if (!raw) return found;

  for (const match of raw.matchAll(DATE_PATTERN)) {
    const [, d1, m1, y1, d2, monthName, y2, m3, y3] = match;

    if (d1 !== undefined && m1 !== undefined && y1 !== undefined) {
      const year = y1.length === 2 ? 2000 + Number(y1) : Number(y1);
      const month = Number(m1);
      const day = Number(d1);
      if (isRealDate(year, month, day)) found.push(isoOf(year, month, day));
      continue;
    }

    if (d2 !== undefined && monthName !== undefined && y2 !== undefined) {
      const year = Number(y2);
      const month = MOIS[monthName.toLowerCase()];
      const day = Number(d2);
      if (month && isRealDate(year, month, day)) found.push(isoOf(year, month, day));
      continue;
    }

    if (m3 !== undefined && y3 !== undefined) {
      const year = Number(y3);
      const month = Number(m3);
      if (isRealDate(year, month, 1)) found.push(isoOf(year, month, 1));
    }
  }

  return Array.from(new Set(found));
}

/** Convertit un nombre écrit à la française, à l'anglaise ou mixte. */
function parseAmountString(raw: string): number | null {
  const compact = raw.replace(/\s|\u00a0/g, '');
  if (!/\d/.test(compact)) return null;

  const lastComma = compact.lastIndexOf(',');
  const lastDot = compact.lastIndexOf('.');
  const lastSeparator = Math.max(lastComma, lastDot);

  if (lastSeparator === -1) return Number(compact);

  const integral = compact.slice(0, lastSeparator).replace(/[.,]/g, '');
  const decimals = compact.slice(lastSeparator + 1);

  // Un séparateur suivi de trois chiffres est un séparateur de milliers.
  if (decimals.length !== 2) {
    return Number(compact.replace(/[.,]/g, ''));
  }
  return Number(`${integral}.${decimals}`);
}

const MONEY_PATTERN = /(?:€\s*([\d.,\s\u00a0]+)|([\d.,\s\u00a0]+?)\s*€)/g;

/** Premier montant en euros trouvé dans le texte. */
export function extractMontant(raw: string): number | null {
  if (!raw) return null;
  for (const match of raw.matchAll(MONEY_PATTERN)) {
    const value = parseAmountString(match[1] ?? match[2] ?? '');
    if (value !== null && Number.isFinite(value)) return value;
  }
  return null;
}

const SEPARATEURS = /\s+[—–|]\s+|:\s+/;

const cleanSegment = (segment: string): string =>
  segment
    .replace(/[#*_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Déduit le type de document à partir de mots-clés. */
export function guessType(raw: string): TypeElement | null {
  const text = raw.toLowerCase();
  if (/passeport|carte d'identité|titre de séjour|carte nationale/.test(text)) return 'identite';
  if (/contrôle technique/.test(text)) return 'controle';
  if (/habilitation|caces|habilitation électrique/.test(text)) return 'habilitation';
  if (/attestation|kbis|urssaf/.test(text)) return 'attestation';
  if (/assurance|police d'assurance/.test(text)) return 'assurance';
  if (/contrat/.test(text)) return 'contrat';
  if (/carte grise|certificat d'immatriculation/.test(text)) return 'vehicule';
  if (/bail|logement|quittance/.test(text)) return 'logement';
  if (/ordonnance|mutuelle|sécurité sociale/.test(text)) return 'sante';
  if (/abonnement/.test(text)) return 'abonnement';
  if (/garantie|facture/.test(text)) return 'garantie';
  return null;
}

/** Analyse un texte OCR et propose les champs du formulaire de confirmation. */
export function parseDocument(raw: string, _opts: { today: Date }): ParsedDocument {
  const texte = (raw ?? '').trim();
  if (!texte) {
    return { titre: null, emetteur: null, dateEmission: null, dateEcheance: null, montant: null };
  }

  const dates = extractDates(texte).sort();
  const dateEmission = dates.length > 0 ? dates[0] : null;
  const dateEcheance = dates.length > 1 ? dates[dates.length - 1] : dateEmission;

  const lignes = texte
    .split(/\r?\n/)
    .map(cleanSegment)
    .filter(l => l.length > 0);

  let emetteur: string | null = null;
  let titre: string | null = null;

  for (const ligne of lignes) {
    const segments = ligne.split(SEPARATEURS).map(cleanSegment).filter(s => s.length > 0);
    for (const segment of segments) {
      const lettres = segment.replace(/[^A-Za-zÀ-ÿ]/g, '');
      if (lettres.length < 2) continue;
      if (!emetteur) {
        emetteur = segment;
      } else if (!titre && segment !== emetteur) {
        titre = segment;
        break;
      }
    }
    if (titre) break;
  }

  return {
    titre,
    emetteur,
    dateEmission,
    dateEcheance,
    montant: extractMontant(texte),
  };
}
