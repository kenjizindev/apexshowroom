-- =====================================================================================
-- Apex Showroom, Fase 2, migration 2 de 3: funções, gatilhos e RPCs
-- Todas as funções usam search_path vazio e nomes qualificados (boa prática de segurança).
-- =====================================================================================

-- ---------------------------------------------------------------- perfil automático ao criar usuário
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_name text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
begin
  -- Nome inválido nunca pode impedir o cadastro: se for curto demais, fica vazio.
  if v_name is not null and char_length(v_name) < 2 then v_name := null; end if;
  insert into public.profiles (id, full_name) values (new.id, left(v_name, 100))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------- auxiliares usados pelas políticas RLS
-- (security definer para não gerar recursão de RLS; stable para o planner cachear)
create function private.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = (select auth.uid())
  )
$$;

create function private.is_org_admin(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = (select auth.uid()) and m.role = 'admin'
  )
$$;

create function private.shares_org_with(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.organization_members mine
    join public.organization_members theirs on theirs.organization_id = mine.organization_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user
  )
$$;

-- ---------------------------------------------------------------- slug do veículo
create function private.slugify(p_text text) returns text
language sql immutable set search_path = '' as $$
  select btrim(
    regexp_replace(
      translate(lower(p_text), 'áàâãäåéèêëíìîïóòôõöúùûüçñ', 'aaaaaaeeeeiiiiooooouuuucn'),
      '[^a-z0-9]+', '-', 'g'),
    '-')
$$;

-- ---------------------------------------------------------------- veículos
create function private.vehicles_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_limit integer; v_count integer; v_base text; v_slug text;
begin
  -- Trava a linha da empresa para que duas inserções simultâneas não passem do limite do plano.
  select o.vehicle_limit into v_limit from public.organizations o where o.id = new.organization_id for update;
  if v_limit is null then raise exception 'organization_not_found' using errcode = 'P0002'; end if;
  select count(*) into v_count from public.vehicles v where v.organization_id = new.organization_id;
  if v_count >= v_limit then raise exception 'vehicle_limit_reached' using errcode = 'P0001'; end if;

  if new.is_published then raise exception 'publish_requires_image' using errcode = 'P0001'; end if;

  -- Slug automático: marca + modelo + ano do modelo; em colisão (entre TODAS as lojas) ganha um código curto.
  v_base := left(coalesce(nullif(private.slugify(concat_ws(' ', new.brand, new.model, new.model_year::text)), ''), 'veiculo'), 90);
  v_slug := v_base;
  while exists (select 1 from public.vehicles x where x.slug = v_slug) loop
    v_slug := v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4);
  end loop;
  new.slug := v_slug;
  new.published_at := null;
  new.sold_at := case when new.status = 'sold' then now() else null end;
  return new;
end $$;

create trigger vehicles_before_insert before insert on public.vehicles
  for each row execute function private.vehicles_before_insert();

create function private.vehicles_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.slug <> old.slug then raise exception 'slug_immutable' using errcode = 'P0001'; end if;
  if new.organization_id <> old.organization_id then raise exception 'organization_immutable' using errcode = 'P0001'; end if;

  if new.is_published and not old.is_published then
    if not exists (select 1 from public.vehicle_images i where i.vehicle_id = new.id) then
      raise exception 'publish_requires_image' using errcode = 'P0001';
    end if;
    new.published_at := now();
  elsif not new.is_published then
    new.published_at := null;
  end if;

  if new.status = 'sold' and old.status <> 'sold' then new.sold_at := now();
  elsif new.status <> 'sold' then new.sold_at := null;
  end if;
  return new;
end $$;

create trigger vehicles_before_update before update on public.vehicles
  for each row execute function private.vehicles_before_update();

-- ---------------------------------------------------------------- fotos
create function private.vehicle_images_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  select count(*) into v_count from public.vehicle_images i where i.vehicle_id = new.vehicle_id;
  if v_count >= 20 then raise exception 'image_limit_reached' using errcode = 'P0001'; end if;
  if v_count = 0 then new.is_cover := true; end if;   -- a primeira foto vira a capa
  return new;
end $$;

create trigger vehicle_images_before_insert before insert on public.vehicle_images
  for each row execute function private.vehicle_images_before_insert();

-- Um veículo publicado nunca fica sem foto.
create function private.vehicle_images_after_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.vehicles v where v.id = old.vehicle_id and v.is_published)
     and not exists (select 1 from public.vehicle_images i where i.vehicle_id = old.vehicle_id) then
    raise exception 'publish_requires_image' using errcode = 'P0001';
  end if;
  return old;
end $$;

create trigger vehicle_images_after_delete after delete on public.vehicle_images
  for each row execute function private.vehicle_images_after_delete();

-- ---------------------------------------------------------------- etiquetas NFC
create function private.nfc_tags_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.token <> old.token or new.organization_id <> old.organization_id) then
    raise exception 'tag_immutable' using errcode = 'P0001';
  end if;

  -- Só se vincula a um veículo publicado da própria empresa (a chave composta cobre a empresa).
  if new.vehicle_id is not null and (tg_op = 'INSERT' or new.vehicle_id is distinct from old.vehicle_id) then
    if not exists (select 1 from public.vehicles v where v.id = new.vehicle_id and v.organization_id = new.organization_id and v.is_published) then
      raise exception 'vehicle_not_published' using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'INSERT' or new.vehicle_id is distinct from old.vehicle_id then
    new.linked_at := case when new.vehicle_id is null then null else now() end;
  end if;
  return new;
end $$;

create trigger nfc_tags_guard before insert or update on public.nfc_tags
  for each row execute function private.nfc_tags_guard();

-- ---------------------------------------------------------------- membros
create function private.members_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_limit integer; v_count integer;
begin
  select o.user_limit into v_limit from public.organizations o where o.id = new.organization_id for update;
  select count(*) into v_count from public.organization_members m where m.organization_id = new.organization_id;
  if v_count >= v_limit then raise exception 'user_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;

create trigger members_before_insert before insert on public.organization_members
  for each row execute function private.members_before_insert();

-- Toda loja mantém pelo menos um administrador.
create function private.protect_last_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin' or new.organization_id <> old.organization_id) then
    if exists (select 1 from public.organizations o where o.id = old.organization_id)
       and not exists (
         select 1 from public.organization_members m
         where m.organization_id = old.organization_id and m.role = 'admin' and m.user_id <> old.user_id
       ) then
      raise exception 'last_admin' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create trigger members_protect_last_admin before update or delete on public.organization_members
  for each row execute function private.protect_last_admin();

-- ---------------------------------------------------------------- RPC: criar a loja (cadastro de empresa)
create function public.create_organization(p_name text, p_full_name text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_org uuid;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if exists (select 1 from public.organization_members m where m.user_id = v_uid) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;

  insert into public.profiles (id, full_name)
  values (v_uid, case when char_length(btrim(coalesce(p_full_name, ''))) >= 2 then left(btrim(p_full_name), 100) end)
  on conflict (id) do update
    set full_name = coalesce(excluded.full_name, public.profiles.full_name);

  insert into public.organizations (name) values (btrim(p_name)) returning id into v_org;
  insert into public.organization_members (organization_id, user_id, role) values (v_org, v_uid, 'admin');
  return v_org;
end $$;

-- ---------------------------------------------------------------- RPC: convites
create function public.invitation_preview(p_token text)
returns table (organization_name text, email text, role public.member_role)
language sql stable security definer set search_path = '' as $$
  select o.name, i.email, i.role
  from public.invitations i
  join public.organizations o on o.id = i.organization_id
  where i.token = p_token and i.accepted_at is null and i.expires_at > now()
$$;

create function public.accept_invitation(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_email text; v_inv public.invitations%rowtype;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_uid;

  select * into v_inv from public.invitations i where i.token = p_token for update;
  -- Mesma mensagem para inexistente, expirado ou já usado: não revela nada a quem testa tokens.
  if not found or v_inv.accepted_at is not null or v_inv.expires_at <= now() then
    raise exception 'invitation_invalid' using errcode = 'P0001';
  end if;
  if v_inv.email <> v_email then raise exception 'invitation_email_mismatch' using errcode = 'P0001'; end if;
  if exists (select 1 from public.organization_members m where m.user_id = v_uid) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_inv.organization_id, v_uid, v_inv.role);
  update public.invitations set accepted_at = now(), accepted_by = v_uid where id = v_inv.id;
  return v_inv.organization_id;
end $$;

-- ---------------------------------------------------------------- RPC: números do dashboard (RLS vale: security invoker)
create function public.dashboard_summary(p_org uuid, p_days integer default 30) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v_tz constant text := 'America/Sao_Paulo';
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_first date;
  v_since timestamptz;
  v_result jsonb;
begin
  if p_days not in (7, 30, 90) then raise exception 'invalid_period' using errcode = 'P0001'; end if;
  if not private.is_org_member(p_org) then raise exception 'forbidden' using errcode = '42501'; end if;
  v_first := v_today - (p_days - 1);
  v_since := v_first::timestamp at time zone v_tz;

  select jsonb_build_object(
    'vehicles', (
      select jsonb_build_object(
        'total', count(*),
        'available', count(*) filter (where status = 'available'),
        'reserved',  count(*) filter (where status = 'reserved'),
        'sold',      count(*) filter (where status = 'sold'),
        'published', count(*) filter (where is_published))
      from public.vehicles where organization_id = p_org),
    'tags', (
      select jsonb_build_object('total', count(*), 'linked', count(*) filter (where vehicle_id is not null))
      from public.nfc_tags where organization_id = p_org),
    'store_configured', (select whatsapp is not null from public.organizations where id = p_org),
    'views', (select count(*) from public.page_views where organization_id = p_org and event_type = 'view' and created_at >= v_since),
    'whatsapp_clicks', (select count(*) from public.page_views where organization_id = p_org and event_type = 'whatsapp_click' and created_at >= v_since),
    'contacts', (select count(*) from public.leads where organization_id = p_org and created_at >= v_since),
    'origins', (
      select jsonb_build_object(
        'nfc',    count(*) filter (where origin = 'nfc'),
        'qr',     count(*) filter (where origin = 'qr'),
        'direct', count(*) filter (where origin = 'direct'))
      from public.page_views where organization_id = p_org and event_type = 'view' and created_at >= v_since),
    'series', (
      select coalesce(jsonb_agg(jsonb_build_object('date', d.day, 'views', coalesce(pv.n, 0), 'contacts', coalesce(ld.n, 0)) order by d.day), '[]'::jsonb)
      from generate_series(v_first::timestamp, v_today::timestamp, interval '1 day') as g(ts)
      cross join lateral (select g.ts::date as day) d
      left join (
        select (created_at at time zone v_tz)::date as day, count(*) as n
        from public.page_views
        where organization_id = p_org and event_type = 'view' and created_at >= v_since group by 1
      ) pv on pv.day = d.day
      left join (
        select (created_at at time zone v_tz)::date as day, count(*) as n
        from public.leads
        where organization_id = p_org and created_at >= v_since group by 1
      ) ld on ld.day = d.day),
    'top_vehicles', (
      select coalesce(jsonb_agg(t order by t.views desc, t.title), '[]'::jsonb)
      from (
        select v.slug, concat_ws(' ', v.brand, v.model, v.model_year::text) as title, count(*) as views
        from public.page_views pv
        join public.vehicles v on v.id = pv.vehicle_id
        where pv.organization_id = p_org and pv.event_type = 'view' and pv.created_at >= v_since
        group by v.slug, v.brand, v.model, v.model_year
        order by count(*) desc limit 5) t),
    'recent', (
      select coalesce(jsonb_agg(r order by r.at desc), '[]'::jsonb)
      from (
        select x.kind, x.at, x.title
        from (
          select case pv.event_type when 'view' then 'view' else 'whatsapp' end as kind, pv.created_at as at,
                 nullif(concat_ws(' ', v.brand, v.model, v.model_year::text), '') as title
          from public.page_views pv left join public.vehicles v on v.id = pv.vehicle_id
          where pv.organization_id = p_org
          union all
          select 'lead', l.created_at, nullif(concat_ws(' ', v.brand, v.model, v.model_year::text), '')
          from public.leads l left join public.vehicles v on v.id = l.vehicle_id
          where l.organization_id = p_org
        ) x
        order by x.at desc limit 8) r)
  ) into v_result;
  return v_result;
end $$;
