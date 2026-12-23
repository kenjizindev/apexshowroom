-- =====================================================================================
-- Apex Showroom, Fase 2, migration 1 de 3: esquema principal
-- Rode as três migrations em ordem (SQL Editor do Supabase ou `supabase db push`).
-- =====================================================================================

-- Schema "private": funções auxiliares que NÃO ficam expostas pela API REST.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tipos
create type public.member_role         as enum ('admin', 'staff');
create type public.plan_id             as enum ('teste');
create type public.subscription_status as enum ('trial', 'active', 'past_due', 'canceled');
create type public.vehicle_status      as enum ('available', 'reserved', 'sold');
create type public.lead_request_type   as enum ('info', 'visit', 'test_drive');
create type public.visit_period        as enum ('morning', 'afternoon');
create type public.access_origin       as enum ('nfc', 'qr', 'direct');
create type public.view_event          as enum ('view', 'whatsapp_click');

-- ---------------------------------------------------------------- utilitário: updated_at
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- organizations (as lojas)
create table public.organizations (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null check (char_length(btrim(name)) between 2 and 80),
  -- Preparação comercial (sem cobrança no MVP): plano, status e limites por empresa.
  plan                public.plan_id not null default 'teste',
  subscription_status public.subscription_status not null default 'trial',
  vehicle_limit       integer not null default 10 check (vehicle_limit >= 0),
  user_limit          integer not null default 3  check (user_limit >= 1),
  -- Identidade da loja usada nas páginas públicas.
  logo_path           text check (logo_path is null or char_length(logo_path) <= 500),
  brand_color         text not null default '#cdb88b' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  phone               text check (phone is null or phone ~ '^[0-9]{10,13}$'),
  whatsapp            text check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$'),
  address             text check (address is null or char_length(address) <= 300),
  instagram           text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  description         text check (description is null or char_length(description) <= 1000),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger organizations_updated_at before update on public.organizations
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- profiles (1 por usuário do Auth)
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text check (full_name is null or char_length(btrim(full_name)) between 2 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- organization_members
create table public.organization_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  role            public.member_role not null default 'staff',
  created_at      timestamptz not null default now(),
  primary key (organization_id, user_id)
);
create index organization_members_user_idx on public.organization_members (user_id);

-- ---------------------------------------------------------------- vehicles
create table public.vehicles (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  created_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  -- Endereço público /v/<slug>: gerado automaticamente e imutável.
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  status           public.vehicle_status not null default 'available',
  is_published     boolean not null default false,
  published_at     timestamptz,
  sold_at          timestamptz,
  -- Identificação (só marca, modelo e ano do modelo são obrigatórios).
  brand            text not null check (char_length(btrim(brand)) between 1 and 60),
  model            text not null check (char_length(btrim(model)) between 1 and 80),
  version          text check (version is null or char_length(version) <= 100),
  manufacture_year smallint check (manufacture_year between 1900 and 2100),
  model_year       smallint not null check (model_year between 1900 and 2100),
  mileage_km       integer check (mileage_km >= 0),
  color            text check (color is null or char_length(color) <= 40),
  fuel             text check (fuel is null or char_length(fuel) <= 40),
  transmission     text check (transmission is null or char_length(transmission) <= 40),
  category         text check (category is null or char_length(category) <= 40),
  price            numeric(12,2) check (price >= 0),
  show_price       boolean not null default true,
  -- Ficha técnica (nada é preenchido automaticamente; vazio aparece como "não informado").
  engine           text check (engine is null or char_length(engine) <= 100),
  power_hp         integer check (power_hp >= 0),
  torque_kgfm      numeric(6,1) check (torque_kgfm >= 0),
  acceleration_0_100 numeric(4,1) check (acceleration_0_100 >= 0),
  drivetrain       text check (drivetrain is null or char_length(drivetrain) <= 40),
  cylinders        smallint check (cylinders between 1 and 16),
  displacement_cc  integer check (displacement_cc >= 0),
  other_details    text check (other_details is null or char_length(other_details) <= 2000),
  -- Comercial
  description      text check (description is null or char_length(description) <= 5000),
  highlights       text[] not null default '{}' check (cardinality(highlights) <= 12),
  internal_notes   text check (internal_notes is null or char_length(internal_notes) <= 2000),
  hidden_fields    text[] not null default '{}',
  accent_color     text check (accent_color is null or accent_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (id, organization_id)
);
create index vehicles_org_status_idx on public.vehicles (organization_id, status);
create index vehicles_org_created_idx on public.vehicles (organization_id, created_at desc);
create trigger vehicles_updated_at before update on public.vehicles
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------- vehicle_images
create table public.vehicle_images (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  vehicle_id      uuid not null,
  storage_path    text not null check (char_length(storage_path) between 1 and 500),
  position        integer not null default 0 check (position >= 0),
  is_cover        boolean not null default false,
  created_at      timestamptz not null default now(),
  -- A chave composta garante que a foto pertence à MESMA empresa do veículo.
  foreign key (vehicle_id, organization_id) references public.vehicles (id, organization_id) on delete cascade
);
create index vehicle_images_vehicle_idx on public.vehicle_images (vehicle_id, position);
create unique index vehicle_images_one_cover_idx on public.vehicle_images (vehicle_id) where is_cover;

-- ---------------------------------------------------------------- nfc_tags
create table public.nfc_tags (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- Token da URL curta /t/<token>: 16 caracteres aleatórios (64 bits), nunca muda.
  token           text not null unique default substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 16),
  label           text check (label is null or char_length(label) <= 80),
  vehicle_id      uuid,
  linked_at       timestamptz,
  created_at      timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (vehicle_id, organization_id) references public.vehicles (id, organization_id) on delete set null (vehicle_id)
);
create index nfc_tags_org_idx on public.nfc_tags (organization_id);
create index nfc_tags_vehicle_idx on public.nfc_tags (vehicle_id) where vehicle_id is not null;

-- ---------------------------------------------------------------- leads (LGPD: só o necessário)
create table public.leads (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  vehicle_id      uuid,
  request_type    public.lead_request_type not null,
  name            text not null check (char_length(btrim(name)) between 2 and 100),
  phone           text not null check (phone ~ '^[0-9]{10,15}$'),
  preferred_date  date,
  preferred_period public.visit_period,
  origin          public.access_origin not null default 'direct',
  consent_at      timestamptz not null,
  visitor_hash    text,
  created_at      timestamptz not null default now(),
  foreign key (vehicle_id, organization_id) references public.vehicles (id, organization_id) on delete set null (vehicle_id)
);
create index leads_org_created_idx on public.leads (organization_id, created_at desc);
create index leads_visitor_idx on public.leads (visitor_hash, created_at) where visitor_hash is not null;

-- ---------------------------------------------------------------- page_views (sem IP, sem cookies)
create table public.page_views (
  id              bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  vehicle_id      uuid,
  tag_id          uuid,
  event_type      public.view_event not null default 'view',
  origin          public.access_origin not null default 'direct',
  visitor_hash    text,
  created_at      timestamptz not null default now(),
  foreign key (vehicle_id, organization_id) references public.vehicles (id, organization_id) on delete set null (vehicle_id),
  foreign key (tag_id, organization_id) references public.nfc_tags (id, organization_id) on delete set null (tag_id)
);
create index page_views_org_created_idx on public.page_views (organization_id, created_at desc);
create index page_views_vehicle_created_idx on public.page_views (vehicle_id, created_at desc) where vehicle_id is not null;

-- ---------------------------------------------------------------- invitations (convite de funcionário)
create table public.invitations (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email           text not null check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  role            public.member_role not null default 'staff',
  token           text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by      uuid references public.profiles (id) on delete set null default auth.uid(),
  expires_at      timestamptz not null default now() + interval '7 days',
  accepted_at     timestamptz,
  accepted_by     uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);
create unique index invitations_one_pending_idx on public.invitations (organization_id, email) where accepted_at is null;
create index invitations_org_idx on public.invitations (organization_id);
