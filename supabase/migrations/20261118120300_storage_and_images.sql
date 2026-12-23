-- =====================================================================================
-- Apex Showroom, Fase 3, migration 4: fotos (Storage), ordem e capa
-- Rode DEPOIS das três migrations da Fase 2.
-- =====================================================================================

-- ---------------------------------------------------------------- bucket de mídia
-- Um bucket só ("media"). Caminho: <id-da-loja>/vehicles/<id-do-veículo>/<arquivo> ou <id-da-loja>/logo/<arquivo>.
-- Público para leitura (as páginas dos veículos publicados precisam mostrar as fotos); os nomes dos arquivos
-- são aleatórios. Quem pode GRAVAR, trocar ou apagar é controlado pelas políticas abaixo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A primeira pasta do caminho precisa ser o id de uma loja da qual o usuário é membro.
create function private.can_access_media(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when split_part(p_name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then private.is_org_member(split_part(p_name, '/', 1)::uuid)
    else false
  end
$$;
revoke execute on function private.can_access_media(text) from public, anon, authenticated;
grant execute on function private.can_access_media(text) to authenticated;

create policy media_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and private.can_access_media(name));
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and private.can_access_media(name));
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and private.can_access_media(name))
  with check (bucket_id = 'media' and private.can_access_media(name));
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and private.can_access_media(name));

-- ---------------------------------------------------------------- fotos: posição automática
create or replace function private.vehicle_images_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_count integer; v_next integer;
begin
  select count(*), coalesce(max(i.position) + 1, 0) into v_count, v_next
  from public.vehicle_images i where i.vehicle_id = new.vehicle_id;
  if v_count >= 20 then raise exception 'image_limit_reached' using errcode = 'P0001'; end if;
  new.position := v_next;                 -- vai para o fim da galeria
  if v_count = 0 then new.is_cover := true; end if;   -- a primeira foto vira a capa
  return new;
end $$;

-- Apagou a capa? A próxima foto assume.
create function private.vehicle_images_promote_cover() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.is_cover and exists (select 1 from public.vehicles v where v.id = old.vehicle_id) then
    update public.vehicle_images set is_cover = true
    where id = (select i.id from public.vehicle_images i where i.vehicle_id = old.vehicle_id order by i.position, i.created_at limit 1);
  end if;
  return old;
end $$;

create trigger vehicle_images_promote_cover after delete on public.vehicle_images
  for each row execute function private.vehicle_images_promote_cover();

-- ---------------------------------------------------------------- RPCs (security invoker: o RLS continua valendo)
create function public.set_cover_image(p_image uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare v_vehicle uuid;
begin
  select i.vehicle_id into v_vehicle from public.vehicle_images i where i.id = p_image;
  if v_vehicle is null then raise exception 'image_not_found' using errcode = 'P0002'; end if;
  update public.vehicle_images set is_cover = false where vehicle_id = v_vehicle and is_cover and id <> p_image;
  update public.vehicle_images set is_cover = true where id = p_image;
end $$;

create function public.reorder_vehicle_images(p_vehicle uuid, p_ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare v_total integer; v_matched integer;
begin
  select count(*) into v_total from public.vehicle_images where vehicle_id = p_vehicle;
  select count(*) into v_matched from public.vehicle_images where vehicle_id = p_vehicle and id = any (p_ids);
  -- A lista precisa conter exatamente as fotos do veículo, sem repetir nem faltar.
  if v_total = 0 or v_total <> coalesce(cardinality(p_ids), 0) or v_matched <> v_total
     or (select count(distinct x) from unnest(p_ids) as x) <> v_total then
    raise exception 'invalid_order' using errcode = 'P0001';
  end if;
  update public.vehicle_images i set position = o.ord - 1
  from unnest(p_ids) with ordinality as o(id, ord)
  where i.id = o.id and i.vehicle_id = p_vehicle;
end $$;

revoke execute on function public.set_cover_image(uuid), public.reorder_vehicle_images(uuid, uuid[]) from public, anon;
grant execute on function public.set_cover_image(uuid), public.reorder_vehicle_images(uuid, uuid[]) to authenticated;
