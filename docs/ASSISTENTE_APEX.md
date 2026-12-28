# Assistente de ajuda do Apex

A ajuda abre pelo botão redondo no canto direito do painel. No cadastro e na edição de veículo ele sobe para não cobrir a barra "Salvar". Ele responde em tom informal e só com base no guia fixo em `src/lib/apex-help.ts`, que vai inteiro em cada pergunta. **Mudou uma tela do painel? Atualize o guia também.** As instruções de tom e segurança ficam em `src/app/api/apex-help/route.ts`.

A rota exige sessão, recebe a pergunta e até 6 mensagens anteriores da conversa, não acessa tabelas nem Storage da loja e não guarda nada. O histórico fica só no navegador, por até 24 horas.

## Provedor e cota

O modelo configurado é `@cf/google/gemma-4-26b-a4b-it` no Cloudflare Workers AI, usando a API REST diretamente do servidor Next. No plano Workers Free, o serviço inclui uma alocação diária de 10.000 Neurons. Ao esgotá-la, chamadas falham até a renovação diária. No plano Workers Paid, uso acima da alocação pode ser cobrado. Cada pergunta gasta cerca de 40 a 50 Neurons (guia, conversa e resposta), o que dá por volta de 200 por dia na cota gratuita, somando todas as lojas. Consulte a [página oficial de preços](https://developers.cloudflare.com/workers-ai/platform/pricing/) antes de ativar billing.

## Ativação

1. Entre/crie uma conta Cloudflare e abra **AI → Workers AI → Use REST API**.
2. Copie o **Account ID** e crie um API token restrito à conta com as permissões **Workers AI - Read** e **Workers AI - Edit**, exigidas pelo guia REST da Cloudflare. Não use um Global API Key.
3. No Netlify, em **Project configuration → Environment variables**, crie `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_AI_TOKEN`. Marque como segredo o token e mantenha ambos em todos os contextos de deploy. Não use prefixo `NEXT_PUBLIC_`.
4. Localmente, defina os mesmos nomes em `.env.local`. Não compartilhe nem versione o token.
5. Faça deploy e teste perguntas sobre cadastro de veículos, etiquetas e modelos 3D. Perguntas fora do escopo devem receber recusa curta; se a cota estiver esgotada, o chat avisa para tentar mais tarde.

## Escopo e privacidade

O chat não pode consultar veículos, leads, perfil, nome da loja, equipe ou configurações. Ele envia à Cloudflare a pergunta, até 6 mensagens anteriores da mesma conversa e o guia fixo do Apex. Não inclua senhas, tokens, chaves ou dados privados na pergunta. O modelo listado pela Cloudflare indica suporte a zero data retention; isso não substitui a revisão dos termos/controles da conta Cloudflare.
