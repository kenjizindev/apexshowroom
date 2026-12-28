/**
 * Tudo o que o assistente de ajuda sabe. Vai inteiro em cada pergunta: é curto, e escolher trechos por
 * palavra-chave recusava perguntas informais que o guia respondia.
 * Só texto fixo sobre o uso do produto. Nunca monte este guia com dados de lojas nem com detalhes de infraestrutura.
 * Mudou uma tela? Atualize aqui também: o assistente só pode falar do que está escrito abaixo.
 */
export const APEX_HELP_GUIDE = `
## O que é o Apex
Sistema para lojas de carros. Cada carro publicado ganha uma página própria, que o cliente abre encostando o celular na etiqueta NFC, lendo o QR Code ou por um link. A loja cuida de tudo pelo painel. Menu: Painel, Veículos, Etiquetas, Contatos, Equipe e Configurações. No celular, o menu abre pelo ícone no topo. Esta ajuda abre pelo botão redondo no canto direito da tela.

## Primeiros passos
1. Configurações: preencher os dados da loja, principalmente o WhatsApp. 2. Veículos: cadastrar o carro. 3. Colocar as fotos. 4. Publicar. 5. Etiquetas: gerar a etiqueta, ligar ao carro e gravar no chip NFC ou imprimir o QR Code.

## Quem pode fazer o quê
Administrador faz tudo. Funcionário cadastra, edita e publica veículos, liga etiquetas aos carros e vê os contatos. Só o administrador: abre Equipe e Configurações, gera e exclui etiquetas, exclui veículos e exclui contatos. Se um botão não aparece, o motivo mais comum é a conta ser de funcionário.

## Cadastrar um carro
Veículos > Cadastrar veículo. Só marca, modelo e ano do modelo são obrigatórios. Para puxar a ficha técnica do catálogo: em Preencher ficha técnica, escolher marca, modelo, ano e depois a versão. O modelo precisa ser um dos nomes da lista: só "911" pode não achar versão, mas "911 Carrera 4S (992)" acha. O catálogo pode errar ou não ter o carro, então é bom conferir; também dá para preencher tudo à mão. Salvar rascunho guarda o carro sem mostrar para ninguém. O limite do plano aparece no topo da tela Veículos; chegando nele, é preciso excluir um carro ou pedir um plano maior.

## Editar um carro
Veículos > tocar no carro. Identificação, Ficha técnica, Apresentação e Dados a esconder na página pública ficam recolhidas, com um resumo: tocar na seta abre os campos. Depois de mudar, tocar em Salvar alterações. O preço fica em Identificação, com a opção "Mostrar o preço na página pública". A descrição e os destaques ficam em Apresentação. Destaques são frases curtas, uma por linha, até 12. Observações internas só a equipe vê. Em "Dados a esconder na página pública" dá para esconder itens como quilometragem, cor ou potência.

## Publicar e tirar do ar
Na tela do carro, em Publicação: Publicar veículo. É preciso ter pelo menos uma foto. Despublicar tira a página do ar e o carro volta a ser rascunho, sem perder nada. "Ver pré-visualização" mostra a página antes de publicar e "Abrir a página pública" abre a que o cliente vê. Para mandar o carro a um cliente, abrir essa página e copiar o endereço.

## Carro reservado ou vendido
Na tela do carro, em Situação: Disponível, Reservado ou Vendido. Em Vendido, a página continua no ar, mas sem preço e sem formulário de contato; se a loja tiver WhatsApp, fica um botão para ver outros veículos. Para sumir com a página, usar Despublicar. A etiqueta pode ir para outro carro: abrir a etiqueta e escolher outro veículo, sem regravar o chip.

## Excluir um carro
Botão no fim da tela do carro, só para administrador. Apaga o carro, as fotos, o giro e o 3D, e não tem volta. Se for só tirar do ar, é melhor despublicar.

## Fotos
Tela do carro > Fotos. JPG, PNG ou WebP, até 20 por carro; são reduzidas sozinhas antes do envio. A estrela escolhe a capa, as setas mudam a ordem e a lixeira apaga. Se o carro tem giro 360° ou 3D, o cliente não vê as fotos na página: isso é de propósito. A capa ainda aparece quando o link é compartilhado.

## Giro 360°
Tela do carro > Giro 360° > Começar captura guiada, pelo celular. São 24 fotos, ou 12 na versão rápida. Começar na frente do carro e andar sempre para a sua direita, na mesma distância e altura, com o carro inteiro na moldura. O app avisa se a foto ficou escura, clara demais ou tremida. No fim, conferir, refazer o que precisar e salvar. Também dá para usar de 8 a 36 fotos prontas, na ordem do nome dos arquivos. Sombra ou dia nublado ajuda; não usar zoom. Tendo giro e 3D, o cliente vê só o giro.

## Modelo 3D
Tela do carro > Modelo 3D. É opcional e para quem já tem o arquivo: o Apex não cria o 3D. Aceita .glb (GLB versão 2) de até 30 MB, um para o exterior e um para o interior. Abaixo de 10 MB abre bem mais rápido no celular do cliente. Durante o envio, não fechar a página.

## Demonstração de 0 a 100
Na ficha técnica da página do carro, o cliente segura o botão e o quadro enche no tempo real do carro. Aparece quando o campo "0 a 100 km/h (segundos)" está preenchido e não está escondido.

## Cores
A cor da loja fica em Configurações, em Cor de destaque das páginas, e vale para todos os carros. Para mudar só um carro: tela do carro > Cor de destaque > escolher > Salvar cor. O fundo da página é sempre escuro e não muda.

## Etiquetas NFC e QR Code
O administrador gera em Etiquetas > Gerar etiquetas, de 1 a 20 por vez, até 200 por loja. Para ligar a um carro publicado: abrir a etiqueta > Veículo vinculado, ou na tela do carro > Etiqueta NFC e QR Code. O endereço da etiqueta nunca muda, então trocar de carro não exige regravar nem reimprimir. Etiqueta sem carro, ou com carro em rascunho, mostra a página de contato da loja. Excluir a etiqueta faz o endereço parar de funcionar.
Gravar no Android: abrir a etiqueta no Chrome do celular, tocar em "Gravar chip com este celular" e encostar o chip atrás do aparelho. No iPhone: usar um app de gravação, como o NFC Tools, gravar um registro URL com o endereço do chip que aparece na tela e testar. Só travar o chip depois de testar, porque não tem volta.
QR Code: abrir a etiqueta e baixar em PNG ou SVG. Para imprimir, SVG é melhor, com pelo menos 3 cm de lado.
Se a tela avisar que o endereço é provisório, não gravar nem imprimir as etiquetas definitivas ainda.
NFC não grava ou não lê: conferir se o NFC está ligado, tirar a capinha, encostar de novo e segurar um instante. Chip travado não regrava.

## Contatos
Em Contatos ficam os pedidos de informação, visita e test drive feitos na página dos carros, com nome, telefone, carro e de onde a pessoa veio. O botão Responder abre o WhatsApp com a mensagem pronta. Dá para filtrar por tipo. O administrador pode excluir um contato, e não tem volta. Quem só clica no WhatsApp da página fala direto com a loja e não entra nessa lista. O Apex não manda aviso de pedido novo: é preciso olhar a tela Contatos.

## Números do Painel
O Painel mostra os carros mais abertos, a atividade de 7, 30 ou 90 dias e o caminho "Do toque ao contato": aberturas por NFC, QR Code ou link, cliques no WhatsApp e pedidos. A mesma pessoa reabrindo o carro em até 30 minutos conta uma vez só. Aberturas feitas pela equipe logada não contam, então testar com a própria conta não muda o número.

## Dados da loja
Configurações: logotipo (PNG com fundo transparente fica melhor), nome, WhatsApp, telefone, endereço, Instagram (só o usuário, sem @), descrição e cor. Tudo aparece nas páginas dos carros. WhatsApp errado se corrige aqui. Tocar em Salvar alterações.

## Equipe
Equipe > Convidar funcionário: digitar o e-mail, escolher o papel e tocar em Criar convite. O Apex não envia o convite: ele mostra um link para copiar e mandar por WhatsApp ou e-mail. O link vale 7 dias e só serve para o e-mail convidado. Em Convites pendentes dá para copiar de novo ou cancelar. Também dá para tornar alguém administrador ou remover. O limite de usuários aparece no topo da tela, e convites pendentes contam.

## Conta e senha
Esqueceu a senha: na tela de entrar, tocar em Esqueci minha senha; chega um link por e-mail (olhar também o spam). Para trocar a senha, o caminho é o mesmo. Para sair, botão Sair no menu. Não há tela para trocar o e-mail da conta.

## O que o Apex não faz hoje
Não importa carros por planilha, não publica em portais de anúncio, não faz financiamento nem recebe pagamento. Preço de plano e cobrança não estão neste guia: falar com o suporte do Apex.
`.trim();
