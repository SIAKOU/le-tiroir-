/**
 * Capture et lecture native d'un document.
 *
 * Enveloppe mince : le scanner du système (VisionKit sur iOS, ML Kit sur
 * Android) puis la reconnaissance de texte ML Kit. Rien d'intelligent ici, tout
 * est dans `parse.ts`, qui est testable.
 */
import { CameraView } from 'expo-camera';
import { Directory, File, Paths } from 'expo-file-system';
import TextRecognition from '@react-native-ml-kit/text-recognition';

export interface ScanResult {
  pages: string[];
  pdfUri: string | null;
}

/**
 * Ouvre le scanner de documents du système et retourne les pages capturées.
 * Les fichiers sont écrits dans le cache : à l'appelant de les déplacer.
 */
export async function scanDocument(): Promise<ScanResult | null> {
  const result = await CameraView.scanDocumentAsync({ requestPdf: true });
  if (!result) return null;
  return { pages: result.pages, pdfUri: result.pdfUri ?? null };
}

/** Reconnaît le texte d'une image sur l'appareil. Ne lève pas : renvoie ''. */
export async function reconnaitreTexte(uri: string): Promise<string> {
  try {
    const result = await TextRecognition.recognize(uri);
    return result?.text ?? '';
  } catch {
    return '';
  }
}

/** Copie une page scannée du cache vers le stockage permanent de l'application. */
export async function conserverPage(
  uri: string,
  elementId: string,
  index: number
): Promise<string> {
  const directory = new Directory(Paths.document, 'elements', elementId);
  directory.create({ intermediates: true, idempotent: true });

  const extension = uri.split('.').pop() ?? 'jpg';
  const destination = new File(directory, `page-${index + 1}.${extension}`);
  await new File(uri).copy(destination, { overwrite: true });
  return destination.uri;
}
