/** Curated product help only. Never build this context from tenant records or user-generated content. */
export const APEX_HELP_DOCUMENTS = [
  {
    title: "Visão geral",
    text: "Apex Showroom é um sistema para lojas de veículos. O painel permite cadastrar carros, organizar a equipe, criar etiquetas NFC e QR, acompanhar contatos e métricas. Cada veículo publicado tem uma página pública que pode ser aberta pelo endereço do carro, NFC ou QR.",
    keywords: ["apex", "showroom", "sistema", "painel", "começar", "visão geral", "funciona"],
  },
  {
    title: "Cadastrar e publicar veículos",
    text: "No painel, abra Veículos e escolha Cadastrar veículo. Informe marca, modelo e ano para procurar versões e ficha técnica no catálogo. Revise os dados porque catálogo pode faltar ou divergir. Complete preço, descrição e fotos. Salve como rascunho e publique quando os dados estiverem prontos. O limite atual é 50 veículos por loja.",
    keywords: ["veículo", "carro", "cadastrar", "modelo", "ano", "versão", "ficha", "publicar", "rascunho", "limite", "50"],
  },
  {
    title: "Fotos e página do veículo",
    text: "A página pública é /v/ seguido pelo endereço do veículo. Fotos são enviadas pela edição do veículo. Uma foto de capa aparece primeiro; a galeria aceita até 20 fotos por veículo. Se o veículo tiver giro 360° ou modelo 3D, a página do cliente mostra só um deles, sem as fotos. Se tiver os dois, aparece só o giro 360°; ao remover o giro, o 3D volta, e sem nenhum dos dois voltam as fotos. Preço, ficha técnica e links de contato dependem das informações salvas e das opções de exibição escolhidas.",
    keywords: ["foto", "galeria", "capa", "página", "público", "endereço", "preço", "informações"],
  },
  {
    title: "Modelos 3D GLB",
    text: "Na edição do veículo, a área Modelos 3D reais permite enviar os arquivos GLB de exterior e interior separadamente. O limite é 30 MB por arquivo. Sem modelo 3D nem giro 360°, a página pública mostra a galeria de fotos no lugar. Arquivos com menos de 10 MB abrem mais rápido no celular do cliente. O arquivo precisa ser GLB versão 2. O upload vai direto ao Supabase Storage com autorização temporária; não coloque a chave do Supabase em arquivos GLB.",
    keywords: ["3d", "glb", "modelo", "exterior", "interior", "upload", "arquivo", "30 mb", "storage"],
  },
  {
    title: "Giro 360° com fotos",
    text: "Abra o veículo pelo celular e, em Giro 360°, toque em Começar captura guiada. São 24 fotos (ou 12 na versão rápida): comece na frente do carro e ande sempre para a sua direita, na mesma distância e altura, com o carro inteiro na moldura e as rodas na linha. A foto anterior aparece em transparência para alinhar. O app avisa se a foto ficou escura, clara demais ou tremida. No fim, confira o giro, refaça a foto que precisar e salve. Também dá para usar de 8 a 36 fotos prontas, na ordem dos nomes dos arquivos. Prefira sombra ou dia nublado e não use zoom.",
    keywords: ["360", "giro", "girar", "volta", "câmera", "fotografar", "captura", "guiada", "tirar fotos"],
  },
  {
    title: "Etiquetas NFC e QR",
    text: "Abra Etiquetas no painel para criar, vincular e imprimir etiquetas QR. Cada etiqueta tem um endereço fixo. Para NFC, abra a etiqueta no Chrome de um celular Android e use Gravar chip com este celular; no iPhone ou em outro navegador, grave o endereço com um aplicativo de gravação NFC. Uma etiqueta deve ser ligada a um veículo publicado para abrir a página dele; sem vínculo, mostra uma página neutra. O limite configurado é 200 etiquetas por loja.",
    keywords: ["etiqueta", "nfc", "qr", "chip", "gravar", "vincular", "imprimir", "200"],
  },
  {
    title: "Contatos e métricas",
    text: "Os visitantes podem pedir informações ou agendar visita/test drive pela página do veículo e precisam autorizar o contato. Os pedidos aparecem em Contatos. Métricas registram abertura de página, clique de WhatsApp e origem NFC, QR ou link direto. A equipe da própria loja não deve contar como visita.",
    keywords: ["contato", "lead", "visita", "test drive", "whatsapp", "métrica", "visualização", "origem"],
  },
  {
    title: "Equipe e acesso",
    text: "Para trazer um funcionário para dentro do Apex, o administrador da loja deve abrir Equipe no painel e enviar um convite para o e-mail da pessoa. Depois que ela aceitar e criar ou acessar a conta, passa a aparecer como membro da equipe. Funcionários podem trabalhar nos veículos e etiquetas conforme as permissões do sistema; configurações da loja e gerenciamento da equipe são restritas ao administrador. Cada usuário só deve acessar os dados da própria loja. Se a opção de convidar não aparecer, confirme que sua conta é administradora da loja.",
    keywords: ["equipe", "funcionário", "funcionarios", "colaborador", "colaboradores", "administrador", "convite", "convidar", "adicionar", "incluir", "trazer", "cadastrar", "acesso", "entrar", "adicionar pessoa", "chamar para equipe", "dentro do apex", "para cá", "pra ca", "permissão", "usuário"],
  },
  {
    title: "Supabase, Netlify e publicação",
    text: "O Supabase guarda autenticação, banco e arquivos; o Netlify publica a aplicação. Variáveis NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY e NEXT_PUBLIC_SITE_URL podem estar no ambiente do app. SUPABASE_SECRET_KEY e TRACKING_SECRET são apenas server-side e não podem começar com NEXT_PUBLIC_. Depois de mudar variáveis no Netlify, publique um novo deploy. Migrations SQL existentes não devem ser reaplicadas sem instrução específica.",
    keywords: ["supabase", "netlify", "deploy", "publicar", "variável", "chave", "secret", "migration", "sql", "erro"],
  },
  {
    title: "Limites do assistente",
    text: "Este assistente explica somente o uso do Apex Showroom com base neste guia. Ele não acessa veículos cadastrados, contatos, dados ou configurações de nenhuma loja, não executa ações no painel e não deve pedir senhas, tokens ou chaves. Para um caso específico da conta, fale com o administrador da loja.",
    keywords: ["assistente", "chatbot", "dados", "privacidade", "senha", "token", "chave", "segurança"],
  },
] as const;

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Select only relevant fixed help documents. The user's message is never stored or added to this corpus. */
export function getRelevantApexHelp(question: string): string[] {
  const q = normalize(question);
  // Common conversational words add noise and used to hide short informal requests
  // such as "trazer meu funcionário pra cá" from the fixed help corpus.
  const stopWords = new Set(["como", "posso", "quero", "meu", "minha", "para", "pra", "aqui", "ca", "dentro", "que", "um", "uma", "por", "favor", "faz", "fazer", "tem", "ter", "consigo", "gostaria", "preciso", "sobre", "onde", "qual", "isso", "esse", "essa", "com", "sem", "no", "na", "do", "da", "dos", "das", "os", "as", "e"]);
  const qWords = new Set(q.split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !stopWords.has(word)));
  return APEX_HELP_DOCUMENTS
    .map((doc) => {
      // Match against curated aliases and title, not every word in prose; this keeps
      // retrieval focused while making informal synonyms explicit and maintainable.
      const terms = [doc.title, ...doc.keywords].flatMap((term) => normalize(term).split(/[^a-z0-9]+/)).filter((term) => term.length > 2);
      const score = new Set(terms).size ? [...new Set(terms)].reduce((sum, term) => sum + (qWords.has(term) ? 1 : 0), 0) : 0;
      return { doc, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ doc }) => `## ${doc.title}\n${doc.text}`);
}
