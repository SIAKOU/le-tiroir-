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

## Ce qui reste

1. **Transport Supabase** (`src/sync/supabase.ts`) : table
   `records(id, espace_id, updated_at, deleted, blob bytea)` avec RLS par appartenance à un
   foyer. Nécessite l'URL du projet et la clé anonyme.
2. **Modèle de foyer** : `foyer(id, sel, cree_le)` et `membre(foyer_id, user_id)` — le sel
   est public (il faut le même sur tous les appareils), la clé ne l'est pas.
3. **Interface** : écran « Partager avec… » générant un code, écran de saisie du code sur
   le second appareil, et l'avertissement explicite sur la perte du code.
4. **Déclenchement** : synchronisation au déverrouillage, après chaque enregistrement, et
   sur action manuelle.

## Ce qui ne change pas

La v1 reste entièrement fonctionnelle sans aucun compte. Le partage est une couche
ajoutée : un utilisateur qui ne l'active jamais n'a aucun appel réseau.
