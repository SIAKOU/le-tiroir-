-- Le Tiroir — schéma de synchronisation (Supabase / PostgreSQL).
--
-- Le serveur ne voit jamais le contenu : `blob` contient un paquet chiffré
-- XChaCha20-Poly1305, encodé en base64. Aucune colonne ne permet de lire, de
-- trier ou d'indexer un document.

create table if not exists foyers (
  id uuid primary key default gen_random_uuid(),
  -- Sel public du KDF : identique sur tous les appareils, il n'est pas secret.
  sel text not null,
  cree_le timestamptz not null default now()
);

create table if not exists membres (
  foyer_id uuid not null references foyers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'membre' check (role in ('proprietaire', 'membre')),
  cree_le timestamptz not null default now(),
  primary key (foyer_id, user_id)
);

create table if not exists records (
  id text primary key,
  espace_id uuid not null references foyers(id) on delete cascade,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  -- Paquet chiffré, base64. Taille d'un document texte, pas d'une photo.
  blob text not null
);

create index if not exists idx_records_espace_updated on records (espace_id, updated_at);

alter table foyers enable row level security;
alter table membres enable row level security;
alter table records enable row level security;

-- Chacun ne voit que ses foyers.
create policy "lire ses foyers" on foyers
  for select using (
    id in (select foyer_id from membres where user_id = auth.uid())
  );

create policy "lire ses appartenances" on membres
  for select using (user_id = auth.uid());

-- On ne peut écrire que dans un foyer dont on est membre.
create policy "lire les records de ses foyers" on records
  for select using (
    espace_id in (select foyer_id from membres where user_id = auth.uid())
  );

create policy "ecrire les records de ses foyers" on records
  for insert with check (
    espace_id in (select foyer_id from membres where user_id = auth.uid())
  );

create policy "mettre a jour les records de ses foyers" on records
  for update using (
    espace_id in (select foyer_id from membres where user_id = auth.uid())
  );

-- --- Écriture (ajouté : la version initiale n'autorisait que la lecture) ---

create policy "creer un foyer" on foyers
  for insert to authenticated with check (true);

create policy "rejoindre un foyer" on membres
  for insert to authenticated with check (user_id = auth.uid());

create policy "quitter un foyer" on membres
  for delete to authenticated using (user_id = auth.uid());
