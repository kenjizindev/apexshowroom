-- =====================================================================================
-- Apex Showroom, Fase 4, migration 5: leitura pública segura do showroom
-- Rode DEPOIS das quatro migrations anteriores.
-- =====================================================================================

-- A página pública NUNCA lê as tabelas direto: passa por esta função, que devolve só os campos
-- públicos, já sem os dados que a loja escondeu e sem o preço quando ele está oculto.
-- Quem é da loja também enxerga o veículo em rascunho (pré-visualização); visitante, só o publicado.
create function public.get_public_vehicle(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v public.vehicles%rowtype; o public.organizations%rowtype;
begin
  if p_slug is null or char_length(p_slug) > 100 then return null; end if;
  select * into v from public.vehicles where slug = p_slug;
  if not found then return null; end if;
  if not v.is_published and not private.is_org_member(v.organization_id) then return null; end if;
  select * into o from public.organizations where id = v.organization_id;

  return jsonb_build_object(
    'preview', not v.is_published,
    'slug', v.slug,
    'status', v.status,
    'brand', v.brand,
    'model', v.model,
    'version', v.version,
    'model_year', v.model_year,
    'manufacture_year', case when 'manufacture_year' = any (v.hidden_fields) then null else v.manufacture_year end,
    'mileage_km',       case when 'mileage_km'       = any (v.hidden_fields) then null else v.mileage_km end,
    'color',            case when 'color'            = any (v.hidden_fields) then null else v.color end,
    'fuel',             case when 'fuel'             = any (v.hidden_fields) then null else v.fuel end,
    'transmission',     case when 'transmission'     = any (v.hidden_fields) then null else v.transmission end,
    'category',         case when 'category'         = any (v.hidden_fields) then null else v.category end,
    'engine',           case when 'engine'           = any (v.hidden_fields) then null else v.engine end,
    'power_hp',         case when 'power_hp'         = any (v.hidden_fields) then null else v.power_hp end,
    'torque_kgfm',      case when 'torque_kgfm'      = any (v.hidden_fields) then null else v.torque_kgfm end,
    'acceleration_0_100', case when 'acceleration_0_100' = any (v.hidden_fields) then null else v.acceleration_0_100 end,
    'drivetrain',       case when 'drivetrain'       = any (v.hidden_fields) then null else v.drivetrain end,
    'cylinders',        case when 'cylinders'        = any (v.hidden_fields) then null else v.cylinders end,
    'displacement_cc',  case when 'displacement_cc'  = any (v.hidden_fields) then null else v.displacement_cc end,
    'price', case when v.show_price then v.price end,
    'other_details', v.other_details,
    'description', v.description,
    'highlights', to_jsonb(v.highlights),
    'accent_color', coalesce(v.accent_color, o.brand_color),
    'updated_at', v.updated_at,
    'images', (
      select coalesce(jsonb_agg(jsonb_build_object('path', i.storage_path, 'cover', i.is_cover) order by i.position, i.created_at), '[]'::jsonb)
      from public.vehicle_images i where i.vehicle_id = v.id),
    'store', jsonb_build_object(
      'name', o.name, 'logo_path', o.logo_path, 'phone', o.phone, 'whatsapp', o.whatsapp,
      'address', o.address, 'instagram', o.instagram, 'description', o.description)
  );
end $$;

-- Lista dos endereços publicados (para o sitemap).
create function public.public_vehicle_slugs() returns table (slug text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select v.slug, v.updated_at from public.vehicles v where v.is_published order by v.updated_at desc limit 5000
$$;

revoke execute on function public.get_public_vehicle(text), public.public_vehicle_slugs() from public;
grant execute on function public.get_public_vehicle(text), public.public_vehicle_slugs() to anon, authenticated;
