import libraries from './registry/library-guide.json' with { type: 'json' };
import reviewed from './registry/reviewed-candidates.json' with { type: 'json' };
import report from './registry/ecosystem-report.json' with { type: 'json' };
import commands from './registry/command-guide.json' with { type: 'json' };
import commandExamples from './registry/command-examples.json' with { type: 'json' };

export const groups = {
  "kernel": [
    "Build the application",
    "Monte a aplicação",
    "Wire services, load configuration and share the rules that every entry point uses.",
    "Conecte serviços, carregue configuração e compartilhe regras entre as entradas da aplicação."
  ],
  "api": [
    "Build and connect APIs",
    "Crie e integre APIs",
    "Route requests, publish contracts and choose how systems exchange data.",
    "Defina rotas, publique contratos e escolha como os sistemas trocam dados."
  ],
  "data": [
    "Store, query and move data",
    "Armazene, consulte e mova dados",
    "Choose between direct SQL, mapped entities, cache and streaming imports.",
    "Escolha entre SQL direto, entidades mapeadas, cache e importação em fluxo."
  ],
  "input": [
    "Prepare and validate input",
    "Prepare e valide dados",
    "Clean, validate and translate values before they reach business rules.",
    "Limpe, valide e converta os valores antes de executar as regras de negócio."
  ],
  "access": [
    "Control access and protect operations",
    "Controle acesso e proteja operações",
    "Check who can act and handle retries, limits and dependency failures.",
    "Decida quem pode agir e trate repetições, limites e falhas de dependências."
  ],
  "runtime": [
    "Run workers and diagnose failures",
    "Execute workers e diagnostique falhas",
    "Run tasks outside HTTP and follow what happened across processes.",
    "Execute tarefas fora do HTTP e acompanhe o que aconteceu entre processos."
  ],
  "delivery": [
    "Present and send information",
    "Apresente e envie informações",
    "Render pages, translate messages and deliver notifications, emails or calendar events.",
    "Renderize páginas, traduza mensagens e entregue notificações, e-mails ou eventos de calendário."
  ],
  "tools": [
    "Build, test and maintain projects",
    "Crie, teste e mantenha projetos",
    "Generate projects, automate checks and inspect PHP code.",
    "Gere projetos, automatize verificações e inspecione código PHP."
  ]
};
const identities = new Map(reviewed.components.map(c => [c.repository, c]));
const statuses = new Map(report.repositories.map(c => [c.repository, c.status]));
export const packages = libraries.map(item => {
  const repository = 'KaririCode-PHP/' + item.repo;
  const proof = identities.get(repository);
  if (!proof || !statuses.has(repository)) throw Error('Missing reviewed package ' + repository);
  return { ...item, ...proof, status: statuses.get(repository), base: 'https://github.com/' + repository };
});
const libraryNames = {
  autoload: 'Autoload', cli: 'kcli', dataflow: 'DataFlow', devkit: 'DevKit',
  dotenv: 'Dotenv', graphql: 'GraphQL', grpc: 'gRPC', hateoas: 'HATEOAS',
  http: 'HTTP', i18n: 'i18n', nosql: 'NoSQL', openapi: 'OpenAPI', orm: 'ORM',
  'rest-api': 'REST API', saml: 'SAML', sse: 'SSE', websocket: 'WebSocket',
};
export const libraryName = repo => libraryNames[repo] ?? repo.split('-')
  .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
export const librarySections = Object.entries(groups).map(([id, copy]) => ({
  id, copy, items: packages.filter(item => item.group === id),
}));

export const source = repo => {
  const c = packages.find(item => item.repo === repo);
  return c.base + '/tree/' + c.revision;
};
export const tools = Object.keys(commands);
export const commandRows = tools.flatMap(tool => commands[tool].map(c => {
  const guide = commandExamples[tool]?.[c.name];
  if (!guide) throw Error('Missing command walkthrough: ' + tool + ' ' + c.name);
  return { ...c, tool, guide };
}));

/** Format reviewed output paths without adding files outside their source contract. */
export function commandTree(paths) {
  const tree = new Map();
  for (const path of paths) {
    let node = tree;
    for (const part of path.replace(/\/$/, '').split('/')) {
      if (!node.has(part)) node.set(part, new Map());
      node = node.get(part);
    }
  }
  const directories = new Set(paths.filter(path => path.endsWith('/')).map(path => path.slice(0, -1)));
  function lines(node, indent = '', prefix = '') {
    return [...node].flatMap(([name, children], index) => {
      const last = index === node.size - 1;
      const path = prefix + name;
      return [indent + (last ? '└── ' : '├── ') + name + (children.size || directories.has(path) ? '/' : ''),
        ...lines(children, indent + (last ? '    ' : '│   '), path + '/')];
    });
  }
  return ['.', ...lines(tree)].join('\n');
}
export const date = report.observedOn;
export const directories = {
  api: [
    ['API reference index', 'Find KaririCode API references by task. Open versioned documentation when available, or use the package guide and pinned source.'],
    ['Índice de referências de API', 'Encontre referências de API do KaririCode por tarefa. Abra a documentação versionada quando disponível ou consulte o guia e o código-fonte do pacote.'],
  ],
  libraries: [
    ['PHP library catalog', 'Find a PHP library for your project, compare its direct dependencies and check the source code, tests and installation recipes.'],
    ['Catálogo de bibliotecas PHP', 'Encontre bibliotecas PHP por tarefa, compare dependências diretas e consulte o código, os testes e as receitas de instalação de cada pacote.'],
  ],
  commands: [
    ['kcli and DevKit commands', 'Find commands to create a PHP application, generate flows, run migrations and check quality. See which commands require a configured project.'],
    ['Comandos do kcli e do DevKit', 'Encontre comandos para criar aplicações PHP, gerar fluxos, executar migrações e verificar a qualidade. Confira quais dependem da configuração do projeto.'],
  ],
};
