-- Raise the vehicle cap to 50 for existing and newly created organizations.
alter table public.organizations
  alter column vehicle_limit set default 50;

update public.organizations
set vehicle_limit = 50
where vehicle_limit < 50;
