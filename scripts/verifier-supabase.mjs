/**
 * Vérification de bout en bout du partage, contre le vrai projet Supabase.
 *
 * Ce script n'est pas un test automatisé : il touche le réseau. Il sert à
 * prouver, une fois, que la chaîne complète fonctionne — session anonyme,
 * création du foyer, adhésion, écriture d'un enregistrement chiffré, relecture.
 *
 * Usage : node scripts/verifier-supabase.mjs
 * Les identifiants viennent de .env.local. Aucun secret n'est affiché.
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const lire = nom => {
  const fichier = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  const ligne = fichier.split(/\r?\n/).find(l => l.startsWith(`${nom}=`));
  if (!ligne) throw new Error(`Variable absente de .env.local : ${nom}`);
  return ligne.slice(nom.length + 1).trim();
};

const URL_BASE = lire('EXPO_PUBLIC_SUPABASE_URL').replace(/\/$/, '');
const CLE = lire('EXPO_PUBLIC_SUPABASE_ANON_KEY');

const etapes = [];
const ok = message => etapes.push(`OK   ${message}`);
const echec = message => {
  etapes.push(`FAIL ${message}`);
};

async function principal() {
  // 1. Session anonyme
  const signup = await fetch(`${URL_BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CLE, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const session = await signup.json();
  if (!signup.ok || !session.access_token) {
    echec(`session anonyme (${signup.status}) ${session.msg ?? ''}`);
    return;
  }
  const jeton = session.access_token;
  const userId = session.user.id;
  ok(`session anonyme ouverte (utilisateur ${userId.slice(0, 8)}…)`);

  const entetes = {
    apikey: CLE,
    Authorization: `Bearer ${jeton}`,
    'Content-Type': 'application/json',
  };

  // 2. Création du foyer (fonction RPC : foyer + appartenance en une transaction)
  const sel = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64');
  const creation = await fetch(`${URL_BASE}/rest/v1/rpc/creer_foyer`, {
    method: 'POST',
    headers: { ...entetes, Prefer: 'return=representation' },
    body: JSON.stringify({ p_sel: sel }),
  });
  const foyerId = await creation.json();
  if (!creation.ok || typeof foyerId !== 'string') {
    echec(`création du foyer (${creation.status}) ${JSON.stringify(foyerId)}`);
    return;
  }
  ok(`foyer créé (${foyerId.slice(0, 8)}…)`);

  // 3. Adhésion depuis un second appareil (idempotente grâce à on conflict)
  const adhesion = await fetch(`${URL_BASE}/rest/v1/rpc/rejoindre_foyer`, {
    method: 'POST',
    headers: entetes,
    body: JSON.stringify({ p_foyer_id: foyerId }),
  });
  if (!adhesion.ok) {
    echec(`adhésion (${adhesion.status}) ${await adhesion.text()}`);
    return;
  }
  ok('adhésion idempotente (rejouer ne casse rien)');

  // 4. Lecture du sel (ce que fera le second appareil)
  const lectureSel = await fetch(
    `${URL_BASE}/rest/v1/foyers?id=eq.${foyerId}&select=sel`,
    { headers: entetes }
  );
  const selLu = (await lectureSel.json())[0]?.sel;
  if (selLu !== sel) {
    echec('le sel relu ne correspond pas');
    return;
  }
  ok('sel relu à l’identique');

  // 5. Écriture d'un enregistrement chiffré (contenu factice, non déchiffrable)
  const idElement = randomUUID();
  const blob = Buffer.from(crypto.getRandomValues(new Uint8Array(64))).toString('base64');
  const ecriture = await fetch(`${URL_BASE}/rest/v1/records`, {
    method: 'POST',
    headers: { ...entetes, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify([
      {
        id: idElement,
        espace_id: foyerId,
        updated_at: new Date().toISOString(),
        deleted: false,
        blob,
      },
    ]),
  });
  if (!ecriture.ok) {
    echec(`écriture d'un enregistrement (${ecriture.status}) ${await ecriture.text()}`);
    return;
  }
  ok('enregistrement chiffré écrit');

  // 6. Relecture depuis l'espace du foyer
  const relecture = await fetch(
    `${URL_BASE}/rest/v1/records?espace_id=eq.${foyerId}&select=id,blob`,
    { headers: entetes }
  );
  const lignes = await relecture.json();
  if (!relecture.ok || lignes[0]?.blob !== blob) {
    echec('relecture de l’enregistrement');
    return;
  }
  ok('enregistrement relu à l’identique');

  // 7. Isolation : un autre utilisateur ne doit rien voir
  const autre = await fetch(`${URL_BASE}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: CLE, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const autreSession = await autre.json();
  const isole = await fetch(`${URL_BASE}/rest/v1/records?select=id`, {
    headers: {
      apikey: CLE,
      Authorization: `Bearer ${autreSession.access_token}`,
    },
  });
  const vus = await isole.json();
  if (isole.ok && Array.isArray(vus) && vus.length === 0) {
    ok('RLS : un autre utilisateur ne voit rien');
  } else {
    echec(`RLS : un autre utilisateur voit ${Array.isArray(vus) ? vus.length : '?'} ligne(s)`);
  }
}

await principal();
console.log(etapes.join('\n'));
const echecs = etapes.filter(e => e.startsWith('FAIL')).length;
console.log(echecs === 0 ? '\nBilan : chaîne complète opérationnelle.' : `\nBilan : ${echecs} étape(s) en échec.`);
process.exit(echecs === 0 ? 0 : 1);
