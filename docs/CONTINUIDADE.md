# RESUMO DE CONTINUIDADE DO PROJETO (fim da Fase 6)

## O que foi implementado
- **Fases 1 a 5** (mantidas): painel, login, empresas, equipe, RLS, veículos, fotos, showroom público, pré-visualização, etiquetas NFC e QR Code.
- **Fase 6**:
  - **Métricas:** registro da abertura da página (só depois que ela carrega no navegador), do clique no WhatsApp e da origem do acesso (NFC, QR ou link direto), sem cookies de rastreamento e sem guardar IP. Identificador anônimo diário, uma abertura por visitante a cada 30 minutos, limite de 60 eventos por minuto, robôs e a equipe da loja logada não contam, pré-visualização não conta.
  - **Contatos:** formulários "Pedir informações" e "Agendar visita" (visita ou test drive, data e período) na página pública, com consentimento obrigatório, validação no servidor e no banco, campo-isca contra robôs, no máximo 3 pedidos por visitante por hora, repetição em 10 minutos aceita sem duplicar, e bloqueio em veículo vendido ou em rascunho.
  - **Tela Contatos** no painel (filtros, telefone formatado, veículo, origem, botão Responder no WhatsApp, exclusão só pelo administrador).
  - **Dashboard com dados reais:** visualizações, contatos, cliques, origens, gráfico diário, veículos mais acessados e atividade recente.
  - **Página `/privacidade`** descrevendo o que é guardado.

## Arquivos criados na Fase 6
- `supabase/migrations/20261123120000_tracking_and_leads.sql` (`track_event`, `submit_lead`, índices)
- `src/lib/{tracking,client-origin}.ts`, `src/app/api/track/route.ts`, `src/app/v/[slug]/actions.ts`
- `src/components/showroom/{ViewTracker,WhatsAppLink,ContactSection}.tsx`
- `src/app/painel/contatos/{page.tsx,actions.ts}`, `src/app/privacidade/page.tsx`

## Arquivos modificados
`supabase/tests/rls.test.sql` (132 verificações), `src/components/showroom/VehicleShowroom.tsx` (rastreio, formulários, WhatsApp contado, ficha técnica só com 2 ou mais linhas), `src/lib/tags.ts` (`?via=nfc|qr`), `src/app/painel/etiquetas/*` (dois endereços por etiqueta; QR com `?via=qr`), `src/app/t/[token]/page.tsx` (leva a origem até a página), `src/lib/format.ts`, `src/components/shell/nav.ts`, `src/app/robots.ts`, `.env.example` (`TRACKING_SECRET`), `README.md`, `docs/SUPABASE.md`.

## Tecnologias e versões
Sem pacotes novos. Next.js 16.4.6, React 19.3.1, TypeScript 5.9.x, Tailwind 4.3.5, supabase-js 2.119, zod 4.6, qrcode 1.5.4.

## Decisões arquiteturais
- **Privacidade por padrão:** o identificador do visitante é um HMAC (dia + IP + navegador, com segredo do servidor) cortado em 16 caracteres. Nada de IP no banco, sem cookies de rastreamento.
- **Quem decide é o banco:** `track_event` e `submit_lead` (security definer, abertas a visitantes) validam, limitam, deduplicam e gravam. O visitante não tem acesso a nenhuma tabela.
- **Origem NFC/QR:** o endereço do chip termina em `?via=nfc` e o do QR Code em `?via=qr`. `/t/<token>` leva a origem à página, que a lê, guarda na visita (sessionStorage) e **apaga da barra de endereço**, para que links compartilhados saiam limpos. Origem só vale se a etiqueta existir e for da mesma loja; senão vira "link direto".
- **Contagem só quando a página abre de verdade:** aviso enviado pelo navegador depois do carregamento (não no redirecionamento), e o sistema nunca afirma detectar a aproximação NFC.
- **Equipe da loja logada não conta como visita**, e a pré-visualização também não.
- A página pública continua em cache (ISR); o formulário é uma Server Action e os avisos de métrica vão por `/api/track`, por isso o cache não atrapalha.

## Configurações externas pendentes (você)
Rodar a migration 7. Preencher `TRACKING_SECRET` no `.env.local` (e na Vercel, em produção). **Regravar chips e reimprimir QR Codes** feitos antes desta fase, se existirem, com os endereços novos (`?via=`). Revisar `/privacidade` com um advogado.

## Como foi testado e o que NÃO foi
- Testado: 132 verificações de SQL; 26 passos no navegador para métricas e contatos (origens NFC, QR e direto separadas, URL limpa, sem recontar ao recarregar, robô, equipe e pré-visualização não contam, envio de outro site recusado, clique no WhatsApp herda a origem, consentimento, telefone e data inválidos, campo-isca, limite por visitante, painel de contatos, filtros, resposta no WhatsApp, exclusão, funcionário sem excluir, isolamento, dashboard com números certos, vendido sem formulário) e as regressões das fases anteriores. Contra PostgreSQL 16 e PostgREST 16.6 reais, com Auth e Storage **simulados**.
- **Não testado:** envio de métricas por celulares e navegadores reais, bloqueadores de anúncio (podem impedir a contagem), comportamento atrás de proxy/CDN em produção (o IP chega por `x-forwarded-for`), carga e volume.

## Problemas conhecidos
- Bloqueadores de anúncio e modo privado podem impedir a contagem de parte das visitas (os números são um piso, não um total exato).
- Quem copiar o endereço do chip (`?via=nfc`) e compartilhar o link inflaria "NFC"; o endereço sem `?via` é o de uso comum e conta como link direto.
- Não há aviso por e-mail ou WhatsApp automático quando chega um contato: a loja vê em *Contatos* (notificações podem entrar numa evolução).
- O texto de `/privacidade` é um modelo técnico e precisa de revisão jurídica.
- Sem tipos gerados do banco ainda.

## Próxima etapa exata
**Fase 7, segurança e preparação comercial:** revisão de permissões e do RLS (rodar o roteiro de testes no projeto Supabase de verdade), cabeçalhos de segurança, limites e proteção dos formulários públicos em produção, testes automatizados do que ficou manual, otimização de desempenho e imagens, política de exclusão de conta, documentação final e roteiro de deploy na Vercel (variáveis de ambiente, domínio definitivo, SMTP, backups).

## Como continuar em uma nova conversa
Envie este arquivo e o `README.md` e peça: "Continue o Apex Showroom pela Fase 7". Anexe o .zip da Fase 6 ou, no mínimo, `supabase/migrations/*`, `src/lib/tracking.ts` e `src/components/showroom/VehicleShowroom.tsx`.
