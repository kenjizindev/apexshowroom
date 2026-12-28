# Revisão e operação de segurança

## Mudanças aplicadas

- Contatos e métricas não aceitam mais chamadas `anon`/`authenticated` diretamente nos RPCs. O Next chama esses RPCs com uma chave Supabase exclusiva do servidor. A validação de consentimento, formato, veículo publicado, deduplicação e limite continua no banco.
- O HMAC de visitante usa `TRACKING_SECRET` obrigatório e o IP de conexão entregue pelo Netlify em produção. O app não guarda o IP. O `X-Forwarded-For` controlável pelo cliente não é usado em produção.
- As rotas de alteração exigem `Origin` igual à origem do app. Uploads exigem `Content-Length` e rejeitam tamanhos acima dos limites antes de ler o formulário; upload GLB verifica versão e comprimento declarado.
- GLBs vão do navegador direto ao Supabase Storage por URL de upload temporária. O servidor autoriza o caminho com a sessão/RLS e valida o arquivo após o upload; o GLB não atravessa o limite de payload do Netlify.
- O chat de ajuda só recebe a pergunta atual e trechos de uma base estática do Apex. A rota verifica autenticação, não consulta banco/Storage de tenant, não persiste o chat e não envia dados da loja ao modelo.
- Storage valida que o caminho pertence a uma loja do usuário e, em arquivos de veículo, a um veículo existente daquela loja. O banco impõe o limite de 36 quadros 360° inclusive em uploads paralelos.
- Links de autenticação/convite usam `NEXT_PUBLIC_SITE_URL` confiável; em produção, configure HTTPS. Cabeçalhos incluem `nosniff`, política de referrer, bloqueio de framing, câmera só no próprio site (captura do giro 360°), microfone e localização bloqueados e HSTS.

## Configuração necessária antes do próximo deploy

1. No Supabase SQL Editor, aplique **somente** `supabase/migrations/20261209100000_enable_server_tracking_rpcs.sql` depois das migrations existentes.
2. Em Netlify → Project configuration → Environment variables, adicione `SUPABASE_SECRET_KEY` usando a chave Secret do Supabase. Se o projeto ainda expõe apenas a chave antiga, `SUPABASE_SERVICE_ROLE_KEY` também é aceita. Marque para todos os contextos de deploy. Essa chave nunca deve ter `NEXT_PUBLIC_` no nome.
3. Adicione `TRACKING_SECRET` com pelo menos 32 bytes aleatórios e `NEXT_PUBLIC_SITE_URL` com a URL HTTPS definitiva. Para gerar o segredo localmente: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Repita as mesmas variáveis em `.env.local` para desenvolvimento.
4. Publique o código e teste login, envio de contato, métricas, logotipo, fotos e GLB.
5. Depois que o deploy novo estiver ativo e esses testes passarem, aplique `supabase/migrations/20261209110000_revoke_browser_tracking_rpcs.sql`. Essa etapa corta o acesso direto pela chave pública.

Se a chave server-only estiver ausente, a página pública continua abrindo, mas os novos contatos e métricas retornam indisponibilidade/sem registro. Não aplique a segunda migration antes do deploy novo.

## Limites que continuam importantes

- Os buckets de mídia são públicos para leitura, requisito das páginas de carro. Armazene ali apenas imagens, quadros e modelos que podem ser vistos por qualquer visitante; não envie documentos privados.
- CSP com nonce ainda não foi ligada: o Next precisa gerar nonce por resposta. O `model-viewer` já é servido pelo próprio app, com versão fixa no `package.json`. Uma CSP mal ajustada pode quebrar scripts, o modelo e o cache das páginas. O passo recomendado é implantar CSP com nonce e teste de todas as telas.
- Limites por visitante elevam o custo de spam, mas não substituem proteção de borda contra tráfego distribuído. Configure rate limit/WAF no provedor quando houver disponibilidade no plano. A configuração de autenticação, SMTP, MFA e backups do Supabase também deve ser revisada no painel da conta.
- A assinatura de imagem confere o formato real básico; o app não reprocessa/decodifica a imagem no servidor. Os tipos aceitos são JPEG, PNG e WebP, sem SVG.

## Revisão de segurança

RLS continua sendo a barreira de isolamento das tabelas. Proxy serve para renovação de sessão e redirecionamento otimista; cada ação protegida também verifica sessão, papel, organização e RLS perto dos dados. Consulte o checklist oficial do [Supabase](https://supabase.com/docs/guides/security/production-checklist), a documentação de [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), o guia de produção do [Next.js](https://nextjs.org/docs/app/guides/production-checklist) e o checklist OWASP de [upload de arquivos](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet).
