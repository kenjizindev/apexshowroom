-- =====================================================================================
-- Apex Showroom, Fase 2, migration 3 de 3: RLS e permissões
-- Regra geral: nada é público. Cada tabela só devolve linhas da(s) empresa(s) do usuário logado.
-- Inserções públicas (leads e visualizações) chegam na Fase 4 e 6 por funções próprias e validadas.
-- =====================================================================================

alter table public.organizations        enable row level security;
alter table public.profiles             enable row level security;
alter table public.organization_members enable row level security;
alter table public.vehicles             enable row level security;
alter table public.vehicle_images       enable row level security;
alter table public.nfc_tags             enable row level security;
alter table public.leads                enable row level security;
alter table public.page_views           enable row level security;
alter table public.invitations          enable row level security;

-- ---------------------------------------------------------------- permissões de tabela e coluna
-- Começa do zero (não depende dos privilégios padrão do projeto) e libera só o necessário.
revoke all on public.organizations, public.profiles, public.organization_members, public.vehicles,
              public.vehicle_images, public.nfc_tags, public.leads, public.page_views, public.invitations
  from anon, authenticated;

grant select on public.organizations, public.profiles, public.organization_members, public.vehicles,
                public.vehicle_images, public.nfc_tags, public.leads, public.page_views, public.invitations
  to authenticated;

-- Plano, status da assinatura e limites NÃO são editáveis pelo usuário.
grant update (name, logo_path, brand_color, phone, whatsapp, address, instagram, description)
  on public.organizations to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant update (role) on public.organization_members to authenticated;
grant delete on public.organization_members to authenticated;

-- Slug, datas de publicação/venda e autor são controlados pelo banco.
grant insert (organization_id, status, is_published, brand, model, version, manufacture_year, model_year,
              mileage_km, color, fuel, transmission, category, price, show_price, engine, power_hp,
              torque_kgfm, acceleration_0_100, drivetrain, cylinders, displacement_cc, other_details,
              description, highlights, internal_notes, hidden_fields, accent_color)
  on public.vehicles to authenticated;
grant update (status, is_published, brand, model, version, manufacture_year, model_year,
              mileage_km, color, fuel, transmission, category, price, show_price, engine, power_hp,
              torque_kgfm, acceleration_0_100, drivetrain, cylinders, displacement_cc, other_details,
              description, highlights, internal_notes, hidden_fields, accent_color)
  on public.vehicles to authenticated;
grant delete on public.vehicles to authenticated;

grant insert (organization_id, vehicle_id, storage_path, position, is_cover) on public.vehicle_images to authenticated;
grant update (position, is_cover) on public.vehicle_images to authenticated;
grant delete on public.vehicle_images to authenticated;

-- O token da etiqueta é gerado pelo banco e nunca muda.
grant insert (organization_id, label) on public.nfc_tags to authenticated;
grant update (label, vehicle_id) on public.nfc_tags to authenticated;
grant delete on public.nfc_tags to authenticated;

grant delete on public.leads to authenticated;

grant insert (organization_id, email, role) on public.invitations to authenticated;
grant delete on public.invitations to authenticated;

-- ---------------------------------------------------------------- funções: ninguém executa por padrão
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_org_member(uuid), private.is_org_admin(uuid), private.shares_org_with(uuid)
  to authenticated;

revoke execute on function public.create_organization(text, text) from public, anon;
revoke execute on function public.accept_invitation(text)         from public, anon;
revoke execute on function public.dashboard_summary(uuid, integer) from public, anon;
revoke execute on function public.invitation_preview(text)        from public;
grant execute on function public.create_organization(text, text) to authenticated;
grant execute on function public.accept_invitation(text)         to authenticated;
grant execute on function public.dashboard_summary(uuid, integer) to authenticated;
grant execute on function public.invitation_preview(text)        to anon, authenticated;

-- ---------------------------------------------------------------- políticas
-- organizations: membros leem; só administradores editam (e só as colunas liberadas acima).
create policy organizations_select on public.organizations for select to authenticated
  using (private.is_org_member(id));
create policy organizations_update on public.organizations for update to authenticated
  using (private.is_org_admin(id)) with check (private.is_org_admin(id));

-- profiles: cada um vê o próprio e o dos colegas da mesma loja; edita só o próprio.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_org_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- organization_members: membros veem a equipe; admin muda papéis e remove; qualquer um pode sair.
create policy members_select on public.organization_members for select to authenticated
  using (private.is_org_member(organization_id));
create policy members_update on public.organization_members for update to authenticated
  using (private.is_org_admin(organization_id)) with check (private.is_org_admin(organization_id));
create policy members_delete on public.organization_members for delete to authenticated
  using (private.is_org_admin(organization_id) or user_id = (select auth.uid()));

-- vehicles: administrador e funcionário leem, criam e editam; só administrador exclui.
create policy vehicles_select on public.vehicles for select to authenticated
  using (private.is_org_member(organization_id));
create policy vehicles_insert on public.vehicles for insert to authenticated
  with check (private.is_org_member(organization_id));
create policy vehicles_update on public.vehicles for update to authenticated
  using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));
create policy vehicles_delete on public.vehicles for delete to authenticated
  using (private.is_org_admin(organization_id));

-- vehicle_images
create policy images_select on public.vehicle_images for select to authenticated
  using (private.is_org_member(organization_id));
create policy images_insert on public.vehicle_images for insert to authenticated
  with check (private.is_org_member(organization_id));
create policy images_update on public.vehicle_images for update to authenticated
  using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));
create policy images_delete on public.vehicle_images for delete to authenticated
  using (private.is_org_member(organization_id));

-- nfc_tags: funcionário vincula e desvincula; só administrador cria e exclui.
create policy tags_select on public.nfc_tags for select to authenticated
  using (private.is_org_member(organization_id));
create policy tags_insert on public.nfc_tags for insert to authenticated
  with check (private.is_org_admin(organization_id));
create policy tags_update on public.nfc_tags for update to authenticated
  using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id));
create policy tags_delete on public.nfc_tags for delete to authenticated
  using (private.is_org_admin(organization_id));

-- leads e page_views: leitura pelos membros (sem inserção direta por ninguém).
create policy leads_select on public.leads for select to authenticated
  using (private.is_org_member(organization_id));
create policy leads_delete on public.leads for delete to authenticated
  using (private.is_org_admin(organization_id));
create policy page_views_select on public.page_views for select to authenticated
  using (private.is_org_member(organization_id));

-- invitations: só administradores. A aceitação passa pela função accept_invitation.
create policy invitations_select on public.invitations for select to authenticated
  using (private.is_org_admin(organization_id));
create policy invitations_insert on public.invitations for insert to authenticated
  with check (private.is_org_admin(organization_id));
create policy invitations_delete on public.invitations for delete to authenticated
  using (private.is_org_admin(organization_id));
