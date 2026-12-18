export const legalPagePaths = Object.freeze({
  privacy: Object.freeze({ en: '/privacy/', 'pt-BR': '/pt-br/privacidade/' }),
  terms: Object.freeze({ en: '/terms/', 'pt-BR': '/pt-br/termos-de-uso/' }),
});

export const legalMetadata = Object.freeze({
  '/privacy/': Object.freeze({
    heading: 'Portal privacy',
    title: 'Portal privacy notice | KaririCode',
    description: 'Learn how the KaririCode documentation portal handles browser preferences, hosting logs and messages, without accounts or visitor tracking.',
    lang: 'en',
  }),
  '/pt-br/privacidade/': Object.freeze({
    heading: 'Privacidade no portal',
    title: 'Aviso de privacidade do portal | KaririCode',
    description: 'Saiba como o portal KaririCode trata preferências do navegador, registros de hospedagem e mensagens, sem cadastro ou rastreamento de visitantes.',
    lang: 'pt-BR',
  }),
  '/terms/': Object.freeze({
    heading: 'Terms of use',
    title: 'Portal terms of use | KaririCode',
    description: 'Read the terms for using the KaririCode portal and its documentation, software examples, scripts and tutorials, with license and safety guidance.',
    lang: 'en',
  }),
  '/pt-br/termos-de-uso/': Object.freeze({
    heading: 'Termos de uso',
    title: 'Termos de uso do portal | KaririCode',
    description: 'Leia os termos do portal KaririCode para usar documentação, exemplos de código, scripts e tutoriais, com orientações sobre licenças e segurança.',
    lang: 'pt-BR',
  }),
});
