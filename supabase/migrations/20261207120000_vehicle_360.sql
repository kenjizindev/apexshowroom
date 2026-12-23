-- Fotos para a visualização 360 graus, separadas da galeria convencional.
create table public.vehicle_360_frames (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  vehicle_id uuid not null,
  storage_path text not null unique,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  foreign key (vehicle_id, organization_id) references public.vehicles(id, organization_id) on delete cascade
);

create index vehicle_360_frames_vehicle_idx on public.vehicle_360_frames(vehicle_id, position);
alter table public.vehicle_360_frames enable row level security;
revoke all on public.vehicle_360_frames from anon, authenticated;
grant select, insert, update, delete on public.vehicle_360_frames to authenticated;
create policy vehicle_360_frames_member on public.vehicle_360_frames for all to authenticated
  using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vehicle-360', 'vehicle-360', true, 3145728, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public=true, file_size_limit=3145728,
  allowed_mime_types=array['image/webp','image/jpeg','image/png'];

create policy vehicle_360_storage_read on storage.objects for select to authenticated
  using (bucket_id='vehicle-360' and private.can_access_media(name));
create policy vehicle_360_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id='vehicle-360' and private.can_access_media(name));
create policy vehicle_360_storage_delete on storage.objects for delete to authenticated
  using (bucket_id='vehicle-360' and private.can_access_media(name));

create or replace function public.get_public_vehicle(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.vehicles%rowtype; o public.organizations%rowtype;
begin
  if p_slug is null or char_length(p_slug) > 100 then return null; end if;
  select * into v from public.vehicles where slug=p_slug;
  if not found then return null; end if;
  if not v.is_published and not private.is_org_member(v.organization_id) then return null; end if;
  select * into o from public.organizations where id=v.organization_id;
  return jsonb_build_object(
    'preview', not v.is_published, 'slug',v.slug,'status',v.status,'brand',v.brand,'model',v.model,
    'version',v.version,'model_year',v.model_year,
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
    'description',v.description,'highlights',to_jsonb(v.highlights),
    'accent_color',coalesce(v.accent_color,o.brand_color),'updated_at',v.updated_at,
    'images',(select coalesce(jsonb_agg(jsonb_build_object('path',i.storage_path,'cover',i.is_cover) order by i.position,i.created_at),'[]'::jsonb) from public.vehicle_images i where i.vehicle_id=v.id),
    'frames_360',(select coalesce(jsonb_agg(f.storage_path order by f.position),'[]'::jsonb) from public.vehicle_360_frames f where f.vehicle_id=v.id),
    'store',jsonb_build_object('name',o.name,'logo_path',o.logo_path,'phone',o.phone,'whatsapp',o.whatsapp,'address',o.address,'instagram',o.instagram,'description',o.description)
  );
end $$;

revoke execute on function public.get_public_vehicle(text) from public;
grant execute on function public.get_public_vehicle(text) to anon, authenticated;
