import catalog from './registry/library-catalog.json' with {type:'json'};

export const categories = {
  core: ['Application foundations', 'Fundação de aplicações'],
  delivery: ['HTTP and other channels', 'HTTP e outros canais'],
  tooling: ['Developer tools', 'Ferramentas de desenvolvimento'],
  data: ['Data and persistence', 'Dados e persistência'],
  inputs: ['Data and code processing', 'Processamento de dados e código'],
  oper: ['Background work and operations', 'Tarefas em segundo plano e operação'],
  product: ['Application features', 'Recursos de aplicação'],
};

// Editorial entries for the first usability tasks. No release, support, or
// documentation status is inferred from a repository or a package identity.
const guides = {
  sanitizer: ['Clean and normalize input. Use Validator to decide if it is valid.', 'Limpa e padroniza entradas. Use Validator para decidir se são válidas.', 'cpf cnpj email input limpar normalizar', true],
  validator: ['Check inputs against rules, including Brazilian document formats.', 'Valida entradas por regras, incluindo documentos brasileiros.', 'cpf cnpj email input validar validation regras rules', true],
  parser: ['Read PHP source as a syntax tree and report diagnostics.', 'Lê PHP como árvore sintática e retorna diagnósticos.', 'ast php lint analyze syntax sintaxe codigo', true],
  devkit: ['Run PHP quality checks in an existing Composer project.', 'Execute verificações de qualidade PHP em um projeto Composer existente.', 'kcode phpunit phpstan psalm lint teste test ci quality qualidade', true],
  cli: ['Generate and inspect KaririCode application code with kcli.', 'Gere e inspecione código de aplicações KaririCode com kcli.', 'kcli scaffold gerar inspect inspecionar', true],
  queue: ['Process jobs outside the request and inspect dead letters.', 'Processe tarefas fora da requisição e investigue falhas definitivas.', 'background retry tentativas worker jobs fila assincrono', false],
  redis: ['Connect a PHP application to Redis or Valkey.', 'Conecte uma aplicação PHP ao Redis ou Valkey.', 'cache armazenamento client cliente', false],
  dataflow: ['Process data in batches and build flows for importing records.', 'Processe dados em lotes e monte fluxos de importação de registros.', 'csv etl import importar conciliacao reconciliation', true],
  runtime: ['Run a PSR-15 app under PHP-FPM or a persistent PHP worker.', 'Execute uma aplicação PSR-15 no PHP-FPM ou em um worker persistente.', 'frankenphp roadrunner swoole psr-15 php-fpm servidor server', false],
};

export const normalize = (input) => input.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export const matches = (index, query) => normalize(query).split(/\s+/).every(term => index.includes(term));
export const catalogDate = catalog.observedOn;

export function libraryEntries(locale, admitted) {
  const lang = locale === 'pt-BR' ? 1 : 0;
  const docs = new Map(admitted.map(component => [component.package, component.overview]));
  return catalog.packages.map(({group, package: name, repo, php}) => {
    const guide = guides[repo];
    const category = categories[group][lang];
    const summary = guide?.[lang] ?? '';
    return {
      group, name, repo, php, category, summary,
      index: normalize([name, category, summary, guide?.[2] ?? ''].join(' ')),
      source: 'https://github.com/KaririCode-PHP/' + repo,
      packagist: guide?.[3] ? 'https://packagist.org/packages/' + name : null,
      documentation: docs.get(name) ?? null,
    };
  });
}
