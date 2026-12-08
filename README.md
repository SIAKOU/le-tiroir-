# Le Tiroir

**Tous tes papiers, toujours à jour.**

Application mobile iOS + Android : chaque document important a une date, et l'application
prévient avant l'échéance. Local-first : les papiers ne quittent pas le téléphone, aucun
compte n'est obligatoire.

- Dossier de projet : `S:/PROJET/le-tiroir`
- Conception : [`docs/superpowers/specs/2026-12-08-le-tiroir-design.md`](docs/superpowers/specs/2026-12-08-le-tiroir-design.md)
- Plan : [`docs/superpowers/plans/2026-12-08-le-tiroir-v1.md`](docs/superpowers/plans/2026-12-08-le-tiroir-v1.md)
- Validation appareils : [`docs/validations/2026-12-08-v1-appareils.md`](docs/validations/2026-12-08-v1-appareils.md)
- **État : v1 et v2 complètes et validées contre le vrai serveur (149 tests).**
  Reste : build interne et validation sur appareils physiques.

## Identifiants

| Élément | Valeur |
|---|---|
| Nom public | Le Tiroir |
| Slug | `le-tiroir` |
| Identifiant technique | `letiroir` |
| Bundle iOS / package Android | `app.letiroir.mobile` |

## Démarrer

```bash
npm install
npm test            # 147 tests (+2 tests réseau à la demande)
npm run typecheck   # tsc --noEmit

npx expo start --dev-client   # build natif obligatoire : SQLCipher et ML Kit
                                # ne fonctionnent PAS dans Expo Go
```

Premier build interne :

```bash
eas login
eas build --profile preview --platform all
```

## Architecture

Une seule base de code React Native (Expo SDK 58, TypeScript strict). Tout est local :
SQLite chiffré par SQLCipher, OCR ML Kit sur l'appareil, rappels planifiés par l'OS.
Aucun backend, aucun appel réseau.

```
src/
├── domain/echeance.ts     dates, récurrences, bandes d'urgence (pur, testé)
├── db/
│   ├── key.ts             clé dans le Keychain, format SQLCipher validé
│   ├── open.ts            ouverture, PRAGMA key, migrations
│   ├── migrations.ts      schéma v1 (element, document, texte_ocr FTS5, rappel…)
│   ├── espaceRepo.ts      espaces Personnel / Entreprise
│   ├── elementRepo.ts     éléments + tableau de bord
│   ├── documentRepo.ts    pages et texte OCR
│   └── searchRepo.ts      recherche plein texte FTS5
├── ocr/parse.ts           dates FR, montants, émetteur, type (pur, testé)
├── ocr/scan.ts            scanner natif + ML Kit
├── notify/plan.ts         plan de rappels, une notification par jour (pur, testé)
├── notify/schedule.ts     programmation système + diagnostic
├── security/relock.ts     politique de reverrouillage (pur, testé)
├── sync/                  partage chiffré de bout en bout
│   ├── crypto.ts          XChaCha20-Poly1305 + PBKDF2 (pur, testé)
│   ├── envelope.ts        scellement d'un enregistrement (testé)
│   ├── merge.ts           réconciliation « le plus récent gagne » (testé)
│   ├── engine.ts          cycle pull → sceller → comparer → appliquer → push (testé)
│   ├── foyer.ts           code de partage lisible, sel (testé)
│   ├── base64.ts          encodage sans Buffer (testé)
│   ├── supabase.ts        transport PostgREST (testé)
│   ├── partage.ts         foyer local + dérivation + cycle (testé)
│   ├── auth.ts            session anonyme Supabase (testé)
│   ├── foyers.ts          foyer distant, appartenance, sel (testé)
│   ├── service.ts         partager / rejoindre / synchroniser (testé)
│   └── store.ts           foyer dans le Keychain
├── screens/               Accueil, Capture, Confirmation, Fiche, Recherche, Réglages
└── test-support/testDb.ts base SQLite réelle en test (node:sqlite, FTS5 inclus)
```

**Deux espaces étanches** : `Personnel` (toujours présent) et `Nom de l'entreprise`
(optionnel). Le sélecteur en haut de l'accueil propose aussi « Tout voir ».

## Vérifier le partage contre le vrai serveur

```bash
node scripts/verifier-supabase.mjs            # 7 étapes, sans Jest
SUPABASE_E2E=1 npx jest src/sync/__tests__/e2e.serveur.test.ts   # deux appareils, vraie crypto
```

Le second simule un appareil qui crée le foyer et y dépose un document chiffré, un second
qui rejoint par lien et le déchiffre, et un troisième membre du foyer mais muni d'un mauvais
code, qui ne doit rien pouvoir lire.

## Ce qui est vérifié et ce qui ne l'est pas

**Vérifié par les tests (60) :** calcul des échéances et de l'heure d'été, parsing des
dates françaises et des montants, schéma et migrations, séparation des espaces, tableau de
bord, plan de rappels (une notification par jour), recherche FTS5 sur du SQL réel,
formulaires, export CSV.

**Non vérifié, à faire au premier build :** le scanner natif, les notifications réelles du
système, le chiffrement effectif de la base, l'OCR en français sur un vrai papier.
La checklist `docs/validations/2026-12-08-v1-appareils.md` couvre ces 14 points.

## Points de vigilance connus

1. **SQLCipher exige un build natif.** Dans Expo Go, la base serait en clair.
   Vérification : `head -c 16 lettiroir.db` ne doit pas montrer `SQLite format 3`.
2. **`@react-native-ml-kit/text-recognition` est marqué « non testé » sur la New
   Architecture** par `expo-doctor`. À valider en priorité ; si l'OCR échoue, remplacer par
   `react-native-vision-camera` + plugin de reconnaissance de texte.
3. **L'export est complet** : archive ZIP (elements.csv, espaces.csv, documents) écrite
   dans le cache puis partagée par l'utilisateur.
