-- =====================================================================================
-- Apex Showroom, Fase 6, migration 7: métricas de acesso e recebimento de contatos
-- Rode DEPOIS das seis migrations anteriores.
-- Privacidade (LGPD): nenhum IP é guardado; só um identificador anônimo que muda todo dia.
-- =====================================================================================

create index if not exists page_views_visitor_idx on public.page_views (visitor_hash, created_at) where visitor_hash is not null;
create index if not exists leads_phone_idx on public.leads (vehicle_id, phone, created_at);

-- ---------------------------------------------------------------- registrar abertura da página e clique no WhatsApp
-- Chamada pelo servidor depois que a página abre de verdade. Devolve true se registrou.
create function public.track_event(
  p_slug text, p_event public.view_event, p_origin public.access_origin, p_token text, p_visitor text
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v public.vehicles%rowtype; v_tag uuid; v_origin public.access_origin;
begin
  if p_slug is null or char_length(p_slug) > 100 then return false; end if;
  if p_visitor is null or p_visitor !~ '^[0-9a-f]{16}$' then return false; end if;

  select * into v from public.vehicles where slug = p_slug and is_published;
  if not found then return false; end if;

  -- A própria equipe da loja (logada) abrindo a página não conta como visita de cliente.
  if private.is_org_member(v.organization_id) then return false; end if;

  -- No máximo 60 eventos por minuto por visitante (barra enxurradas).
  if (select count(*) from public.page_views x where x.visitor_hash = p_visitor and x.created_at > now() - interval '1 minute') >= 60 then
    return false;
  end if;

  -- Mesmo visitante: 1 abertura por veículo a cada 30 minutos e 1 clique no WhatsApp por minuto.
  if p_event = 'view' and exists (
       select 1 from public.page_views x where x.vehicle_id = v.id and x.visitor_hash = p_visitor and x.event_type = 'view' and x.created_at > now() - interval '30 minutes') then
    return false;
  end if;
  if p_event = 'whatsapp_click' and exists (
       select 1 from public.page_views x where x.vehicle_id = v.id and x.visitor_hash = p_visitor and x.event_type = 'whatsapp_click' and x.created_at > now() - interval '1 minute') then
    return false;
  end if;

  -- NFC/QR só valem se a etiqueta existir e for desta loja; senão vira "link direto".
  if p_token is not null and p_token ~ '^[0-9a-f]{16}$' then
    select t.id into v_tag from public.nfc_tags t where t.token = p_token and t.organization_id = v.organization_id;
  end if;
  v_origin := case when p_origin <> 'direct' and v_tag is null then 'direct'::public.access_origin else p_origin end;

  insert into public.page_views (organization_id, vehicle_id, tag_id, event_type, origin, visitor_hash)
  values (v.organization_id, v.id, v_tag, p_event, v_origin, p_visitor);
  return true;
end $$;

-- ---------------------------------------------------------------- receber um contato (solicitar informações ou agendar visita)
-- Devolve 'ok' ou um código: consent_required, invalid_name, invalid_phone, invalid_date, invalid_period,
-- invalid_request, unavailable, rate_limited. Nenhuma tabela é aberta ao visitante: só esta função grava.
create function public.submit_lead(
  p_slug text, p_type public.lead_request_type, p_name text, p_phone text, p_date date,
  p_period public.visit_period, p_origin public.access_origin, p_consent boolean, p_visitor text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v public.vehicles%rowtype; v_name text := btrim(coalesce(p_name, '')); v_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_consent is not true then return 'consent_required'; end if;
  if p_visitor is null or p_visitor !~ '^[0-9a-f]{16}$' then return 'invalid_request'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then return 'invalid_name'; end if;
  if char_length(v_digits) in (10, 11) then v_digits := '55' || v_digits; end if;
  if v_digits !~ '^[0-9]{12,13}$' then return 'invalid_phone'; end if;

  select * into v from public.vehicles where slug = p_slug and is_published and status <> 'sold';
  if not found then return 'unavailable'; end if;

  if p_type in ('visit', 'test_drive') then
    if p_date is null or p_date < v_today or p_date > v_today + 90 then return 'invalid_date'; end if;
    if p_period is null then return 'invalid_period'; end if;
  else
    p_date := null; p_period := null;
  end if;

  -- Contato repetido (mesmo telefone e veículo em 10 minutos) é aceito sem duplicar.
  if exists (select 1 from public.leads l where l.vehicle_id = v.id and l.phone = v_digits and l.created_at > now() - interval '10 minutes') then
    return 'ok';
  end if;
  -- No máximo 3 contatos por visitante por hora.
  if (select count(*) from public.leads l where l.visitor_hash = p_visitor and l.created_at > now() - interval '1 hour') >= 3 then
    return 'rate_limited';
  end if;

  insert into public.leads (organization_id, vehicle_id, request_type, name, phone, preferred_date, preferred_period, origin, consent_at, visitor_hash)
  values (v.organization_id, v.id, p_type, v_name, v_digits, p_date, p_period, p_origin, now(), p_visitor);
  return 'ok';
end $$;

revoke execute on function public.track_event(text, public.view_event, public.access_origin, text, text) from public;
revoke execute on function public.submit_lead(text, public.lead_request_type, text, text, date, public.visit_period, public.access_origin, boolean, text) from public;
grant execute on function public.track_event(text, public.view_event, public.access_origin, text, text) to anon, authenticated;
grant execute on function public.submit_lead(text, public.lead_request_type, text, text, date, public.visit_period, public.access_origin, boolean, text) to anon, authenticated;
