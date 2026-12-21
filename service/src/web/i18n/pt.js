// Textos em português do Brasil do serviço de estatísticas. Cada chave daqui existe também em en.js (um teste confere).
const contactOf = ({ email }) => (email ? `<a href="mailto:${email}">${email}</a>` : 'a página de issues do repositório do código');
const operatorOf = ({ name }) => name || 'o mantenedor do app Tennis';

const privacy = (operator) => [
  {
    title: 'Quem é o responsável',
    paragraphs: [
      `O Tennis Stats é um serviço gratuito mantido por ${operatorOf(operator)}, controlador dos seus dados. Para perguntar qualquer coisa sobre seus dados ou exercer seus direitos, escreva para ${contactOf(operator)}.`,
    ],
  },
  {
    title: 'O que guardamos',
    paragraphs: [
      'Seu email, para enviar os links de entrada, e o nome que você escolher. Nada além disso sobre você: nenhuma senha, telefone, endereço ou data de nascimento.',
      'As partidas que você envia: o placar, cada ponto, as estatísticas, os tempos, passos, distância e calorias lidos do arquivo da atividade, e o nome do adversário se você digitar um. O arquivo em si é lido e descartado; só o relatório tirado dele fica guardado.',
      'A frequência cardíaca e as posições na quadra medidas pelo GPS do relógio são dados de saúde e de localização. Elas só são guardadas se você der o consentimento separado para isso. Sem ele, toda partida é salva sem elas.',
      'Cookies que o serviço precisa para funcionar: um da sua sessão, um que protege os formulários, o do idioma e, quando houver anúncios, o da sua escolha sobre eles. Nenhum deles segue você em outros sites.',
    ],
  },
  {
    title: 'Para que, e com qual base legal',
    paragraphs: [
      'Seu email, nome e partidas são usados só para prestar o serviço que você pediu (LGPD, artigo 7º, V; GDPR, artigo 6(1)(b)).',
      'A frequência cardíaca e o GPS só são guardados com o seu consentimento específico e destacado (LGPD, artigo 11, I; GDPR, artigo 9(2)(a)), que você pode retirar a qualquer momento na sua conta.',
      'Os anúncios, quando existirem, só aparecem se você aceitar (consentimento). Se recusar, nenhum anúncio e nenhum cookie de anúncio é carregado.',
    ],
  },
  {
    title: 'Quem mais trata seus dados',
    paragraphs: [
      'Seus dados nunca são vendidos, alugados ou compartilhados para marketing. Estes fornecedores os tratam só para o serviço funcionar: Oracle Cloud (o servidor, no Brasil), Tailscale (a conexão cifrada até o servidor), Cloudflare R2 (backups cifrados) e um provedor de email (Brevo) que entrega os links de entrada.',
      'Se os anúncios forem ligados e você os aceitar, o Google AdSense os exibe e pode usar cookies conforme a política dele (policies.google.com/technologies/ads). Os dados podem então ser tratados fora do Brasil.',
    ],
  },
  {
    title: 'Por quanto tempo',
    paragraphs: [
      'Seus dados ficam até você apagá-los. Apagar uma partida ou a conta remove tudo do banco na hora; os backups cifrados se renovam e esquecem em até 32 dias. Os links de entrada valem 15 minutos e as sessões, 30 dias.',
    ],
  },
  {
    title: 'Seus direitos',
    paragraphs: [
      'Na sua conta você pode ver e corrigir seu nome, baixar tudo o que guardamos num arquivo só, retirar o consentimento dos dados de saúde (a frequência cardíaca e o GPS saem então de todas as partidas salvas) e apagar a conta com todos os dados. Você também pode reclamar à autoridade de proteção de dados (a ANPD, no Brasil, ou a do seu país).',
    ],
  },
  {
    title: 'Segurança e idade',
    paragraphs: [
      'As conexões usam HTTPS, a entrada não tem senha e só guardamos o hash dos links de entrada e das sessões. O serviço é para pessoas com 16 anos ou mais.',
      'Se esta política mudar, você vai ler e aceitar de novo antes de continuar.',
    ],
  },
];

const terms = (operator) => [
  {
    title: 'O serviço',
    paragraphs: [
      `O Tennis Stats guarda as partidas que você registra com o app Tennis nos relógios Garmin e mostra o histórico, a evolução e as comparações. É gratuito, mantido por ${operatorOf(operator)}, e o código é aberto sob a licença MIT.`,
    ],
  },
  {
    title: 'Sua conta',
    paragraphs: [
      'Você entra com um link enviado ao seu email; mantenha o acesso a esse email seguro. Envie só arquivos de atividades que são suas. Se digitar o nome de um adversário, use um nome com que ele concordaria, ou um apelido.',
    ],
  },
  {
    title: 'Uso correto',
    paragraphs: ['Não tente quebrar, sobrecarregar ou usar mal o serviço, nem chegar aos dados de outras pessoas. Contas que fizerem isso podem ser encerradas.'],
  },
  {
    title: 'Sem garantia',
    paragraphs: [
      'O serviço é oferecido como está, sem garantia de disponibilidade ou exatidão, e pode mudar ou acabar. Guarde sua própria cópia do que for importante: a exportação na sua conta entrega todos os seus dados a qualquer momento.',
    ],
  },
  {
    title: 'Lei',
    paragraphs: ['Estes termos seguem as leis do Brasil. Dúvidas: escreva para ' + contactOf(operator) + '.'],
  },
];

export default {
  locale: 'pt-BR',
  htmlLang: 'pt-BR',
  brand: 'Tennis Stats',
  skip: 'Pular para o conteúdo',
  switchLanguage: 'English',
  switchLanguageLabel: 'Switch the language to English',
  themeLight: 'Claro',
  themeDark: 'Escuro',

  nav: { label: 'Principal', history: 'Histórico', upload: 'Enviar', account: 'Conta' },
  footer: {
    note: 'O Tennis Stats é gratuito e de código aberto. Seus dados nunca são vendidos.',
    privacy: 'Privacidade',
    terms: 'Termos',
    ads: 'Preferências de anúncios',
    viewer: 'Visualizador gratuito',
    source: 'Código fonte',
  },
  units: { minutes: (value) => `${value} min`, none: 'sem dado' },

  home: {
    title: 'Cada partida que você joga, guardada e comparada',
    lead: 'Guarde os relatórios das partidas que você registra com o app Tennis no seu relógio Garmin, acompanhe como seu jogo muda com o tempo e compare partidas lado a lado.',
    signIn: 'Entrar com seu email',
    viewer: 'Abrir um arquivo sem conta',
    privacy: 'Sem senha. A frequência cardíaca e o GPS só são guardados se você deixar. Seus dados nunca são vendidos.',
    features: [
      { title: 'Histórico', text: 'Todas as partidas e treinos numa lista, com filtros por data, adversário e resultado.' },
      { title: 'Evolução', text: 'Pontos ganhos, primeiro saque e break points ao longo das suas últimas partidas.' },
      { title: 'Comparar', text: 'Escolha duas ou mais partidas e veja cada estatística lado a lado.' },
    ],
  },

  login: {
    title: 'Entrar',
    lead: 'Digite seu email e enviamos um link que faz você entrar. Na primeira vez, ele também cria sua conta.',
    emailLabel: 'Email',
    send: 'Enviar o link',
    noPassword: 'Não há senha para lembrar. O link funciona uma vez, por 15 minutos.',
    sentTitle: 'Veja seu email',
    sentText: (email) => `Enviamos um link de entrada para <b>${email}</b>. Abra o link neste aparelho para continuar.`,
    sentHint: 'Não chegou nada em alguns minutos? Veja a pasta de spam, ou peça um novo link.',
    verifyTitle: 'Entrar no Tennis Stats',
    verifyText: 'Toque no botão para terminar de entrar neste aparelho.',
    verifyButton: 'Entrar',
    invalidTitle: 'Este link não funciona mais',
    invalidText: 'Os links de entrada funcionam uma vez e só por 15 minutos. Peça um novo.',
    again: 'Pedir um novo link',
  },
  email: {
    subject: 'Seu link de entrada no Tennis Stats',
    body: (link) => `Olá,\n\nAbra este link para entrar no Tennis Stats. Ele funciona uma vez, por 15 minutos:\n\n${link}\n\nSe você não pediu, ignore esta mensagem: ninguém entra sem abrir o link.\n`,
    preheader: 'Seu link para entrar. Ele funciona uma vez, por 15 minutos.',
    title: 'Entre no Tennis Stats',
    lead: 'Toque no botão abaixo para entrar. Na primeira vez, ele também cria sua conta.',
    button: 'Entrar',
    validity: 'O link funciona uma vez, por 15 minutos.',
    fallback: 'O botão não funciona? Copie este link no navegador:',
    ignore: 'Não pediu? Ignore esta mensagem: ninguém entra sem abrir o link.',
    tagline: 'Placar e estatísticas das partidas do seu dispositivo Garmin, salvos e comparados.',
    site: 'Abrir o Tennis Stats',
    privacy: 'Privacidade',
    source: 'Código aberto no GitHub',
  },

  welcome: {
    title: 'Olá',
    lead: 'Duas escolhas rápidas antes da sua primeira partida.',
    nameLabel: 'Seu nome',
    nameHint: 'Aparece nos seus relatórios como dono do relógio. Um primeiro nome ou apelido basta.',
    termsTitle: 'Termos de uso',
    termsLabel: 'Li e aceito os <a href="/terms" target="_blank">termos de uso</a> e a <a href="/privacy" target="_blank">política de privacidade</a>.',
    healthTitle: 'Frequência cardíaca e GPS (opcional)',
    healthText: [
      'Os arquivos das suas atividades trazem sua frequência cardíaca e as posições na quadra medidas pelo GPS do relógio. A lei trata esses dados como sensíveis, de saúde e de localização.',
      'Com o seu consentimento, o Tennis Stats guarda esses dados para que os relatórios mostrem os gráficos de frequência cardíaca e o mapa da quadra. Sem ele, suas partidas são salvas sem esses dados, e todo o resto funciona igual.',
    ],
    healthLabel: 'Consinto que o Tennis Stats guarde a frequência cardíaca e as posições de GPS na quadra das partidas que eu enviar.',
    healthNote: 'Você pode mudar isso a qualquer momento na sua conta. Retirar o consentimento apaga esses dados de todas as partidas salvas.',
    submit: 'Começar',
  },

  upload: {
    title: 'Salvar partidas',
    lead: 'Solte os arquivos que o Garmin Connect exporta, uma partida ou várias de uma vez.',
    dropTitle: 'Solte os arquivos .fit ou .zip aqui',
    dropOr: 'ou',
    choose: 'Escolher arquivos',
    opponentLabel: 'Adversário (opcional)',
    opponentHint: 'Vale para todas as partidas deste envio. Dá para mudar depois em cada partida.',
    submit: 'Salvar',
    busy: 'Lendo os arquivos...',
    healthOn: 'A frequência cardíaca e o GPS serão guardados, como você permitiu.',
    healthOff: 'A frequência cardíaca e o GPS não serão guardados. Você pode permitir na sua conta.',
    resumed: 'Até 10 arquivos de até 5 MB cada. As partes de uma partida retomada viram uma partida só.',
    resultTitle: 'Envio concluído',
    saved: (count) => (count === 1 ? '1 atividade salva' : `${count} atividades salvas`),
    duplicates: (count) => (count === 1 ? '1 atividade já estava salva' : `${count} atividades já estavam salvas`),
    failed: (count) => (count === 1 ? '1 arquivo não pôde ser salvo' : `${count} arquivos não puderam ser salvos`),
    open: (id) => `Abrir a atividade ${id}`,
    another: 'Enviar mais',
    savedOne: 'Partida salva.',
    duplicateOne: 'Você já tinha salvo esta atividade; aqui está ela.',
  },

  history: {
    title: 'Histórico',
    lead: 'Suas partidas e treinos salvos, dos mais novos aos mais antigos.',
    upload: 'Salvar partidas',
    filters: 'Filtros',
    from: 'De',
    to: 'Até',
    kind: 'Tipo',
    kinds: { '': 'Todos', match: 'Partidas', practice: 'Treinos' },
    result: 'Resultado',
    results: { '': 'Todos', won: 'Vitória', lost: 'Derrota', open: 'Não terminada' },
    opponent: 'Adversário',
    apply: 'Aplicar',
    clear: 'Limpar',
    trendsTitle: 'Evolução',
    trendsHint: 'Seus números nas partidas desta lista, a mais antiga à esquerda.',
    trendSummary: (first, last) => `de ${first} para ${last}`,
    listTitle: (count) => (count === 1 ? '1 atividade' : `${count} atividades`),
    compareHint: 'Marque duas ou mais e toque em Comparar.',
    compare: 'Comparar',
    pick: 'Escolher para a comparação',
    practice: 'Treino',
    versus: (name) => `Contra ${name}`,
    resultLabels: { won: 'Vitória', lost: 'Derrota', open: 'Não terminada', practice: 'Treino' },
    empty: 'Nenhuma partida salva ainda. Exporte uma partida do Garmin Connect e salve aqui.',
    noResults: 'Nenhuma atividade com estes filtros.',
    deleted: 'A partida foi apagada.',
    uploadedMany: (count) => `${count} atividades salvas.`,
  },

  metrics: {
    pointsWon: 'Pontos ganhos',
    firstServeIn: 'Primeiro saque dentro',
    firstServeWon: 'Pontos ganhos no primeiro saque',
    secondServeWon: 'Pontos ganhos no segundo saque',
    serviceGamesWon: 'Games de saque ganhos',
    breakPointsConverted: 'Break points convertidos',
    breakPointsSaved: 'Break points salvos',
    aces: 'Aces',
    winners: 'Winners',
    doubleFaults: 'Duplas faltas',
    errors: 'Erros',
    minutes: 'Duração',
    success: 'Aproveitamento',
    shots: 'Golpes',
  },

  compare: {
    title: 'Comparação',
    lead: 'Seus números em cada partida, o melhor de cada linha em verde.',
    back: 'Voltar ao histórico',
    metric: 'Estatística',
    best: 'melhor',
    tooFew: 'Escolha de duas a seis das suas atividades para comparar.',
  },

  match: {
    title: 'Relatório da partida',
    back: 'Voltar ao histórico',
    opponentLabel: 'Adversário',
    rename: 'Salvar o nome',
    renamed: 'Nome salvo.',
    noHealth: 'Salva sem frequência cardíaca e GPS.',
    deleteTitle: 'Apagar esta partida',
    deleteText: 'A partida e o relatório dela são apagados de vez.',
    deleteButton: 'Apagar a partida',
  },

  account: {
    title: 'Conta',
    profileTitle: 'Perfil',
    emailLabel: 'Email',
    nameLabel: 'Seu nome',
    save: 'Salvar',
    saved: 'Salvo.',
    healthTitle: 'Frequência cardíaca e GPS',
    healthOn: (date) => `Você permitiu que o Tennis Stats guardasse esses dados em ${date}.`,
    healthOff: 'Não guardados: suas partidas são salvas sem frequência cardíaca e GPS.',
    grant: 'Permitir frequência cardíaca e GPS',
    grantNote: 'Só as partidas que você enviar daqui em diante guardam esses dados. Consinto que o Tennis Stats guarde a frequência cardíaca e as posições de GPS na quadra das partidas que eu enviar.',
    withdraw: 'Retirar o consentimento',
    withdrawWarning: 'Retirar apaga a frequência cardíaca e o GPS de todas as partidas salvas de uma vez. Não dá para desfazer.',
    granted: 'A frequência cardíaca e o GPS serão guardados daqui em diante.',
    withdrawn: 'Consentimento retirado: a frequência cardíaca e o GPS saíram de todas as suas partidas.',
    dataTitle: 'Seus dados',
    dataText: 'Baixe tudo o que o Tennis Stats guarda sobre você, num arquivo JSON.',
    export: 'Baixar meus dados',
    signOutTitle: 'Sessão',
    signOut: 'Sair',
    deleteTitle: 'Apagar a conta',
    deleteText: 'Sua conta e todas as partidas salvas são apagadas de vez. Os backups esquecem tudo em até 32 dias.',
    deleteConfirm: 'Entendo que todas as minhas partidas serão apagadas.',
    deleteButton: 'Apagar minha conta',
    goodbyeTitle: 'Conta apagada',
    goodbyeText: 'Sua conta e todas as partidas foram apagadas. Obrigado por jogar.',
  },

  consent: {
    title: 'Preferências de anúncios',
    banner: 'O Tennis Stats é gratuito e mostra poucos anúncios para se pagar. Eles só carregam se você aceitar.',
    accept: 'Aceitar anúncios',
    decline: 'Recusar',
    text: [
      'Se você aceitar, o Google AdSense mostra um anúncio abaixo do relatório e um abaixo do histórico, nunca dentro do relatório. O Google pode usar cookies para exibir e medir os anúncios.',
      'Se recusar, nenhum anúncio e nenhum cookie de anúncio é carregado. Todo o resto funciona igual. Você pode mudar a escolha aqui quando quiser.',
    ],
    current: {
      granted: 'Sua escolha: anúncios aceitos.',
      denied: 'Sua escolha: anúncios recusados.',
      none: 'Você ainda não escolheu, então nenhum anúncio aparece.',
    },
  },
  ads: { label: 'Anúncio' },

  legal: {
    privacyTitle: 'Política de privacidade',
    termsTitle: 'Termos de uso',
    updated: (date) => `Em vigor desde ${date}.`,
    privacy,
    terms,
  },

  errorPages: {
    home: 'Ir para o início',
    titles: { 400: 'Falta alguma coisa', 403: 'Não permitido', 404: 'Página não encontrada', 413: 'Grande demais', 422: 'Não salvo', 429: 'Tentativas demais', 500: 'Algo deu errado' },
  },
  errors: {
    badEmail: 'Digite um email válido.',
    badName: 'Digite um nome com até 40 letras.',
    mustAcceptTerms: 'Para usar o Tennis Stats você precisa aceitar os termos de uso e a política de privacidade.',
    noFiles: 'Escolha pelo menos um arquivo .fit ou .zip.',
    tooManyFiles: 'Envie no máximo 10 arquivos de uma vez.',
    fileTooLarge: ({ file }) => `${file} tem mais de 5 MB, o que nenhuma atividade do relógio tem.`,
    notFitOrZip: ({ file }) => `${file} não é um arquivo .fit nem um .zip do Garmin Connect, então não pode ser salvo.`,
    tooMany: 'Tentativas demais em pouco tempo. Espere alguns minutos e tente de novo.',
    tooLarge: 'O que você enviou é grande demais.',
    forbidden: 'Este formulário expirou ou veio de outro site. Volte, recarregue a página e tente de novo.',
    notFound: 'Esta página não existe, ou não é sua.',
    badRequest: 'Não foi possível ler o pedido.',
    unexpected: 'Algo deu errado do nosso lado. Tente de novo daqui a pouco.',
    signedOut: 'Entre para ver esta página.',
  },
};
