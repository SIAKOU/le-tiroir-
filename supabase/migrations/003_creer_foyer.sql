-- Le Tiroir — création d'un foyer en une seule transaction.
--
-- Pourquoi une fonction : le client insérait le foyer puis l'appartenance, avec
-- `return=representation`. Or un `INSERT ... RETURNING` fait aussi appliquer les
-- politiques SELECT à la ligne renvoyée — et la politique de lecture de `foyers`
-- exige d'être déjà membre, ce qui est impossible avant la seconde insertion.
-- Résultat : 42501 sur la création, alors que la politique d'écriture était
-- correcte.
--
-- Cette fonction est SECURITY DEFINER : elle s'exécute avec les droits du
-- propriétaire, crée les deux lignes ensemble, et ne renvoie que l'identifiant.

create or replace function public.creer_foyer(p_sel text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Session requise pour créer un foyer' using errcode = '28000';
  end if;

  if p_sel is null or length(p_sel) = 0 then
    raise exception 'Sel manquant' using errcode = '22023';
  end if;

  insert into foyers (sel) values (p_sel) returning id into v_id;
  insert into membres (foyer_id, user_id) values (v_id, auth.uid());

  return v_id;
end;
$$;

revoke all on function public.creer_foyer(text) from public;
grant execute on function public.creer_foyer(text) to authenticated;

-- Rejoindre un foyer existant : même problème de RETURNING évité, mais on
-- centralise la vérification pour ne pas dépendre de la politique d'insertion.
create or replace function public.rejoindre_foyer(p_foyer_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Session requise pour rejoindre un foyer' using errcode = '28000';
  end if;

  if not exists (select 1 from foyers where id = p_foyer_id) then
    raise exception 'Foyer introuvable' using errcode = 'P0002';
  end if;

  insert into membres (foyer_id, user_id)
  values (p_foyer_id, auth.uid())
  on conflict (foyer_id, user_id) do nothing;

  return true;
end;
$$;

revoke all on function public.rejoindre_foyer(uuid) from public;
grant execute on function public.rejoindre_foyer(uuid) to authenticated;
