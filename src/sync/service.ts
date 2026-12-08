/**
 * Point d'entrée du partage : ce que l'interface appelle.
 *
 * Toute la mécanique (session, foyer distant, clé, transport) est assemblée ici,
 * et nulle part ailleurs. Les écrans ne connaissent que `partagerMesPapiers`,
 * `rejoindreAvecCode` et `synchroniserMaintenant`.
 */
import { listElements, upsertElement, type Element } from '../db/elementRepo';
import { getSupabaseConfig } from './config';
import { signInAnonyme, type Session } from './auth';
import { bytesToBase64 } from './base64';
import { syncNotifications } from '../notify/schedule';
import { toPlanInputs } from '../notify/schedule';
import { defaultDelais } from '../domain/echeance';
import { creerFoyerDistant, lireSelFoyer, rejoindreFoyerDistant, selDepuisBase64 } from './foyers';
import { decoderLienFoyer, encoderLienFoyer, normaliserCode } from './foyer';
import { createSupabaseTransport, type SupabaseConfig } from './supabase';
import { cleFoyer, creerFoyerLocal, synchroniserFoyer, type FoyerLocal } from './partage';
import { lireCurseur, lireFoyer, sauverCurseur, sauverFoyer } from './store';
import type { SyncResultat } from './engine';

type Environnement = Record<string, string | undefined>;

interface Contexte {
  config: SupabaseConfig;
  session: Session;
}

const MESSAGE_SANS_CONFIG =
  "Le partage n'est pas configuré sur cette installation : renseigne EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_ANON_KEY.";

function configOuErreur(env: Environnement): SupabaseConfig {
  const config = getSupabaseConfig(env);
  if (!config) throw new Error(MESSAGE_SANS_CONFIG);
  return config;
}

/**
 * Ouvre une session et renvoie un transport qui l'utilise. Le jeton est
 * mémorisé pour la durée de l'opération : les politiques RLS en dépendent.
 */
async function ouvrirContexte(env: Environnement): Promise<Contexte & { transport: ReturnType<typeof createSupabaseTransport> }> {
  const config = configOuErreur(env);
  const session = await signInAnonyme(config);
  const transport = createSupabaseTransport({
    ...config,
    getAccessToken: async () => session.accessToken,
  });
  return { config, session, transport };
}

/** Crée un foyer partagé et le conserve sur l'appareil. */
export async function partagerMesPapiers(env: Environnement = process.env): Promise<FoyerLocal> {
  const { config, session } = await ouvrirContexte(env);

  const code = creerFoyerLocal('', undefined).code;
  const sel = creerFoyerLocal('', code).sel;

  const foyerId = await creerFoyerDistant({
    config,
    session,
    sel: bytesToBase64(sel),
  });

  const foyer: FoyerLocal = { espaceId: foyerId, code, sel };
  await sauverFoyer(foyer);
  return foyer;
}

/**
 * Rejoint un foyer à partir de son lien de partage.
 *
 * Le lien porte deux choses : l'identifiant du foyer et le code. Le code seul ne
 * peut pas suffire — avec RLS actif, un appareil ne peut pas lister les foyers
 * dont il n'est pas encore membre.
 */
export async function rejoindreAvecLien(
  lien: string,
  env: Environnement = process.env
): Promise<FoyerLocal> {
  const decode = decoderLienFoyer(lien);
  if (!decode) {
    throw new Error("Ce lien de partage n'est pas valide.");
  }

  const { config, session } = await ouvrirContexte(env);
  await rejoindreFoyerDistant({ config, session, foyerId: decode.foyerId });

  const selBase64 = await lireSelFoyer({ config, session, foyerId: decode.foyerId });
  if (!selBase64) {
    throw new Error('Le sel du foyer est introuvable.');
  }

  const foyer: FoyerLocal = {
    espaceId: decode.foyerId,
    code: decode.code,
    sel: selDepuisBase64(selBase64),
  };
  await sauverFoyer(foyer);
  return foyer;
}

/** Lien à transmettre à l'autre appareil, construit depuis le foyer local. */
export function lienDePartage(foyer: FoyerLocal): string {
  return encoderLienFoyer(foyer.espaceId, foyer.code);
}

/**
 * Synchronise le foyer conservé sur l'appareil. Renvoie `null` quand aucun
 * partage n'est actif : ce n'est pas une erreur, c'est le cas normal.
 */
export async function synchroniserMaintenant(
  env: Environnement = process.env
): Promise<SyncResultat | null> {
  const foyer = await lireFoyer();
  if (!foyer) return null;

  const { transport } = await ouvrirContexte(env);
  const elements = await listElements(foyer.espaceId);
  const depuis = await lireCurseur(foyer.espaceId);

  const resultat = await synchroniserFoyer({
    foyer,
    transport,
    elementsLocaux: elements,
    depuis,
    appliquer: async (element: Element) => {
      await upsertElement(element);
    },
    supprimer: async (id: string) => {
      const { deleteElement } = await import('../db/elementRepo');
      await deleteElement(id);
    },
  });

  // Le curseur avance au plus grand horodatage connu : ce qui a été appliqué
  // comme ce qui a été poussé, pour ne rien redemander au cycle suivant.
  const horodatages = [...elements.map(e => e.modifieLe), depuis ?? ''].filter(Boolean);
  const plusRecent = horodatages.sort().at(-1);
  if (plusRecent) {
    await sauverCurseur(foyer.espaceId, plusRecent);
  }

  const apres = await listElements(foyer.espaceId);
  await syncNotifications(toPlanInputs(apres, defaultDelais));
  return resultat;
}

export { cleFoyer };
