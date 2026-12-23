# Apex Showroom (nome provisório)

SaaS multiempresa para lojas de carros premium: cada carro tem uma etiqueta NFC ou QR Code que abre uma
página de showroom digital. **Estado atual: Fase 6 de 7** (banco, login, equipe, veículos, showroom público, etiquetas NFC/QR, contatos e métricas).
Falta a Fase 7: testes finais, revisão de segurança e preparação para o deploy (veja `docs/CONTINUIDADE.md`).

## Como rodar

1. Instale o **Node.js LTS** (20.9 ou mais novo) em https://nodejs.org.
2. Crie o projeto gratuito no Supabase e rode as 7 migrations: **siga `docs/SUPABASE.md`** (leva uns 10 minutos).
3. Na pasta do projeto:

   ```bash
   npm install
   cp .env.example .env.local     # no Windows: copy .env.example .env.local
   # abra .env.local e cole a URL e a chave publishable do seu projeto
   npm run dev
   ```

4. Abra http://localhost:3000/cadastrar, crie sua loja e você cai no painel. A página
   http://localhost:3000/demo continua pública, sem login.

Sem o `.env.local`, o painel mostra a tela `/configurar` com o passo a passo, em vez de quebrar.

## O que existe

| Rota | O que é |
| --- | --- |
| `/cadastrar`, `/entrar`, `/recuperar-senha`, `/redefinir-senha` | Cadastro de loja, login e recuperação de senha |
| `/convite/[token]` | Funcionário aceita o convite e cria a conta |
| `/painel` | Dashboard com números reais do banco (zeros em loja nova) |
| `/painel/veiculos`, `/painel/veiculos/novo`, `/painel/veiculos/[id]` | Lista, cadastro e edição de veículos: fotos, publicação, situação e cor de destaque |
| `/v/[endereço]` | **Página pública do veículo** (galeria, ficha técnica, preço, WhatsApp, SEO), sem login |
| `/painel/contatos` | Pedidos de informação, visita e test drive recebidos, com resposta no WhatsApp |
| `/privacidade` | Como os dados são tratados (texto simples, para revisão jurídica) |
| `/api/track` | Recebe a abertura da página e o clique no WhatsApp (sempre responde 204) |
| `/t/[token]` | **Endereço da etiqueta NFC/QR**: leva ao veículo ligado ou mostra a página neutra da loja |
| `/painel/etiquetas`, `/painel/etiquetas/[id]` | Gerar etiquetas, vincular a veículos, QR Code (PNG e SVG), copiar endereço |
| `/previa/[id]` | Pré-visualização do veículo (rascunho ou publicado): escolha a cor e publique na mesma tela |
| `/robots.txt`, `/sitemap.xml` | Gerados automaticamente |
| `/painel/equipe` | Administrador convida, muda o papel e remove membros |
| `/painel/configuracoes` | Dados e logotipo da loja usados nas páginas públicas |
| `/demo` | Demonstração pública com carro ilustrado e seletor de cor |

## Onde mexer

| O que | Onde |
| --- | --- |
| Nome do sistema (troca global) | `src/config/brand.ts` |
| Plano de teste e limites | `src/config/plans.ts` e colunas de `organizations` |
| Banco, regras e permissões (RLS) | `supabase/migrations/*.sql` |
| Testes do banco | `supabase/tests/rls.test.sql` |
| Regras dos campos do veículo | `src/lib/vehicle-validation.ts` e `src/lib/vehicles.ts` |
| Métricas e contatos | `src/lib/tracking.ts`, `src/lib/client-origin.ts`, `src/app/api/track`, `src/app/v/[slug]/actions.ts`, `src/components/showroom/ContactSection.tsx` |
| Etiquetas e QR Code | `src/app/painel/etiquetas/*`, `src/app/t/[token]/page.tsx`, `src/lib/tags.ts` |
| Compressão das fotos | `src/lib/image-compress.ts` |
| Página pública (visual, galeria, SEO) | `src/components/showroom/*`, `src/lib/showroom.ts`, `src/app/v/[slug]/page.tsx` |
| Quem pode ver o quê no painel | `src/lib/auth/context.ts` e `src/components/shell/nav.ts` |
| Mensagens de erro em português | `src/lib/actions.ts` |

## Segurança (resumo)

- Todo acesso aos dados passa pelo RLS do Postgres: uma loja nunca lê nem altera dados de outra, mesmo alterando IDs ou URLs.
- A chave usada no navegador é a **publishable**. A chave `secret`/`service_role` não é usada em lugar nenhum e **nunca** deve ir para o `.env.local` deste projeto.
- Plano, status da assinatura e limites não podem ser editados pelo usuário (permissão por coluna no banco).
- O endereço provisório serve só para desenvolver: **não grave etiquetas NFC físicas antes de ter o domínio definitivo**.
