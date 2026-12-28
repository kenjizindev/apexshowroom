# Assistente de ajuda do Apex

A ajuda abre pelo item **Ajuda** no menu do painel (no celular, pelo ícone no topo). Ele responde somente perguntas cobertas pela base estática em `src/lib/apex-help.ts`. A rota requer sessão autenticada, usa no máximo três trechos de ajuda selecionados por palavras da pergunta, não acessa tabelas/Storage da loja e não guarda o histórico. O navegador mantém as mensagens apenas na tela atual.

## Provedor e cota

O modelo configurado é `@cf/google/gemma-4-26b-a4b-it` no Cloudflare Workers AI, usando a API REST diretamente do servidor Next. No plano Workers Free, o serviço inclui uma alocação diária de 10.000 Neurons. Ao esgotá-la, chamadas falham até a renovação diária. No plano Workers Paid, uso acima da alocação pode ser cobrado. Consulte a [página oficial de preços](https://developers.cloudflare.com/workers-ai/platform/pricing/) antes de ativar billing.

## Ativação

1. Entre/crie uma conta Cloudflare e abra **AI → Workers AI → Use REST API**.
2. Copie o **Account ID** e crie um API token restrito à conta com as permissões **Workers AI - Read** e **Workers AI - Edit**, exigidas pelo guia REST da Cloudflare. Não use um Global API Key.
3. No Netlify, em **Project configuration → Environment variables**, crie `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_AI_TOKEN`. Marque como segredo o token e mantenha ambos em todos os contextos de deploy. Não use prefixo `NEXT_PUBLIC_`.
4. Localmente, defina os mesmos nomes em `.env.local`. Não compartilhe nem versione o token.
5. Faça deploy e teste perguntas sobre cadastro de veículos, etiquetas e modelos 3D. Perguntas fora do escopo devem receber recusa curta; se a cota estiver esgotada, o chat avisa para tentar mais tarde.

## Escopo e privacidade

O chat não pode consultar veículos, leads, perfil, nome da loja, equipe ou configurações. Ele envia à Cloudflare apenas a pergunta mais recente do usuário e trechos fixos de ajuda do Apex. Não inclua senhas, tokens, chaves ou dados privados na pergunta. O modelo listado pela Cloudflare indica suporte a zero data retention; isso não substitui a revisão dos termos/controles da conta Cloudflare.
