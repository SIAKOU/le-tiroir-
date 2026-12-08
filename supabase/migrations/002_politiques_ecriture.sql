-- Le Tiroir — politiques d'écriture manquantes.
--
-- La migration 001 n'autorisait que la lecture : créer un foyer ou y adhérer
-- était refusé (42501, « new row violates row-level security policy »).
-- Ce fichier est idempotent : on peut le rejouer sans risque.

-- Créer un foyer : tout utilisateur authentifié (session anonyme comprise).
drop policy if exists "creer un foyer" on foyers;
create policy "creer un foyer" on foyers
  for insert to authenticated
  with check (true);

-- Adhérer à un foyer : uniquement pour soi-même.
-- L'identifiant du foyer circule dans le lien de partage, il n'est pas secret.
-- Le secret réel est le code : sans lui, les blobs restent illisibles.
drop policy if exists "rejoindre un foyer" on membres;
create policy "rejoindre un foyer" on membres
  for insert to authenticated
  with check (user_id = auth.uid());

-- Quitter un foyer : uniquement sa propre appartenance.
drop policy if exists "quitter un foyer" on membres;
create policy "quitter un foyer" on membres
  for delete to authenticated
  using (user_id = auth.uid());
