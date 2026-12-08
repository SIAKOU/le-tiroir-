# Le Tiroir — v2 : partage chiffré de bout en bout

**Date :** 2026-12-08
**Statut :** conception retenue et couche cryptographique implémentée. Transport réseau en attente des identifiants Supabase.

## Décision

**Approche 1 : synchronisation chiffrée de bout en bout sur Supabase.** Le serveur
n'stocke que des blobs opaques, des identifiants et des horodatages. La clé du foyer est
dérivée d'un code de partage qui ne quitte jamais les appareils.

Alternatives écartées :

- **Backend en clair** — plus simple à développer et à dépanner, mais rend le projet
  responsable d'identités, de passeports et d'avis d'imposition en clair. Incompatible
  avec la promesse du produit et disproportionné en charge RGPD.
- **Synchro par iCloud/Drive de l'utilisateur** — aucun serveur à administrer, mais pas de
  partage à plusieurs et pas de version Android équivalente.

## Conséquences assumées

1. **Le serveur ne peut rien indexer.** La recherche reste locale : on ne « cherche » pas
   dans le cloud, on synchronise puis on cherche sur son téléphone.
2. **Perdre le code de partage, c'est perdre les données partagées.** Aucune récupération
   n'est possible, par construction. L'interface doit le dire avant l'activation, pas
   après.
3. **Le plus récent gagne, enregistrement par enregistrement.** Aucune fusion de champs :
   un document hybride est inexplicable à l'utilisateur, alors qu'une modification perdue
   est visible et réparable.
4. **Coût de dérivation.** PBKDF2-SHA256, 210 000 itérations : ~0,5 s sur téléphone, une
   fois par session de partage.

## Ce qui est livré et testé (24 tests)

| Module | Rôle |
|---|---|
| `src/sync/crypto.ts` | XChaCha20-Poly1305, nonce aléatoire, PBKDF2-SHA256 |
| `src/sync/envelope.ts` | scellement d'un élément : id, espace, horodatage, drapeau, blob |
| `src/sync/merge.ts` | réconciliation locale/distant, tombeaux compris |
| `src/sync/engine.ts` | cycle complet : pull → sceller → comparer → appliquer → push |

Propriétés prouvées par les tests : aucun mot du clair ne fuit dans le blob, un mauvais
code ne déchiffre pas, un blob altéré est rejeté (intégrité), deux chiffrements du même
contenu diffèrent, une suppression distante plus récente gagne, un blob indéchiffrable
n'empêche pas les autres enregistrements de passer.

## Ce qui est livré en plus (tests compris)

| Module | Rôle |
|---|---|
| `src/sync/foyer.ts` | code de partage 16 symboles, alphabet sans 0/O/1/I/L, sel |
| `src/sync/base64.ts` | encodage sans Buffer ni atob (identique sur iOS/Android/test) |
| `src/sync/supabase.ts` | transport PostgREST : pull avec delta, push en upsert |
| `src/sync/config.ts` | lecture des identifiants, partage indisponible si absents |
| `src/sync/partage.ts` | foyer local, dérivation de clé, cycle de synchronisation |
| `src/sync/store.ts` | foyer conservé dans le Keychain |
| `supabase/migrations/001_records.sql` | tables `foyers`, `membres`, `records` + RLS |
| `PartageScreen`, `RejoindreScreen` | affichage du code, avertissement, saisie |

## Ce qui reste — et qui bloque la mise en service

1. **Authentification Supabase.** Les politiques RLS s'appuient sur `auth.uid()` : sans
   session utilisateur, `records` est inaccessible en lecture comme en écriture. Il faut
   appeler `supabase.auth.signInAnonymously()` au premier partage et insérer la ligne
   correspondante dans `membres`. **Rien ne fonctionnera en réseau avant cette étape.**
2. **Création du foyer côté serveur** : insérer `foyers(sel)` puis `membres(foyer_id,
   user_id)`. Aucune interface ne le fait encore.
3. **Déclenchement automatique** : `rafraichirRappels` est branché, la synchronisation ne
   l'est pas. Il manque l'appel à `synchroniserFoyer` au déverrouillage et après chaque
   enregistrement.
4. **Résolution du `depuis`** : le moteur accepte un horodatage de départ, rien ne le
   persiste encore.

## Ce qui ne change pas

La v1 reste entièrement fonctionnelle sans aucun compte. Le partage est une couche
ajoutée : un utilisateur qui ne l'active jamais n'a aucun appel réseau.
