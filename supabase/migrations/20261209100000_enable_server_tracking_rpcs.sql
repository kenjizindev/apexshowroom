-- Stage 1: grant the server-only RPC before deploying code that calls it.
-- Stage 2 revokes browser access after the new code is live, avoiding downtime during rollout.

create function public.track_event(
  p_slug text, p_event public.view_event, p_origin public.access_origin, p_token text, p_visitor text, p_actor uuid
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v public.vehicles%rowtype; v_tag uuid; v_origin public.access_origin;
begin
  if p_slug is null or char_length(p_slug) > 100 then return false; end if;
  if p_visitor is null or p_visitor !~ '^[0-9a-f]{16}$' then return false; end if;
  select * into v from public.vehicles where slug = p_slug and is_published;
  if not found then return false; end if;

  -- The actor comes only from the authenticated server session, never from browser JSON.
  if p_actor is not null and exists (
    select 1 from public.organization_members m where m.organization_id = v.organization_id and m.user_id = p_actor
  ) then return false; end if;

  if (select count(*) from public.page_views x where x.visitor_hash = p_visitor and x.created_at > now() - interval '1 minute') >= 60 then
    return false;
  end if;
  if p_event = 'view' and exists (
    select 1 from public.page_views x where x.vehicle_id = v.id and x.visitor_hash = p_visitor and x.event_type = 'view' and x.created_at > now() - interval '30 minutes'
  ) then return false; end if;
  if p_event = 'whatsapp_click' and exists (
    select 1 from public.page_views x where x.vehicle_id = v.id and x.visitor_hash = p_visitor and x.event_type = 'whatsapp_click' and x.created_at > now() - interval '1 minute'
  ) then return false; end if;

  if p_token is not null and p_token ~ '^[0-9a-f]{16}$' then
    select t.id into v_tag from public.nfc_tags t where t.token = p_token and t.organization_id = v.organization_id;
  end if;
  v_origin := case when p_origin <> 'direct' and v_tag is null then 'direct'::public.access_origin else p_origin end;
  insert into public.page_views (organization_id, vehicle_id, tag_id, event_type, origin, visitor_hash)
  values (v.organization_id, v.id, v_tag, p_event, v_origin, p_visitor);
  return true;
end $$;

revoke all on function public.track_event(text, public.view_event, public.access_origin, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.track_event(text, public.view_event, public.access_origin, text, text, uuid) to service_role;
grant execute on function public.submit_lead(text, public.lead_request_type, text, text, date, public.visit_period, public.access_origin, boolean, text) to service_role;

-- Enforce object ownership in Storage itself, including direct authenticated Storage API requests.
create or replace function private.can_access_media(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_org text := split_part(p_name, '/', 1); v_kind text := split_part(p_name, '/', 2); v_vehicle text := split_part(p_name, '/', 3);
begin
  if v_org !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  if not private.is_org_member(v_org::uuid) then return false; end if;
  if v_kind = 'logo' then
    return array_length(string_to_array(p_name, '/'), 1) = 3;
  end if;
  if v_kind = 'vehicles'
     and array_length(string_to_array(p_name, '/'), 1) = 4
     and v_vehicle ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return exists (select 1 from public.vehicles v where v.id = v_vehicle::uuid and v.organization_id = v_org::uuid);
  end if;
  return false;
end $$;
revoke execute on function private.can_access_media(text) from public, anon, authenticated;
grant execute on function private.can_access_media(text) to authenticated;

-- Keep the 36-frame cap atomic even when clients bypass the application route or upload in parallel.
create or replace function private.enforce_vehicle_360_frame_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  perform 1 from public.vehicles v where v.id = new.vehicle_id and v.organization_id = new.organization_id for update;
  if not found then raise exception 'vehicle_not_found' using errcode = 'P0002'; end if;
  select count(*) into v_count from public.vehicle_360_frames f where f.vehicle_id = new.vehicle_id;
  if v_count >= 36 then raise exception 'vehicle_360_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger vehicle_360_frame_limit_before_insert
  before insert on public.vehicle_360_frames
  for each row execute function private.enforce_vehicle_360_frame_limit();
