# Configurando o Supabase (uma vez só)

## 1. Criar o projeto
1. Entre em https://supabase.com, crie uma conta e clique em **New project**.
2. Escolha um nome (por exemplo, `apex-showroom`), defina a **senha do banco** (guarde-a) e, em Region, a mais próxima do Brasil.
3. Espere o projeto terminar de subir.

## 2. Criar as tabelas e as regras (migrations)
No menu lateral, abra **SQL Editor**. Para cada arquivo abaixo, **nesta ordem**, clique em **New query**, cole o conteúdo inteiro e clique em **Run**. Cada um deve terminar com "Success".

1. `supabase/migrations/20261118120000_core_schema.sql`
2. `supabase/migrations/20261118120100_functions_and_triggers.sql`
3. `supabase/migrations/20261118120200_rls_and_grants.sql`
4. `supabase/migrations/20261118120300_storage_and_images.sql` (Fase 3: cria o bucket de fotos e as regras da galeria)

5. `supabase/migrations/20261121120000_public_showroom.sql` (Fase 4: leitura pública segura das páginas dos veículos)

6. `supabase/migrations/20261122120000_nfc_tags_public.sql` (Fase 5: endereço público das etiquetas e limite de 200 por loja)

7. `supabase/migrations/20261123120000_tracking_and_leads.sql` (Fase 6: registro de acessos e recebimento de contatos)

8. `supabase/migrations/20261208120000_vehicle_models_3d.sql` (modelos 3D externos e internos em GLB)

> Quem já rodou até a sexta só precisa rodar a **sétima**.

> Para ativar o upload dos modelos 3D em um banco que já está na Fase 6, rode somente a migration **20261208120000_vehicle_models_3d.sql**. A migration anterior `20261207120000_vehicle_360.sql` é de um protótipo de fotos 360° e não é necessária para o recurso GLB.

Se o SQL Editor perguntar sobre "RLS" ou "destructive operation", pode confirmar: as migrations já ativam o RLS em todas as tabelas.

## 3. Copiar as chaves para o projeto
No Supabase: **Project Settings > API Keys** (ou o botão **Connect**).
- Copie a **Project URL** para `NEXT_PUBLIC_SUPABASE_URL`.
- Copie a chave **publishable** (começa com `sb_publishable_`) para `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Não** copie a chave `secret`/`service_role`.

Esses valores vão no arquivo `.env.local` (copie o `.env.example`). Reinicie o `npm run dev` depois de editar.

## 4. Liberar os links dos e-mails
Em **Authentication > URL Configuration**:
- **Site URL**: `http://localhost:3000` (em produção, o domínio definitivo).
- **Redirect URLs**: adicione `http://localhost:3000/**` (e, em produção, `https://SEU-DOMINIO/**`).

## 5. Confirmação de e-mail
Em **Authentication > Sign In / Providers > Email**:
- Para testar rápido em desenvolvimento, você pode desligar **Confirm email**: o cadastro entra direto no painel.
- Em produção, deixe ligado. O envio de e-mails do Supabase sem SMTP próprio é muito limitado e só serve para testes; antes de vender, configure um provedor de SMTP.

O sistema funciona com os modelos de e-mail padrão do Supabase (link com `?code=`). Se você editar os modelos para usar `token_hash`, a rota `/auth/confirm` também aceita esse formato.

## 6. Primeiro acesso
1. Abra `/cadastrar`, preencha o nome da loja, seu nome, e-mail e senha.
2. Se a confirmação de e-mail estiver ligada, clique no link recebido; a loja é criada nesse momento.
3. No painel, vá em **Configurações** (WhatsApp, cor) e **Equipe** (convidar funcionário).

## Testes do banco (opcional, para quem usa `psql`)
O arquivo `supabase/tests/rls.test.sql` (132 verificações) confere o isolamento entre lojas, as permissões de administrador e funcionário, os limites do plano, o slug imutável, a publicação com foto, a capa e a ordem das fotos, as regras do Storage, a leitura pública do showroom (campos e preço ocultos, rascunhos, observações internas), as etiquetas (vincular, reaproveitar, endereço público, limite) e o dashboard. Ele roda numa transação e desfaz tudo no fim. Num PostgreSQL local (que não é o Supabase):

```bash
createdb apex_test
psql -v ON_ERROR_STOP=1 -d apex_test -f supabase/tests/00_local_mock_supabase.sql   # só local, imita o que o Supabase já traz
for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -d apex_test -f "$f"; done
psql -v ON_ERROR_STOP=1 -d apex_test -f supabase/tests/rls.test.sql
```

Ao final deve aparecer "TODOS OS TESTES PASSARAM". **Nunca** rode o arquivo `00_local_mock_supabase.sql` no Supabase.

## Fotos (Fase 3)
- As fotos ficam no bucket `media`, criado pela migration 4. Para conferir: **Storage** no menu lateral deve listar `media` como público.
- Público significa que quem tem o endereço exato da foto consegue vê-la (necessário para as páginas dos veículos). Os nomes dos arquivos são aleatórios. Só quem é da loja consegue enviar, trocar ou apagar arquivos da pasta da própria loja.
- O limite de cada arquivo é de 5 MB; o painel reduz as fotos no navegador antes de enviar (lado maior de 2000 px, WebP).

## Página pública (Fase 4)
- Cada veículo publicado abre em `SEU-DOMINIO/v/<endereço-do-veículo>`, sem login. A página lê os dados só pela função `get_public_vehicle`, que já remove o que a loja escondeu, o preço oculto e as observações internas.
- Defina **`NEXT_PUBLIC_SITE_URL`** no `.env.local` com o endereço onde o sistema roda (em produção, o domínio definitivo). Ele é usado no link do WhatsApp, no endereço canônico, nos dados estruturados e no sitemap.
- A página fica em cache por até 1 minuto, mas o painel a renova na hora quando você edita, publica ou despublica.
- `/robots.txt` e `/sitemap.xml` são gerados sozinhos; o sitemap lista só os veículos publicados.

## Etiquetas NFC e QR Code (Fase 5)
- Em **Etiquetas**, o administrador gera as etiquetas (de 1 a 20 por vez). Cada uma ganha um endereço curto fixo: `SEU-DOMINIO/t/<16 caracteres>`.
- Esse endereço é o que vai gravado no chip NFC e no QR Code. Quando o carro é vendido, você só liga a **mesma etiqueta** a outro veículo no painel: o chip e o QR Code continuam valendo.
- Etiqueta ligada a veículo publicado leva à página dele. Etiqueta sem veículo (ou com o veículo em rascunho) mostra uma página neutra com o contato da loja.
- **Antes de gravar qualquer chip ou imprimir QR Code, defina o domínio definitivo** e coloque-o em `NEXT_PUBLIC_SITE_URL`. O painel avisa enquanto o endereço for provisório (localhost, vercel.app).
- Para gravar: use um aplicativo gratuito de NFC no celular, escolha gravar um registro do tipo URL e cole o endereço. Teste antes de travar o chip contra regravação, porque travar não tem volta.

## Contatos e métricas (Fase 6)
- **Segredo das métricas.** No `.env.local`, preencha `TRACKING_SECRET` com um texto longo e aleatório. Para gerar um: rode `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` e cole o resultado. Ele protege o identificador anônimo dos visitantes. Sem ele o sistema usa um valor menos seguro. **Nunca divulgue** esse valor.
- **O que é registrado:** a abertura da página (depois que ela carrega no navegador), o clique no WhatsApp e os pedidos de contato. Não há cookies de rastreamento e **nenhum IP é guardado**: só um identificador que muda todo dia.
- **Origem do acesso.** O endereço gravado no **chip NFC** termina em `?via=nfc` e o do **QR Code** em `?via=qr` (a tela de cada etiqueta mostra os dois). É isso que separa NFC, QR e link direto nas métricas. O link sem esse trecho conta como "link direto". **Quem já gravou chips ou imprimiu QR Codes antes da Fase 6 precisa regravar com os endereços novos** (o endereço antigo continua funcionando, só não identifica a origem).
- **Contatos.** Os pedidos aparecem em *Contatos*, com botão para responder no WhatsApp. O administrador pode excluir um contato (direito de exclusão do cliente).
- **Privacidade.** A página `/privacidade` descreve o que é guardado, em linguagem simples. Peça a um advogado para revisá-la antes de vender.
- **Proteções:** campo-isca contra robôs, no máximo 3 pedidos por visitante por hora, abertura contada uma vez por visitante a cada 30 minutos, equipe da loja logada e robôs de busca não contam.
