# Le Tiroir — document de conception

**Date :** 2026-12-08
**Statut :** approuvé le 2026-12-08 (nom validé, public et distribution tranchés)
**Nom :** Le Tiroir (`le-tiroir`, identifiant `letiroir`)
**Baseline :** Tous tes papiers, toujours à jour.

---

## 1. Intention et pourquoi

Les gens ne perdent pas leurs papiers : ils perdent **le lien entre un papier et sa date**.
Le passeport est dans un tiroir, la date d'expiration est nulle part. La garantie du
lave-linge est une photo dans la pellicule, la fin de garantie est inconnue. L'attestation
demandée demain matin est quelque part dans une boîte mail.

Le stress n'est pas une grosse tâche administrative : c'est le **doute permanent qu'une
chose est due, expirée, non signée ou introuvable**. C'est ce doute que Le Tiroir supprime.

Le Tiroir est une application mobile iOS + Android où **chaque document a une date et une
personne**, et où l'application prévient avant l'échéance — sans réseau, sans compte
obligatoire, sans que le contenu des papiers quitte le téléphone.

Le même moteur sert deux publics :

- **Le foyer** : identité, logement, véhicule, santé, école, garanties, abonnements.
- **La petite entreprise** : contrats, attestations (URSSAF, assurance, Kbis),
  certifications et habilitations des salariés, contrôles obligatoires.

### Deux espaces, un seul tiroir

L'application s'adresse à **tout le monde sans exception** : le public par défaut est
« Tout le monde ». Une **personne qui travaille pour une entreprise** peut en plus activer
un **espace professionnel**, sans changer d'application ni créer un second compte.

```
Espace « Personnel »      → mes papiers, mon foyer          (par défaut, tout le monde)
Espace « Nom de l'entreprise » → contrats, attestations,    (optionnel, activé à la demande)
                                  certifications des salariés
```

Règles de cette distinction :

- **Le personnel est toujours là.** L'espace pro est une couche ajoutée, jamais un
  remplacement : quelqu'un qui quitte son entreprise ne perd pas ses papiers personnels.
- **Les deux espaces sont étanches par défaut.** Un papier pro n'apparaît pas dans
  l'échéancier personnel, et inversement. Le tableau de bord affiche l'espace actif en
  en-tête, toujours visible.
- **La bascule est un geste, pas un écran.** Un sélecteur en haut de l'accueil, et une
  ligne « Tout voir » qui réunit les deux échéanciers pour ceux qui veulent une seule vue.
- **Le vocabulaire change, pas la structure.** En pro : « collaborateur » au lieu de
  « personne », « attestation » et « habilitation » comme types de premier niveau.
- **L'activation est gratuite en v1** et se fait en trois champs : nom de l'entreprise,
  type d'activité, et le premier document à suivre.

## 2. Objectifs

1. **Ajouter un papier en moins de 15 secondes**, appareil photo ouvert, sans saisie
   inutile : l'OCR local propose le titre, la date et l'émetteur, l'utilisateur confirme.
2. **Ne plus jamais rater une échéance** : rappels fiables à J-90 / J-30 / J-7 / J-1,
   choisis par type de document, qui fonctionnent en mode avion et après redémarrage.
3. **Retrouver un papier en moins de 10 secondes** par recherche plein texte sur le
   contenu OCR, sans classement manuel préalable.
4. **Ne rien confier au cloud** : au repos, tout est chiffré sur l'appareil ; aucun compte
   n'est nécessaire pour utiliser la v1.
5. **Partager sans se dépouiller** : un foyer ou une équipe partage ce qu'il choisit,
   chaque membre garde des éléments privés.

## 3. Non-objectifs (v1)

- Pas de coffre-fort « probant » ni de valeur légale : Le Tiroir garde des copies et des
  dates, il ne remplace pas un original ni un archivage certifié.
- Pas de lecture des comptes bancaires ni de catégorisation des dépenses.
- Pas de version web, pas de desktop.
- Pas de reconnaissance de texte manuscrit.
- Pas d'IA générative dans la v1 : aucun contenu de document n'est envoyé à un tiers.

## 4. Anti-objectifs (échec même si ça fonctionne)

- **Un classeur de plus** : une belle arborescence de dossiers que personne ne remplit.
  Si l'utilisateur doit ranger à la main, le produit est mort.
- **Une notification de trop** : noyer l'utilisateur sous des rappels non pertinents
  jusqu'à ce qu'il coupe les notifications — ce qui tue la seule fonction vitale.
- **Une app qui a peur** : onboarding de 8 écrans, création de compte obligatoire, demande
  d'accès à toute la pellicule. L'utilisateur doit voir son tableau de bord en 20 secondes.
- **Une prison de données** : impossible d'exporter, donc impossible de faire confiance.

## 5. Contraintes

- **Une seule base de code** pour iOS et Android → React Native + Expo (TypeScript).
- **OCR hors-ligne obligatoire** : ML Kit Text Recognition (Google, on-device, gratuit),
  aucune clé d'API, aucun coût par document scané.
- **Chiffrement au repos** : SQLCipher via `expo-sqlite` ; fichiers (photos, PDF) chiffrés
  individuellement ; clé dans `expo-secure-store`, déverrouillage biométrique.
- **Notifications locales** : `expo-notifications`, planification sur l'appareil ; aucun
  serveur push en v1 (une app locale ne peut pas être notifiée par un serveur qu'elle
  n'a pas).
- **Français d'abord**, formats de date et de devise français, interface en une seule
  langue au lancement.
- **iOS et Android réellement testés** : l'OCR et les notifications sont les deux zones où
  les deux plateformes divergent le plus.

## 6. Concurrence et différenciation

Concurrents identifiés sur le même créneau (décembre 2026) : Paperzen, Paperyse,
Paperlock, Papira, Kepto, Ma Vie En Ordre, Life Admin, TrackWarranty.

Lecture honnête : **la demande est validée, le créneau est encombré**. Le Tiroir ne gagne
pas en ajoutant des fonctions, il gagne sur trois axes que les autres n'occupent pas
ensemble :

| Axe | Le Tiroir | Les concurrents |
|---|---|---|
| Lieu de l'IA | OCR 100 % sur l'appareil, zéro serveur | Paperzen envoie le texte au cloud pour classer |
| Compte | facultatif en v1, local-first | la plupart exigent un compte dès l'install |
| Public pro | le même moteur couvre certifications et contrats d'entreprise | quasi tous sont grand public uniquement |

Le nom « Le Tiroir » n'utilise aucune des racines saturées (`Paper-`, `-ordre`).

## 7. Approches envisagées

**A. Application native cross-platform unique, local-first, sans backend en v1** *(retenue)*
React Native + Expo, SQLite chiffré, OCR local, notifications locales. Coût serveur : zéro.
Temps de mise sur le marché : le plus court. Limite : pas de synchro multi-appareils avant
la v2.

**B. Application avec backend dès le départ** (comptes, synchro, partage serveur)
Meilleure pour le partage familial immédiat et la sauvegarde si le téléphone est perdu.
Mais : coût d'infrastructure, surface de sécurité (RGPD, hébergement de documents
personnels), et surtout **un compte obligatoire dès le premier écran** — anti-objectif n°3.
Écartée pour la v1, réintroduite en v2 sous forme de synchro optionnelle.

**C. PWA hors-ligne d'abord** (une seule app web installable)
Le moins cher à distribuer, pas de store. Mais sur iOS : notifications peu fiables,
stockage évincé par le système, pas de biométrie native, pas d'accès caméra correct pour du
scan de documents. Échouerait sur l'objectif n°2, la seule fonction vitale. Écartée.

**Choix : A**, avec la porte ouverte à B en v2 (synchro optionnelle, chiffrée de bout en
bout) une fois que la v1 a prouvé que les gens scannent vraiment leurs papiers.

## 8. Modèle de données

Local, SQLite chiffré. Une table de travail et une table de lien pour le partage v2.

```
espace (id, nom, type: personnel|entreprise, code_invitation?, actif)
  └── personne (id, espace_id, nom, couleur, date_naissance?)
        └── element                 ← l'unité centrale
              id, espace_id, personne_id?
              titre                  "Assurance habitation"
              type                   identite|logement|vehicule|sante|famille|
                                     travail|garantie|abonnement|impots|autre
                                      (en espace pro : contrat|attestation|
                                       habilitation|controle|assurance|autre)
              emetteur               "MAIF"
              date_emission?         date
              date_echeance?         date          ← déclenche les rappels
              recurrence             aucune|mensuelle|annuelle|bisannuelle|libre
              montant?               decimal + devise
              emplacement_original   "tiroir bureau"
              note                   texte libre
              cree_le, modifie_le

              document (id, element_id, type: photo|pdf, chemin_chiffre, pages)
              texte_ocr (id, document_id, contenu)      ← index FTS5
              rappel (id, element_id, jours_avant, heure, actif, derniere_envoi?)
              tag (id, espace_id, nom)  └── element_tag (element_id, tag_id)

journal (id, element_id, action, quand)   ← historique : renouvellements, remplacements
```

Décisions de conception :

- **`element` est l'unité, pas `document`.** Un papier peut avoir 3 pages, une garantie
  peut n'avoir aucun scan et juste une date. L'utilisateur crée une *chose à suivre*, il y
  attache des fichiers — l'inverse impose le rangement, l'anti-objectif n°1.
- **`date_echeance` est nullable** : on doit pouvoir enregistrer « carte grise » sans date,
  puis la compléter. Refuser l'entrée sans date fait abandonner l'app.
- **`recurrence` + `date_echeance`** : une échéance annuelle n'est pas 12 rappels, c'est une
  règle. Le prochain rappel se calcule, il ne se stocke pas.
- **Index FTS5 sur `texte_ocr`** : la recherche plein texte tolérante est ce qui remplace
  l'arborescence de dossiers.

## 9. Écrans de la v1

1. **Accueil — le tableau de bord.** En en-tête, le sélecteur d'espace (`Personnel` /
   `Nom de l'entreprise` / `Tout voir`). Puis trois blocs verticaux, dans cet ordre :
   *En retard*, *Cette semaine*, *Ce mois-ci*, et un compteur discret *À jour*. Tri par
   urgence, jamais par date de création. Une action flottante : **Scanner**.
2. **Capture.** Appareil photo plein écran avec détection des bords, multi-pages. Après
   validation : écran de confirmation pré-rempli par l'OCR (titre, émetteur, date
   d'échéance, montant) — l'utilisateur corrige, il ne saisit pas.
3. **La fiche d'un élément.** Le document en grand, la date d'échéance, les rappels, les
   actions utiles (appeler, site officiel, où est l'original), l'historique.
4. **Recherche.** Une barre, résultats plein texte avec extrait surligné, filtres par type
   et par personne.
5. **Réglages.** Profils du foyer, délais de rappel par type, biométrie, export complet
   (ZIP : base + fichiers + CSV), effacement total en un geste.

## 10. Stratégie de rappels (la partie qui doit être parfaite)

- Délais par défaut selon le type : identité et contrôle technique → J-90 ; garantie et
  abonnement → J-30 ; rendez-vous → J-1.
- Planification **locale**, une notification par échéance et par palier, reprogrammée à
  chaque modification et à chaque ouverture de l'app (les OS annulent les notifications
  après un redémarrage sur certaines versions).
- Regroupement : au maximum **une** notification par jour, qui liste les échéances du jour.
  Objectif : zéro notification inutile.
- Un écran de diagnostic dans les réglages : « prochains rappels programmés » avec la date
  exacte, pour que l'utilisateur (et le développeur) vérifie que le système fonctionne
  vraiment.

## 11. Vie privée et sécurité

- Aucune donnée ne quitte l'appareil en v1. Aucun analytics tiers.
- Base SQLCipher + fichiers chiffrés AES ; clé dérivée et stockée dans `expo-secure-store`,
  protégée par Face ID / empreinte quand disponible.
- L'export est un fichier que l'utilisateur produit et transporte lui-même, pas un envoi.
- Verrouillage automatique de l'app après 2 minutes en arrière-plan.
- Aucune capture d'écran dans les écrans sensibles (identité), si la plateforme le permet.

## 12. Découpage proposé

- **v1 — le cœur local** : capture, OCR, échéances, rappels, tableau de bord, recherche,
  export, chiffrement. Utilisable seul, distribué en test interne.
- **v2 — le partage** : espaces, invitations par code, rôles, synchro chiffrée optionnelle
  (Supabase self-hostable), sauvegarde si téléphone perdu.
- **v3 — l'assistant** : questions en langage naturel sur ses propres papiers, détection des
  doublons et chevauchements de couverture.

## 13. Ce qui reste au bâtisseur

- Choix de la bibliothèque OCR exacte (ML Kit natif vs wrapper Expo) et vérification que
  les deux plateformes donnent un texte exploitable en français.
- Design visuel (palette, typographie) — non décidé ici.
- Format exact de l'export ZIP et son schéma CSV.
- Stratégie de test des notifications sur appareils réels (émulateur insuffisant).
- Le nom du module de licence et la politique tarifaire — non décidés.

## 14. Décisions prises par le partenaire humain (2026-12-08)

1. **Public** : **tout le monde sans exception**. Pas de cible étroite. Une distinction
   optionnelle est offerte à toute personne travaillant pour une entreprise : l'espace
   professionnel décrit en §1. Le personnel reste la porte d'entrée par défaut.
2. **Nom** : « **Le Tiroir** » est validé.
3. **Distribution** : **test interne** pour la v1. Aucune publication sur les stores avant
   validation sur appareils réels. Conséquence : pas de revue Apple/Google à préparer, pas
   de fiche store, mais un build installable (EAS Build interne + distribution par lien).

## 15. Conséquences des décisions

- Le découpage §12 est confirmé avec une nuance : l'**espace pro fait partie de la v1**, à
  un niveau minimal (nom, séparation étanche, vocabulaire). Le partage multi-membres reste
  en v2.
- Aucun travail de store, de politique de confidentialité publique ni de tarification en
  v1 ; la politique de confidentialité reste malgré tout écrite, car le test interne
  manipule de vrais papiers d'identité.
