import libraries from './registry/library-guide.json' with { type: 'json' };
import reviewed from './registry/reviewed-candidates.json' with { type: 'json' };
import report from './registry/ecosystem-report.json' with { type: 'json' };
import commands from './registry/command-guide.json' with { type: 'json' };

export const groups = {
  kernel: ['Application', 'Aplicação'], api: ['APIs & protocols', 'APIs e protocolos'],
  data: ['Persistence', 'Persistência'], input: ['Data preparation', 'Preparação de dados'],
  access: ['Access & resilience', 'Acesso e resiliência'], runtime: ['Execution & operations', 'Execução e operação'],
  delivery: ['Communication', 'Comunicação'], tools: ['Development', 'Desenvolvimento'],
};
const identities = new Map(reviewed.components.map(c => [c.repository, c]));
const statuses = new Map(report.repositories.map(c => [c.repository, c.status]));
export const packages = libraries.map(item => {
  const repository = 'KaririCode-PHP/' + item.repo;
  const proof = identities.get(repository);
  if (!proof || !statuses.has(repository)) throw Error('Missing reviewed package ' + repository);
  return { ...item, ...proof, status: statuses.get(repository), base: 'https://github.com/' + repository };
});
export const source = repo => {
  const c = packages.find(item => item.repo === repo);
  return c.base + '/tree/' + c.revision;
};
export const tools = Object.keys(commands);
export const commandRows = tools.flatMap(tool => commands[tool].map(c => ({ ...c, tool })));
export const date = report.observedOn;
export const directories = {
  libraries: [
    ['PHP library catalog', 'Find a PHP library for your project, compare its direct dependencies and check the source code, tests and installation recipes.'],
    ['Catálogo de bibliotecas PHP', 'Encontre bibliotecas PHP por tarefa, compare dependências diretas e consulte o código, os testes e as receitas de instalação de cada pacote.'],
  ],
  commands: [
    ['kcli and DevKit commands', 'Find commands to create a PHP application, generate flows, run migrations and check quality. See which commands require a configured project.'],
    ['Comandos do kcli e do DevKit', 'Encontre comandos para criar aplicações PHP, gerar fluxos, executar migrações e verificar a qualidade. Confira quais dependem da configuração do projeto.'],
  ],
};
