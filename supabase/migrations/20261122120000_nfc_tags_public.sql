-- =====================================================================================
-- Apex Showroom, Fase 5, migration 6: resolução pública da etiqueta e limite por loja
-- Rode DEPOIS das cinco migrations anteriores.
-- =====================================================================================

-- Endereço /t/<token>: descobre para onde a etiqueta leva. Devolve só o necessário:
--   linked  -> o endereço (slug) do veículo publicado ao qual a etiqueta está ligada
--   free    -> etiqueta sem veículo (ou com veículo ainda em rascunho): dados de contato da loja
--   nulo    -> etiqueta inexistente
create function public.resolve_tag(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare t public.nfc_tags%rowtype; v public.vehicles%rowtype; o public.organizations%rowtype;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{16}$' then return null; end if;
  select * into t from public.nfc_tags where token = p_token;
  if not found then return null; end if;

  if t.vehicle_id is not null then
    select * into v from public.vehicles where id = t.vehicle_id and is_published;
    if found then return jsonb_build_object('state', 'linked', 'slug', v.slug); end if;
  end if;

  select * into o from public.organizations where id = t.organization_id;
  return jsonb_build_object(
    'state', 'free',
    'store', jsonb_build_object('name', o.name, 'logo_path', o.logo_path, 'phone', o.phone,
                                'whatsapp', o.whatsapp, 'address', o.address, 'instagram', o.instagram));
end $$;

revoke execute on function public.resolve_tag(text) from public;
grant execute on function public.resolve_tag(text) to anon, authenticated;

-- No máximo 200 etiquetas por loja (evita criação em massa por engano ou abuso).
create function private.nfc_tags_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.organizations o where o.id = new.organization_id for update;
  if (select count(*) from public.nfc_tags t where t.organization_id = new.organization_id) >= 200 then
    raise exception 'tag_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger nfc_tags_limit before insert on public.nfc_tags
  for each row execute function private.nfc_tags_limit();
