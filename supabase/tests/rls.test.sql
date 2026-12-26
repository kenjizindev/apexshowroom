-- =====================================================================================
-- Testes de isolamento entre lojas, permissões por papel e regras do banco (RLS, gatilhos e funções).
-- Roda dentro de uma transação e DESFAZ tudo no fim (ROLLBACK). Precisa do `psql` (usa \set e \gset).
-- Cada linha "PASSOU" é uma verificação; qualquer falha interrompe o script explicando o motivo.
-- Passo a passo para rodar em um PostgreSQL local: veja docs/SUPABASE.md, seção "Testes do banco".
-- =====================================================================================
\set ON_ERROR_STOP on
\pset tuples_only on
\pset format unaligned
begin;

create schema t;
grant usage on schema t to anon, authenticated;

create function t.login(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid::text, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
create function t.login_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end $$;
create function t.login_service() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  set local role service_role;
end $$;
create function t.logout() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;
-- Espera que o comando FALHE com uma mensagem contendo o texto dado.
create function t.expect_error(p_sql text, p_expected text) returns void language plpgsql as $$
declare v_failed boolean := false;
begin
  begin
    execute p_sql;
  exception when others then
    v_failed := true;
    if position(p_expected in sqlerrm) = 0 then
      raise exception 'erro diferente do esperado. Esperado "%", veio "%". Comando: %', p_expected, sqlerrm, p_sql;
    end if;
  end;
  if not v_failed then raise exception 'deveria ter falhado com "%". Comando: %', p_expected, p_sql; end if;
  raise notice 'PASSOU  falha esperada (%)', p_expected;
end $$;
-- Espera que o SELECT devolva exatamente N linhas.
create function t.expect_rows(p_sql text, p_n bigint, p_label text) returns void language plpgsql as $$
declare v bigint;
begin
  execute 'select count(*) from (' || p_sql || ') q' into v;
  if v <> p_n then raise exception 'FALHOU %: esperado % linhas, veio %', p_label, p_n, v; end if;
  raise notice 'PASSOU  %', p_label;
end $$;
-- Afirma uma condição; falha com a mensagem se for falsa.
create function t.assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'FALHOU %', p_msg; end if;
  raise notice 'PASSOU  %', p_msg;
end $$;
grant execute on all functions in schema t to anon, authenticated;

\set A1 '11111111-1111-1111-1111-111111111111'
\set A2 '22222222-2222-2222-2222-222222222222'
\set B1 '33333333-3333-3333-3333-333333333333'
\set C1 '44444444-4444-4444-4444-444444444444'

insert into auth.users (id, email, raw_user_meta_data) values
  (:'A1', 'admin.a@teste.com', '{"full_name":"Admin A"}'),
  (:'A2', 'staff.a@teste.com', '{"full_name":"Staff A"}'),
  (:'B1', 'admin.b@teste.com', '{"full_name":"X"}'),      -- nome curto demais: o cadastro não pode quebrar
  (:'C1', 'solto@teste.com',   '{}');
select t.expect_rows($$select 1 from public.profiles$$, 4, 'perfil criado automaticamente para cada usuário');

-- ------------------------------------------------------------ cadastro de empresa
select t.login(:'A1');
select public.create_organization('Loja A', 'Admin A') as org_a \gset
select t.expect_error($$select public.create_organization('Outra', 'x')$$, 'already_member');
select t.logout();
select t.login(:'B1');
select public.create_organization('Loja B', 'Admin B') as org_b \gset
select t.logout();
select t.login_anon();
select t.expect_error($$select public.create_organization('Anon', 'x')$$, 'permission denied');
select t.logout();

-- ------------------------------------------------------------ isolamento entre empresas
select t.login(:'A1');
select t.expect_rows($$select 1 from public.organizations$$, 1, 'admin A enxerga só a própria empresa');
select t.expect_rows(format($$select 1 from public.organizations where id = %L$$, :'org_b'), 0, 'admin A não enxerga a empresa B pelo id');
select t.expect_error($$update public.organizations set vehicle_limit = 999$$, 'permission denied');
select t.expect_error($$update public.organizations set plan = 'teste'$$, 'permission denied');
update public.organizations set name = 'Loja A Premium', whatsapp = '5511999998888' where id = :'org_a';
select t.expect_rows($$select 1 from public.organizations where name = 'Loja A Premium'$$, 1, 'admin edita nome e WhatsApp');
select t.expect_error($$update public.organizations set whatsapp = '(11) 9999'$$, 'check constraint');
select t.logout();

-- ------------------------------------------------------------ convite de funcionário
select t.login(:'A1');
insert into public.invitations (organization_id, email, role) values (:'org_a', 'staff.a@teste.com', 'staff');
select token as inv_token from public.invitations where organization_id = :'org_a' \gset
select t.expect_error(format($$insert into public.invitations (organization_id, email) values (%L, 'Maiuscula@Teste.com')$$, :'org_a'), 'check constraint');
select t.logout();
select t.login_anon();
select t.expect_rows(format($$select * from public.invitation_preview(%L)$$, :'inv_token'), 1, 'visitante vê a prévia do convite pelo token');
select t.expect_rows($$select * from public.invitation_preview('token-inventado')$$, 0, 'token inventado não devolve nada');
select t.expect_error('select 1 from public.invitations', 'permission denied');
select t.logout();
select t.login(:'C1');
select t.expect_error(format($$select public.accept_invitation(%L)$$, :'inv_token'), 'invitation_email_mismatch');
select t.expect_rows('select 1 from public.invitations', 0, 'usuário de fora não lista convites');
select t.logout();
select t.login(:'A2');
select t.expect_error(format($$insert into public.invitations (organization_id, email) values (%L, 'x@teste.com')$$, :'org_a'), 'row-level security');
select public.accept_invitation(:'inv_token') as joined \gset
select t.expect_error(format($$select public.accept_invitation(%L)$$, :'inv_token'), 'invitation_invalid');
select t.expect_rows($$select 1 from public.organization_members$$, 2, 'funcionário vê a equipe da própria loja');
select t.expect_rows('select 1 from public.invitations', 0, 'funcionário não vê convites');
select t.logout();

-- ------------------------------------------------------------ veículos: isolamento, slug, permissões
select t.login(:'A1');
insert into public.vehicles (organization_id, brand, model, model_year) values (:'org_a', 'Porsche', '911 Carrera', 2022);
select slug as slug_a from public.vehicles where organization_id = :'org_a' \gset
select t.logout();
select t.login(:'B1');
insert into public.vehicles (organization_id, brand, model, model_year) values (:'org_b', 'Porsche', '911 Carrera', 2022);
select slug as slug_b from public.vehicles where organization_id = :'org_b' \gset
select t.expect_error(format($$insert into public.vehicles (organization_id, brand, model, model_year) values (%L, 'Fiat', 'Uno', 2000)$$, :'org_a'), 'row-level security');
select t.expect_rows(format($$select 1 from public.vehicles where organization_id = %L$$, :'org_a'), 0, 'loja B não vê veículos da loja A');
select t.expect_error(format($$update public.vehicles set slug = 'x' where organization_id = %L$$, :'org_b'), 'permission denied');
select t.logout();
select t.assert(:'slug_a' = 'porsche-911-carrera-2022', 'slug automático na primeira loja (' || :'slug_a' || ')');
select t.assert(:'slug_b' <> :'slug_a' and :'slug_b' ~ '^porsche-911-carrera-2022-[0-9a-f]{4}$', 'colisão entre lojas ganha sufixo curto (' || :'slug_b' || ')');
select t.expect_error(format($$update public.vehicles set slug = 'novo' where organization_id = %L$$, :'org_a'), 'slug_immutable');

select t.login(:'A2');
insert into public.vehicles (organization_id, brand, model, model_year, price) values (:'org_a', 'BMW', 'M3 Competition', 2023, 650000);
select t.expect_rows(format($$select 1 from public.vehicles where organization_id = %L$$, :'org_a'), 2, 'funcionário cadastra e vê os veículos');
update public.vehicles set status = 'reserved' where brand = 'BMW';
select t.expect_rows($$select 1 from public.vehicles where status = 'reserved'$$, 1, 'funcionário edita o status');
delete from public.vehicles where brand = 'BMW';
select t.expect_rows($$select 1 from public.vehicles where brand = 'BMW'$$, 1, 'funcionário NÃO consegue excluir veículo');
select t.expect_error($$insert into public.vehicles (organization_id, brand, model, model_year, slug) values ((select organization_id from public.organization_members where user_id = auth.uid()), 'Audi', 'R8', 2020, 'meu-slug')$$, 'permission denied');
select t.logout();

-- Limite do plano
select t.login(:'A1');
select t.expect_error($$update public.vehicles set price = -1$$, 'check constraint');
select t.logout();
update public.organizations set vehicle_limit = 2 where id = :'org_a';
select t.login(:'A1');
select t.expect_error(format($$insert into public.vehicles (organization_id, brand, model, model_year) values (%L, 'Audi', 'R8', 2020)$$, :'org_a'), 'vehicle_limit_reached');
select t.logout();
update public.organizations set vehicle_limit = 10 where id = :'org_a';

-- ------------------------------------------------------------ fotos e publicação
select t.login(:'A1');
select id as veh_a from public.vehicles where slug = :'slug_a' \gset
select id as veh_bmw from public.vehicles where brand = 'BMW' \gset
select t.expect_error(format($$update public.vehicles set is_published = true where id = %L$$, :'veh_a'), 'publish_requires_image');
select t.expect_error(format($$insert into public.vehicles (organization_id, brand, model, model_year, is_published) values (%L, 'Audi', 'R8', 2020, true)$$, :'org_a'), 'publish_requires_image');
select t.logout();
select t.login(:'B1');
select t.expect_error(format($$insert into public.vehicle_images (organization_id, vehicle_id, storage_path) values (%L, %L, 'x.jpg')$$, :'org_b', :'veh_a'), 'violates');
select t.logout();
select t.login(:'A1');
insert into public.vehicle_images (organization_id, vehicle_id, storage_path) values (:'org_a', :'veh_a', 'a/1.jpg');
select t.expect_rows(format($$select 1 from public.vehicle_images where vehicle_id = %L and is_cover$$, :'veh_a'), 1, 'primeira foto vira a capa automaticamente');
update public.vehicles set is_published = true where id = :'veh_a';
select t.expect_rows(format($$select 1 from public.vehicles where id = %L and is_published and published_at is not null$$, :'veh_a'), 1, 'publica com foto e registra a data');
select t.expect_error(format($$delete from public.vehicle_images where vehicle_id = %L$$, :'veh_a'), 'publish_requires_image');
select t.logout();

-- ------------------------------------------------------------ etiquetas NFC
select t.login(:'A2');
select t.expect_error(format($$insert into public.nfc_tags (organization_id, label) values (%L, 'x')$$, :'org_a'), 'row-level security');
select t.logout();
select t.login(:'A1');
insert into public.nfc_tags (organization_id, label) values (:'org_a', 'Vitrine 1');
select id as tag_a, token as tag_token from public.nfc_tags where organization_id = :'org_a' \gset
select t.assert(:'tag_token' ~ '^[0-9a-f]{16}$', 'token da etiqueta tem 16 caracteres aleatórios (' || :'tag_token' || ')');
select t.expect_error(format($$update public.nfc_tags set token = 'abc' where id = %L$$, :'tag_a'), 'permission denied');
select t.expect_error(format($$insert into public.nfc_tags (organization_id, token) values (%L, 'abc')$$, :'org_a'), 'permission denied');
select t.logout();
select t.login(:'A2');
select t.expect_error(format($$update public.nfc_tags set vehicle_id = %L where id = %L$$, :'veh_bmw', :'tag_a'), 'vehicle_not_published');
update public.nfc_tags set vehicle_id = :'veh_a' where id = :'tag_a';
select t.expect_rows(format($$select 1 from public.nfc_tags where id = %L and vehicle_id = %L and linked_at is not null$$, :'tag_a', :'veh_a'), 1, 'funcionário vincula a etiqueta a um veículo publicado');
update public.nfc_tags set vehicle_id = null where id = :'tag_a';
select t.expect_rows(format($$select 1 from public.nfc_tags where id = %L and vehicle_id is null and linked_at is null$$, :'tag_a'), 1, 'desvincula e limpa a data de vínculo (a URL da etiqueta continua a mesma)');
update public.nfc_tags set vehicle_id = :'veh_a' where id = :'tag_a';
select t.logout();
select t.login(:'B1');
select t.expect_rows('select 1 from public.nfc_tags', 0, 'loja B não vê etiquetas da loja A');
update public.nfc_tags set vehicle_id = null where id = :'tag_a';
select t.logout();
select t.expect_rows(format($$select 1 from public.nfc_tags where id = %L and vehicle_id is not null$$, :'tag_a'), 1, 'loja B não consegue alterar etiqueta da loja A');

-- ------------------------------------------------------------ fotos: ordem, capa e Storage (migration 4)
select t.login(:'A2');
insert into public.vehicle_images (organization_id, vehicle_id, storage_path) values (:'org_a', :'veh_a', 'a/2.jpg'), (:'org_a', :'veh_a', 'a/3.jpg');
select t.assert((select array_agg(storage_path order by position) from public.vehicle_images where vehicle_id = :'veh_a') = array['a/1.jpg','a/2.jpg','a/3.jpg'], 'novas fotos vão para o fim da galeria (posição automática)');
select id as img1 from public.vehicle_images where storage_path = 'a/1.jpg' \gset
select id as img2 from public.vehicle_images where storage_path = 'a/2.jpg' \gset
select id as img3 from public.vehicle_images where storage_path = 'a/3.jpg' \gset
select public.set_cover_image(:'img2');
select t.assert((select storage_path from public.vehicle_images where vehicle_id = :'veh_a' and is_cover) = 'a/2.jpg', 'funcionário troca a capa e continua só uma capa');
select public.reorder_vehicle_images(:'veh_a', array[:'img3', :'img1', :'img2']::uuid[]);
select t.assert((select array_agg(storage_path order by position) from public.vehicle_images where vehicle_id = :'veh_a') = array['a/3.jpg','a/1.jpg','a/2.jpg'], 'reordenar a galeria');
select t.expect_error(format($$select public.reorder_vehicle_images(%L, array[%L]::uuid[])$$, :'veh_a', :'img1'), 'invalid_order');
select t.expect_error(format($$select public.reorder_vehicle_images(%L, array[%L,%L,%L]::uuid[])$$, :'veh_a', :'img1', :'img1', :'img2'), 'invalid_order');
select t.expect_error(format($$insert into public.vehicle_images (organization_id, vehicle_id, storage_path, position) select %L, %L, 'x' || g, 99 from generate_series(1, 20) g$$, :'org_a', :'veh_a'), 'image_limit_reached');
select t.logout();
select t.login(:'B1');
select t.expect_error(format($$select public.set_cover_image(%L)$$, :'img1'), 'image_not_found');
select t.expect_error(format($$select public.reorder_vehicle_images(%L, array[%L]::uuid[])$$, :'veh_a', :'img1'), 'invalid_order');
select t.logout();
select t.login(:'A1');
delete from public.vehicle_images where id = :'img2';
select t.assert((select storage_path from public.vehicle_images where vehicle_id = :'veh_a' and is_cover) = 'a/3.jpg', 'apagar a capa promove a primeira foto restante');
select t.logout();

insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
select t.login(:'A2');
insert into storage.objects (bucket_id, name) values ('media', :'org_a' || '/vehicles/' || :'veh_a' || '/f1.webp');
select t.expect_error(format($$insert into storage.objects (bucket_id, name) values ('media', %L)$$, :'org_a' || '/vehicles/99999999-9999-9999-9999-999999999999/f2.webp'), 'row-level security');
select t.expect_error(format($$insert into storage.objects (bucket_id, name) values ('media', %L)$$, :'org_b' || '/vehicles/x/f.webp'), 'row-level security');
select t.expect_error($$insert into storage.objects (bucket_id, name) values ('media', 'pasta-qualquer/f.webp')$$, 'row-level security');
select t.expect_error($$insert into storage.objects (bucket_id, name) values ('media', 'f.webp')$$, 'row-level security');
select t.logout();
select t.login(:'B1');
select t.expect_rows(format($$select 1 from storage.objects where name like %L$$, :'org_a' || '%'), 0, 'storage: loja B não lista arquivos da loja A');
delete from storage.objects where name like :'org_a' || '%';
select t.logout();
select t.expect_rows(format($$select 1 from storage.objects where name like %L$$, :'org_a' || '%'), 1, 'storage: loja B não apaga arquivos da loja A');

-- O limite do 360° também é aplicado no banco, não apenas na rota do app.
select t.login(:'A1');
insert into public.vehicle_360_frames (organization_id, vehicle_id, storage_path, position)
select :'org_a', :'veh_a', 'test-360/' || g, g - 1 from generate_series(1, 36) g;
select t.expect_error(format($$insert into public.vehicle_360_frames (organization_id, vehicle_id, storage_path, position) values (%L, %L, 'test-360/37', 36)$$, :'org_a', :'veh_a'), 'vehicle_360_limit_reached');
delete from public.vehicle_360_frames where vehicle_id = :'veh_a';
select t.logout();

-- ------------------------------------------------------------ perfis, equipe e último administrador
select t.login(:'A1');
select t.expect_rows($$select 1 from public.profiles$$, 2, 'admin A vê os perfis da própria equipe e nenhum de outra loja');
select t.expect_error(format($$update public.organization_members set role = 'staff' where user_id = %L$$, :'A1'), 'last_admin');
select t.expect_error(format($$delete from public.organization_members where user_id = %L$$, :'A1'), 'last_admin');
update public.organization_members set role = 'admin' where user_id = :'A2';
delete from public.organization_members where user_id = :'A1';
select t.logout();
select t.login(:'A1');
select t.expect_rows('select 1 from public.organizations', 0, 'quem saiu da loja perde o acesso aos dados dela');
select t.logout();

-- ------------------------------------------------------------ leads, visualizações e dashboard
insert into public.page_views (organization_id, vehicle_id, tag_id, event_type, origin) values
  (:'org_a', :'veh_a', :'tag_a', 'view', 'nfc'),
  (:'org_a', :'veh_a', :'tag_a', 'view', 'nfc'),
  (:'org_a', :'veh_a', null,    'view', 'qr'),
  (:'org_a', :'veh_a', null,    'whatsapp_click', 'direct');
insert into public.leads (organization_id, vehicle_id, request_type, name, phone, origin, consent_at)
  values (:'org_a', :'veh_a', 'visit', 'Cliente Teste', '11988887777', 'nfc', now());
select t.login(:'A2');
select t.expect_error($$insert into public.page_views (organization_id, event_type) values ((select organization_id from public.organization_members limit 1), 'view')$$, 'permission denied');
select t.expect_error($$insert into public.leads (organization_id, request_type, name, phone, consent_at) values ((select organization_id from public.organization_members limit 1), 'info', 'Fulano', '11999990000', now())$$, 'permission denied');
select t.expect_error(format($$select public.dashboard_summary(%L, 30)$$, :'org_b'), 'forbidden');
select t.expect_error(format($$select public.dashboard_summary(%L, 5)$$, :'org_a'), 'invalid_period');
select public.dashboard_summary(:'org_a', 30) as dash \gset
select t.assert((:'dash'::jsonb ->> 'views')::int = 3 and (:'dash'::jsonb ->> 'whatsapp_clicks')::int = 1 and (:'dash'::jsonb ->> 'contacts')::int = 1, 'dashboard: visualizações, cliques no WhatsApp e contatos');
select t.assert((:'dash'::jsonb -> 'origins' ->> 'nfc')::int = 2 and (:'dash'::jsonb -> 'origins' ->> 'qr')::int = 1 and (:'dash'::jsonb -> 'origins' ->> 'direct')::int = 0, 'dashboard: origens NFC, QR e link direto');
select t.assert((:'dash'::jsonb -> 'vehicles' ->> 'total')::int = 2 and (:'dash'::jsonb -> 'vehicles' ->> 'published')::int = 1 and (:'dash'::jsonb -> 'vehicles' ->> 'reserved')::int = 1, 'dashboard: contagem de veículos por situação');
select t.assert((:'dash'::jsonb -> 'tags' ->> 'total')::int = 1 and (:'dash'::jsonb -> 'tags' ->> 'linked')::int = 1, 'dashboard: etiquetas criadas e vinculadas');
select t.assert(jsonb_array_length(:'dash'::jsonb -> 'series') = 30 and (:'dash'::jsonb -> 'series' -> 29 ->> 'views')::int = 3 and (:'dash'::jsonb -> 'series' -> 29 ->> 'contacts')::int = 1, 'dashboard: série de 30 dias termina em hoje com os números certos');
select t.assert(jsonb_array_length(:'dash'::jsonb -> 'top_vehicles') = 1 and (:'dash'::jsonb -> 'top_vehicles' -> 0 ->> 'views')::int = 3, 'dashboard: veículo mais acessado');
select t.assert(jsonb_array_length(:'dash'::jsonb -> 'recent') = 5, 'dashboard: atividade recente');
select t.logout();

-- ------------------------------------------------------------ visitante anônimo não lê nada
select t.login_anon();
select t.expect_error('select 1 from public.vehicles', 'permission denied');
select t.expect_error('select 1 from public.organizations', 'permission denied');
select t.expect_error('select 1 from public.leads', 'permission denied');
select t.logout();

-- ------------------------------------------------------------ showroom público (migration 5)
update public.vehicles set internal_notes = 'segredo interno', color = 'Preto', mileage_km = 12345, price = 100000, show_price = false,
  hidden_fields = array['mileage_km','power_hp'], power_hp = 400, description = 'Descrição pública', highlights = array['Único dono'] where id = :'veh_a';
select t.login_anon();
select public.get_public_vehicle(:'slug_a') as pub \gset
select t.assert(:'pub'::jsonb ->> 'brand' = 'Porsche' and :'pub'::jsonb ->> 'color' = 'Preto', 'visitante lê o veículo publicado pelo slug');
select t.assert((:'pub'::jsonb -> 'mileage_km') = 'null'::jsonb and (:'pub'::jsonb -> 'power_hp') = 'null'::jsonb, 'campos escondidos pela loja saem como nulos já no banco');
select t.assert((:'pub'::jsonb -> 'price') = 'null'::jsonb, 'preço oculto não vai para a página pública');
select t.assert(not (:'pub'::jsonb ? 'internal_notes') and not (:'pub'::jsonb ? 'organization_id') and not (:'pub'::jsonb ? 'created_by') and not (:'pub'::jsonb ? 'hidden_fields') and not ((:'pub'::jsonb -> 'store') ? 'id') and not ((:'pub'::jsonb -> 'store') ? 'user_limit'), 'resposta pública não contém observações internas, ids, limites nem lista de campos ocultos');
select t.assert(jsonb_array_length(:'pub'::jsonb -> 'images') = 2 and (:'pub'::jsonb -> 'images' -> 0 ->> 'path') = 'a/3.jpg' and (:'pub'::jsonb ->> 'preview') = 'false', 'galeria na ordem definida pela loja e sem marca de pré-visualização');
select t.assert((:'pub'::jsonb ->> 'accent_color') ~ '^#[0-9a-f]{6}$', 'cor de destaque cai na cor da loja quando o veículo não tem uma');
select t.expect_rows($$select 1 from public.public_vehicle_slugs()$$, 1, 'sitemap lista só os veículos publicados');
select t.assert(public.get_public_vehicle('slug-que-nao-existe') is null and public.get_public_vehicle(repeat('x', 101)) is null, 'slug inexistente ou absurdo devolve nulo');
select t.logout();
-- rascunho: invisível ao público e a outra loja, visível (como prévia) à própria loja
select slug as slug_bmw from public.vehicles where id = :'veh_bmw' \gset
select t.login_anon();
select t.assert(public.get_public_vehicle(:'slug_bmw') is null, 'rascunho não aparece para o visitante');
select t.logout();
select t.login(:'B1');
select t.assert(public.get_public_vehicle(:'slug_bmw') is null, 'rascunho não aparece para membro de outra loja');
select t.logout();
select t.login(:'A2');
select t.assert((public.get_public_vehicle(:'slug_bmw') ->> 'preview') = 'true', 'a própria loja vê o rascunho como pré-visualização');
select t.logout();
update public.vehicles set status = 'sold' where id = :'veh_a';
select t.login_anon();
select t.assert((public.get_public_vehicle(:'slug_a') ->> 'status') = 'sold', 'veículo vendido continua acessível (a página mostra o selo)');
select t.logout();

-- ------------------------------------------------------------ etiqueta pública /t/<token> (migration 6)
update public.vehicles set is_published = true, status = 'available' where id = :'veh_a';
select t.login_anon();
select public.resolve_tag(:'tag_token') as r1 \gset
select t.assert((:'r1'::jsonb ->> 'state') = 'linked' and (:'r1'::jsonb ->> 'slug') = :'slug_a', 'etiqueta ligada a veículo publicado leva ao endereço do veículo');
select t.assert(not (:'r1'::jsonb ? 'organization_id') and not (:'r1'::jsonb ? 'vehicle_id') and not (:'r1'::jsonb ? 'store'), 'resposta de etiqueta ligada não revela ids nem dados da loja');
select t.assert(public.resolve_tag('0000000000000000') is null and public.resolve_tag('token-invalido') is null and public.resolve_tag(null) is null and public.resolve_tag(repeat('a', 200)) is null, 'token inexistente ou fora do formato devolve nulo');
select t.logout();
update public.vehicles set is_published = false where id = :'veh_a';
select t.login_anon();
select public.resolve_tag(:'tag_token') as r2 \gset
select t.assert((:'r2'::jsonb ->> 'state') = 'free' and (:'r2'::jsonb -> 'store' ->> 'name') is not null, 'veículo em rascunho: a etiqueta mostra a página neutra da loja');
select t.assert(not ((:'r2'::jsonb -> 'store') ? 'id') and not ((:'r2'::jsonb -> 'store') ? 'user_limit') and not (:'r2'::jsonb ? 'slug'), 'página neutra não vaza slug do rascunho, ids nem limites');
select t.logout();
update public.vehicles set is_published = true where id = :'veh_a';
update public.nfc_tags set vehicle_id = null where id = :'tag_a';
select t.login_anon();
select t.assert((public.resolve_tag(:'tag_token') ->> 'state') = 'free', 'etiqueta desvinculada mostra a página neutra (a URL continua valendo)');
select t.logout();
update public.nfc_tags set vehicle_id = :'veh_a' where id = :'tag_a';
select t.login_anon();
select t.assert((public.resolve_tag(:'tag_token') ->> 'slug') = :'slug_a', 'religar a mesma etiqueta volta a levar ao veículo, com a mesma URL');
select t.logout();
insert into public.nfc_tags (organization_id, label) select :'org_a', 'lote ' || g from generate_series(1, 199) g;
select t.expect_rows(format($$select 1 from public.nfc_tags where organization_id = %L$$, :'org_a'), 200, 'loja chega a 200 etiquetas');
select t.login(:'A1');
select t.expect_error(format($$insert into public.nfc_tags (organization_id, label) values (%L, 'a mais')$$, :'org_a'), 'tag_limit_reached');
select t.logout();

-- ------------------------------------------------------------ métricas e contatos (migration 7)
update public.vehicles set is_published = true, status = 'available' where id = :'veh_a';
select t.login_anon();
select t.expect_error(format($$select public.track_event(%L, 'view', 'direct', null, 'aaaaaaaaaaaaaaaa')$$, :'slug_a'), 'permission denied');
select t.expect_error(format($$select public.submit_lead(%L, 'info', 'Maria', '11988887777', null, null, 'direct', true, 'aaaaaaaaaaaaaaaa')$$, :'slug_a'), 'permission denied');
select t.logout();
select t.login_service();
select t.assert(public.track_event(:'slug_a', 'view', 'nfc', :'tag_token', 'aaaaaaaaaaaaaaaa', null), 'abertura da página é registrada pelo servidor');
select t.assert(not public.track_event(:'slug_a', 'view', 'nfc', :'tag_token', 'aaaaaaaaaaaaaaaa', null), 'mesmo visitante: a segunda abertura em 30 minutos não conta de novo');
select t.assert(public.track_event(:'slug_a', 'view', 'qr', :'tag_token', 'bbbbbbbbbbbbbbbb', null), 'outro visitante conta (origem QR)');
select t.assert(public.track_event(:'slug_a', 'view', 'nfc', 'ffffffffffffffff', 'cccccccccccccccc', null), 'etiqueta que não existe: a visita é aceita, mas como link direto');
select t.assert(public.track_event(:'slug_a', 'whatsapp_click', 'direct', null, 'aaaaaaaaaaaaaaaa', null), 'clique no WhatsApp é registrado');
select t.assert(not public.track_event(:'slug_a', 'whatsapp_click', 'direct', null, 'aaaaaaaaaaaaaaaa', null), 'clique repetido no mesmo minuto não conta');
select t.assert(not public.track_event(:'slug_a', 'view', 'direct', null, 'não-é-hex-não-é-hex', null) and not public.track_event(:'slug_a', 'view', 'direct', null, null, null), 'sem identificador anônimo válido nada é registrado');
select t.assert(not public.track_event('slug-que-nao-existe', 'view', 'direct', null, 'dddddddddddddddd', null) and not public.track_event(:'slug_bmw', 'view', 'direct', null, 'dddddddddddddddd', null), 'veículo inexistente ou em rascunho não registra');
select t.logout();select t.expect_rows(format($$select 1 from public.page_views where vehicle_id = %L and visitor_hash = 'cccccccccccccccc' and origin = 'direct'$$, :'veh_a'), 1, 'origem NFC com etiqueta inexistente foi gravada como link direto');
select t.expect_rows(format($$select 1 from public.page_views where vehicle_id = %L and visitor_hash = 'bbbbbbbbbbbbbbbb' and origin = 'qr' and tag_id is not null$$, :'veh_a'), 1, 'origem QR guarda a etiqueta usada');
select t.login(:'A2');
select t.assert(not public.track_event(:'slug_a', 'view', 'direct', null, 'eeeeeeeeeeeeeeee', :'A2'), 'a equipe da loja logada não conta como visita');
select t.logout();
insert into public.page_views (organization_id, vehicle_id, event_type, origin, visitor_hash) select :'org_a', :'veh_a', 'whatsapp_click', 'direct', 'ffffffffffffff01' from generate_series(1, 60);
select t.login_service();
select t.assert(not public.track_event(:'slug_a', 'view', 'direct', null, 'ffffffffffffff01', null), 'mais de 60 eventos por minuto do mesmo visitante são barrados');
select t.logout();

select t.login_service();
select t.assert(public.submit_lead(:'slug_a', 'info', '  Maria Souza ', '(11) 98888-7777', null, null, 'qr', true, '1111111111111111') = 'ok', 'contato "solicitar informações" é aceito');
select t.assert(public.submit_lead(:'slug_a', 'info', 'Maria', '11988887777', null, null, 'direct', false, '1111111111111112') = 'consent_required', 'sem consentimento o contato é recusado');
select t.assert(public.submit_lead(:'slug_a', 'info', 'M', '11988887777', null, null, 'direct', true, '1111111111111112') = 'invalid_name', 'nome curto demais');
select t.assert(public.submit_lead(:'slug_a', 'info', 'Maria', '12345', null, null, 'direct', true, '1111111111111112') = 'invalid_phone', 'telefone inválido');
select t.assert(public.submit_lead(:'slug_a', 'visit', 'Maria', '11988887777', null, 'morning', 'direct', true, '1111111111111112') = 'invalid_date', 'visita exige data');
select t.assert(public.submit_lead(:'slug_a', 'visit', 'Maria', '11988887777', current_date - 3, 'morning', 'direct', true, '1111111111111112') = 'invalid_date', 'data no passado é recusada');
select t.assert(public.submit_lead(:'slug_a', 'visit', 'Maria', '11988887777', current_date + 200, 'morning', 'direct', true, '1111111111111112') = 'invalid_date', 'data distante demais é recusada');
select t.assert(public.submit_lead(:'slug_a', 'test_drive', 'Maria', '11988887777', current_date + 5, null, 'direct', true, '1111111111111112') = 'invalid_period', 'visita exige período');
select t.assert(public.submit_lead(:'slug_a', 'test_drive', 'Carlos Lima', '+55 (21) 97777-6666', current_date + 5, 'afternoon', 'nfc', true, '1111111111111113') = 'ok', 'agendamento de test drive é aceito');
select t.assert(public.submit_lead(:'slug_a', 'info', 'Maria Souza', '(11) 98888-7777', null, null, 'direct', true, '1111111111111114') = 'ok', 'contato repetido em 10 minutos é aceito sem duplicar');
select t.assert(public.submit_lead(:'slug_bmw', 'info', 'Maria', '11988887777', null, null, 'direct', true, '1111111111111112') = 'unavailable', 'veículo em rascunho não recebe contato');
select t.assert(public.submit_lead(:'slug_a', 'info', 'Pedro Alves', '11955554441', null, null, 'direct', true, '2222222222222222') = 'ok' and public.submit_lead(:'slug_a', 'info', 'Pedro Alves', '11955554442', null, null, 'direct', true, '2222222222222222') = 'ok' and public.submit_lead(:'slug_a', 'info', 'Pedro Alves', '11955554443', null, null, 'direct', true, '2222222222222222') = 'ok', 'até 3 contatos por visitante por hora');
select t.assert(public.submit_lead(:'slug_a', 'info', 'Pedro Alves', '11955554444', null, null, 'direct', true, '2222222222222222') = 'rate_limited', 'o quarto contato do mesmo visitante na hora é barrado');
select t.expect_error('select 1 from public.leads', 'permission denied');
select t.logout();
select t.expect_rows(format($$select 1 from public.leads where vehicle_id = %L and phone = '5511988887777'$$, :'veh_a'), 1, 'telefone gravado só com dígitos e DDI (e sem duplicar)');
select t.expect_rows(format($$select 1 from public.leads where vehicle_id = %L and request_type = 'info' and preferred_date is null and preferred_period is null and consent_at is not null$$, :'veh_a'), 4, 'consentimento registrado; informações não guardam data nem período');
update public.vehicles set status = 'sold' where id = :'veh_a';
select t.login_service();
select t.assert(public.submit_lead(:'slug_a', 'info', 'Maria Souza', '11988880000', null, null, 'direct', true, '3333333333333333') = 'unavailable', 'veículo vendido não recebe mais contato');
select t.logout();
select t.login(:'A2');
select t.expect_rows('select 1 from public.leads', 6, 'a loja enxerga os contatos recebidos');
select t.logout();
update public.vehicles set status = 'available' where id = :'veh_a';

-- ------------------------------------------------------------ excluir a empresa leva tudo junto
delete from public.organizations where id = :'org_b';
select t.expect_rows(format($$select 1 from public.organization_members where organization_id = %L$$, :'org_b'), 0, 'excluir a empresa remove membros em cascata (sem travar no último admin)');
delete from public.vehicles where id = :'veh_a';
select t.expect_rows(format($$select 1 from public.nfc_tags where id = %L and vehicle_id is null$$, :'tag_a'), 1, 'excluir o veículo solta a etiqueta (ela continua existindo)');
select t.expect_rows(format($$select 1 from public.leads where organization_id = %L$$, :'org_a'), 6, 'excluir o veículo preserva os contatos');

\echo
\echo 'TODOS OS TESTES PASSARAM (transação desfeita).'
rollback;
