-- Giro 360° com fotos reais.
-- 1) A página pública volta a receber os quadros (a migration dos modelos 3D tinha deixado `frames_360` de fora).
-- 2) Troca do giro inteiro de uma vez: o cliente nunca vê metade das fotos antigas e metade das novas.

-- Quadros enviados antes da captura guiada não foram conferidos como giro: continuam guardados, mas não vão ao cliente.
alter table public.vehicle_360_frames add column approved boolean not null default false;

create function public.replace_vehicle_360(p_vehicle uuid, p_paths text[]) returns text[]
language plpgsql security invoker set search_path = '' as $$
declare v_org uuid; v_count integer := coalesce(array_length(p_paths, 1), 0); v_old text[];
begin
  -- O RLS decide se o usuário enxerga o veículo; o bloqueio evita duas trocas ao mesmo tempo.
  select organization_id into v_org from public.vehicles where id = p_vehicle for update;
  if not found then raise exception 'vehicle_not_found' using errcode = 'P0002'; end if;
  if v_count <> 0 and (v_count < 8 or v_count > 36) then raise exception 'vehicle_360_invalid_count' using errcode = 'P0001'; end if;
  if exists (
    select 1 from unnest(p_paths) p
    where p is null or p not like v_org::text || '/vehicles/' || p_vehicle::text || '/%'
  ) then raise exception 'vehicle_360_invalid_path' using errcode = 'P0001'; end if;

  select coalesce(array_agg(storage_path), '{}') into v_old from public.vehicle_360_frames where vehicle_id = p_vehicle;
  delete from public.vehicle_360_frames where vehicle_id = p_vehicle;
  insert into public.vehicle_360_frames (organization_id, vehicle_id, storage_path, position, approved)
  select v_org, p_vehicle, p, (i - 1)::integer, true from unnest(p_paths) with ordinality as x(p, i) order by i;
  -- Devolve os arquivos que saíram, para o app apagar do Storage.
  return array(select o from unnest(v_old) o where not o = any(coalesce(p_paths, '{}')));
end $$;
revoke execute on function public.replace_vehicle_360(uuid, text[]) from public, anon;
grant execute on function public.replace_vehicle_360(uuid, text[]) to authenticated;

create or replace function public.get_public_vehicle(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.vehicles%rowtype; o public.organizations%rowtype;
begin
  if p_slug is null or char_length(p_slug)>100 then return null; end if;
  select * into v from public.vehicles where slug=p_slug;
  if not found then return null; end if;
  if not v.is_published and not private.is_org_member(v.organization_id) then return null; end if;
  select * into o from public.organizations where id=v.organization_id;
  return jsonb_build_object(
    'preview',not v.is_published,'slug',v.slug,'status',v.status,'brand',v.brand,'model',v.model,'version',v.version,
    'model_year',v.model_year,
    'manufacture_year',case when 'manufacture_year'=any(v.hidden_fields) then null else v.manufacture_year end,
    'mileage_km',case when 'mileage_km'=any(v.hidden_fields) then null else v.mileage_km end,
    'color',case when 'color'=any(v.hidden_fields) then null else v.color end,
    'fuel',case when 'fuel'=any(v.hidden_fields) then null else v.fuel end,
    'transmission',case when 'transmission'=any(v.hidden_fields) then null else v.transmission end,
    'category',case when 'category'=any(v.hidden_fields) then null else v.category end,
    'engine',case when 'engine'=any(v.hidden_fields) then null else v.engine end,
    'power_hp',case when 'power_hp'=any(v.hidden_fields) then null else v.power_hp end,
    'torque_kgfm',case when 'torque_kgfm'=any(v.hidden_fields) then null else v.torque_kgfm end,
    'acceleration_0_100',case when 'acceleration_0_100'=any(v.hidden_fields) then null else v.acceleration_0_100 end,
    'drivetrain',case when 'drivetrain'=any(v.hidden_fields) then null else v.drivetrain end,
    'cylinders',case when 'cylinders'=any(v.hidden_fields) then null else v.cylinders end,
    'displacement_cc',case when 'displacement_cc'=any(v.hidden_fields) then null else v.displacement_cc end,
    'price',case when v.show_price then v.price end,'other_details',v.other_details,
    'description',v.description,'highlights',to_jsonb(v.highlights),'accent_color',coalesce(v.accent_color,o.brand_color),
    'updated_at',v.updated_at,
    'images',(select coalesce(jsonb_agg(jsonb_build_object('path',i.storage_path,'cover',i.is_cover) order by i.position,i.created_at),'[]'::jsonb) from public.vehicle_images i where i.vehicle_id=v.id),
    'frames_360',(select coalesce(jsonb_agg(f.storage_path order by f.position),'[]'::jsonb) from public.vehicle_360_frames f where f.vehicle_id=v.id and f.approved),
    'models_3d',(select jsonb_build_object('exterior',m.exterior_path,'interior',m.interior_path) from public.vehicle_models_3d m where m.vehicle_id=v.id),
    'store',jsonb_build_object('name',o.name,'logo_path',o.logo_path,'phone',o.phone,'whatsapp',o.whatsapp,'address',o.address,'instagram',o.instagram,'description',o.description)
  );
end $$;
revoke execute on function public.get_public_vehicle(text) from public;
grant execute on function public.get_public_vehicle(text) to anon,authenticated;
