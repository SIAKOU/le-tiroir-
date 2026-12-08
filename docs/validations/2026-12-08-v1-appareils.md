# Validation v1 — appareils réels

**Date :** à remplir lors du premier build interne
**Build :** `eas build --profile preview --platform all`
**Statut :** **non exécutée** — elle exige un compte Expo et un iPhone + un Android physiques.

Cette fiche est le seul endroit où l'on prouve que ce qui marche en Jest marche sur un
téléphone. Les tests automatisés couvrent la logique ; ils ne peuvent pas couvrir le
scanner natif, les notifications du système, ni le chiffrement réel de la base.

## Avant de commencer

- [ ] `eas login` avec le compte Expo du projet
- [ ] `eas build --profile preview --platform all` → deux URL de build
- [ ] Installer sur un iPhone et sur un Android physiques

## Checklist — à cocher sur chaque appareil

| # | Vérification | iPhone | Android |
|---|---|---|---|
| 1 | L'app s'ouvre et demande le déverrouillage biométrique | ☐ | ☐ |
| 2 | Un scanner réel s'ouvre (VisionKit iOS / ML Kit Android) | ☐ | ☐ |
| 3 | Un document photographié arrive sur l'écran de confirmation pré-rempli | ☐ | ☐ |
| 4 | Le titre et la date lus sont plausibles, et modifiables | ☐ | ☐ |
| 5 | Un document **sans date lisible** s'enregistre et demande la date | ☐ | ☐ |
| 6 | Mode avion activé, l'app reste utilisable de bout en bout | ☐ | ☐ |
| 7 | Une échéance à J+1 produit une notification le lendemain à 9 h | ☐ | ☐ |
| 8 | Deux échéances le même jour donnent **une seule** notification | ☐ | ☐ |
| 9 | Après redémarrage du téléphone, les rappels sont toujours programmés | ☐ | ☐ |
| 10 | Réglages → « Rappels programmés » liste les dates réelles | ☐ | ☐ |
| 11 | L'export produit des fichiers ouvrables dans un tableur | ☐ | ☐ |
| 12 | L'espace entreprise se crée et ne mélange pas les papiers personnels | ☐ | ☐ |
| 13 | La recherche trouve un mot présent seulement dans le texte OCR | ☐ | ☐ |
| 14 | « Tout effacer » demande confirmation puis vide la base | ☐ | ☐ |

## Vérification du chiffrement

1. Récupérer la base depuis le bac à sable de l'app (`lettiroir.db`).
2. `head -c 16 lettiroir.db`
3. **Attendu :** les 16 premiers octets ne contiennent **pas** `SQLite format 3`.

Si la chaîne apparaît, SQLCipher n'est pas actif : la base est en clair. Causes probables :
`useSQLCipher` absent de `app.json`, ou build fait avec Expo Go au lieu d'un build natif.

## Points connus à vérifier en priorité

- **Notifications après redémarrage** : les systèmes annulent parfois les rappels
  planifiés. L'app doit les reprogrammer à l'ouverture — c'est le point n° 9.
- **OCR en français** : ML Kit doit être configuré pour le français, sinon les dates
  sont mal lues.
- **Chiffrement** : c'est la seule vérification qui ne peut pas être faite en test.
