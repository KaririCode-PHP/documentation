// Página em português do arfa.kariricode.org: leitura da especificação ARFA 1.3
// (fevereiro de 2026, versão final, com as duas rodadas de revisão aplicadas).
//
// Sintaxe no texto: `código` e [rótulo](url). arfa/render.mjs gera o HTML e o
// gêmeo em Markdown a partir dos mesmos blocos.

export default {
  lang: 'pt-BR',
  path: '/pt-br/',
  title: 'ARFA: arquitetura Adaptive Reactive Flow | KaririCode',
  description: 'A ARFA 1.3 especifica estado imutável, pipelines componíveis, controle adaptativo por regras e três níveis de conformidade, com referência em PHP.',
  ui: {
    skip: 'Pular para o conteúdo',
    mainNav: 'Principal',
    nav: [
      ['#principios', 'Princípios'],
      ['#arquitetura', 'Arquitetura'],
      ['#conformidade', 'Conformidade'],
      ['https://kariricode.org/pt-br/', 'Documentação'],
    ],
    otherLanguage: { href: '/', label: 'English', lang: 'en' },
    toc: 'Nesta página',
    helpNav: 'Ajuda',
    help: [
      ['https://github.com/KaririCode-PHP', 'Código-fonte no GitHub'],
      ['https://kariricode.org/pt-br/acessibilidade/', 'Acessibilidade'],
      ['https://github.com/KaririCode-PHP/documentation/issues', 'Relatar um problema'],
    ],
    footer: 'ARFA 1.3, Adaptive Reactive Flow Architecture. Editor da especificação: Walmir Silva. Faz parte da [documentação do KaririCode](https://kariricode.org/pt-br/).',
    logoAlt: 'KaririCode',
    breadcrumb: 'Trilha de navegação',
    crumbs: [['https://kariricode.org/pt-br/', 'KaririCode'], ['/pt-br/', 'ARFA']],
    tableRegion: 'Tabela',
  },
  eyebrow: 'ARFA 1.3 · Especificação de arquitetura',
  h1: 'Adaptive Reactive Flow Architecture',
  lede: 'A ARFA é a especificação de arquitetura por trás do KaririCode Framework. Ela define como os dados entram em um sistema, são preparados na fronteira, passam por estados imutáveis e processadores componíveis e são medidos e ajustados por regras explícitas. A versão 1.3 traz três níveis de conformidade, para que uma aplicação síncrona no PHP-FPM e um worker de longa duração possam estar em conformidade.',
  facts: [
    ['Versão', '1.3, fevereiro de 2026'],
    ['Situação', 'Versão final'],
    ['Editor', 'Walmir Silva'],
    ['Implementação de referência', 'KaririCode Framework, PHP 8.4 ou superior'],
    ['Escopo', 'Independente de linguagem de programação'],
    ['Texto completo', '[ARFA-1.3-SPECIFICATION.md](/ARFA-1.3-SPECIFICATION.md), do repositório da especificação'],
  ],
  cta: [
    ['#principios', 'Ler os cinco princípios'],
    ['#conformidade', 'Ver os níveis de conformidade'],
  ],
  sections: [
    {
      id: 'escopo',
      heading: 'O que a ARFA define',
      blocks: [
        { p: 'A ARFA é um padrão com regras formais. Ela fixa o comportamento que uma implementação em conformidade precisa reproduzir, em qualquer linguagem, e deixa o código a cargo da implementação. O KaririCode Framework é a implementação de referência, em PHP 8.4 ou superior.' },
        { columns: [
          { heading: 'A ARFA define', ul: [
            'Um modelo de estado baseado em transformações imutáveis.',
            'Um modelo de pipeline que compõe processadores, de forma síncrona ou assíncrona.',
            'Um ciclo de realimentação que reconfigura as execuções seguintes a partir de métricas medidas e regras explícitas.',
            'Uma camada de protocolo que separa a lógica de negócio do transporte.',
            'Um padrão de preparação de dados que valida a entrada na fronteira do sistema.',
          ] },
          { heading: 'A ARFA deixa de fora', ul: [
            'Protocolos de rede e formatos de serialização.',
            'Acesso a banco de dados e comportamento de ORM.',
            'Renderização de interface e templates.',
            'Topologia de implantação e orquestração de contêineres.',
          ] },
        ] },
        { h3: 'Objetivos de projeto' },
        { ol: [
          'Correção acima da vazão bruta: o custo medido da imutabilidade precisa ficar abaixo de 20% de um equivalente mutável no mesmo benchmark.',
          'Explícito acima de implícito: toda transição de estado pode ser auditada, e nada muda sem o conhecimento de quem chama.',
          'Componível acima de monolítico: cada unidade de processamento pode ser testada e substituída isoladamente.',
          'Resiliente acima de otimista: o sistema conta com falhas e degrada de forma controlada.',
          'Observável acima de opaco: toda operação gera métricas que podem ser rastreadas.',
        ] },
      ],
    },
    {
      id: 'principios',
      heading: 'Os cinco princípios',
      blocks: [
        { p: 'Cada princípio tem um enunciado formal e uma leitura direta. Na ARFA o operador `∘` é um pipe: `(f ∘ g)(x) = g(f(x))`, então o processador da esquerda roda primeiro. Isso difere da composição de funções da matemática.' },
        { principles: [
          { code: 'P1', name: 'Immutable State Transformation', formal: "∀s ∈ States, ∀t ∈ Transformations:\n  t(s) = s′ where s ≠ s′ ∧ immutable(s) ∧ immutable(s′)", text: 'Toda transformação devolve um novo estado e deixa o original como estava. Qualquer número de leitores pode ler um estado ao mesmo tempo, sem travas, porque ele nunca muda depois de construído.' },
          { code: 'P2', name: 'Reactive Flow Composition', formal: "Pipeline = p₁ ∘ p₂ ∘ … ∘ pₙ\n  where pᵢ: PayloadState → PayloadState          (Core)\n     or pᵢ: PayloadState → Future<PayloadState>  (Reactive)", text: 'Os processadores se compõem em sequência, e a composição é associativa: `(p₁ ∘ p₂) ∘ p₃ ≡ p₁ ∘ (p₂ ∘ p₃)`. No nível Core o pipeline roda de forma síncrona; no nível Reactive cada etapa pode devolver um Future.' },
          { code: 'P3', name: 'Metric-Driven Adaptive Control', formal: 'Control(t) = {metrics(t), thresholds, rules} → Reconfiguration(t+1)', text: 'O sistema mede latência, taxa de erros e vazão, compara com limites escritos por operadores e reconfigura as próximas execuções. É um ciclo de controle por realimentação com regras explícitas e auditáveis, sem aprendizado de máquina.' },
          { code: 'P4', name: 'Protocol Independence', formal: "∀protocol ∈ {HTTP, gRPC, GraphQL, WebSocket, SSE, CLI}:\n  ARFA(data, protocol) → Result\n  where business logic is independent of protocol", text: 'A lógica de negócio trabalha com requisições e respostas abstratas. Adaptadores traduzem HTTP, gRPC, GraphQL, WebSocket, SSE ou a linha de comando para essa forma e de volta, então um mesmo handler atende várias portas de entrada.' },
          { code: 'P5', name: 'Continuous Observability', formal: "∀operation ∈ System:\n  ∃trace(operation) ∧ ∃metrics(operation) ∧ ∃log(operation)", text: 'Toda operação deixa um trace, métricas e um registro de log estruturado. A observabilidade faz parte da estrutura, com orçamento de sobrecarga e ocultação de campos sensíveis.' },
        ] },
      ],
    },
    {
      id: 'arquitetura',
      heading: 'Arquitetura',
      blocks: [
        { p: 'A ARFA organiza seus componentes em camadas rígidas. Os dados andam em um único sentido, do protocolo ao pipeline e de volta ao protocolo; as medições seguem por fora e só mudam a forma como as execuções seguintes rodam.' },
        { flow: {
          label: 'Camadas da ARFA, da requisição que chega até o controle adaptativo',
          layers: [
            { name: 'Camada de abstração de protocolo', detail: 'HTTP, gRPC, GraphQL, WebSocket, SSE, CLI', role: 'Decodifica a entrada em uma requisição abstrata e codifica a resposta.' },
            { name: 'Data Preparation Object (DPO)', detail: 'Sanitize → Validate → Transform', role: 'Recusa a entrada inválida antes de qualquer processamento.' },
            { name: 'PayloadState', detail: 'data, metadata, errors, history, version, hash', role: 'Carrega os dados preparados como um estado imutável.' },
            { name: 'ProcessorPipeline', detail: 'processadores com decoradores de resiliência', role: 'Executa a lógica de negócio; cada processador devolve um novo estado.' },
            { name: 'Controle adaptativo', detail: 'métricas → limites → reconfiguração', role: 'Ajusta a configuração das próximas execuções.' },
          ],
          feedback: 'Caminho de realimentação: métricas → controle adaptativo → configuração do pipeline. Ele nunca toca um estado que já está em processamento. A observabilidade cobre todas as camadas.',
        } },
        { h3: 'Separação de responsabilidades' },
        { table: {
          caption: 'Pelo que cada componente responde e o que ele nunca faz',
          head: ['Componente', 'Responde por', 'Nunca'],
          rows: [
            ['DPO', 'Sanitização, validação e transformação da entrada', 'Executa lógica de negócio'],
            ['PayloadState', 'Contêiner imutável com histórico', 'Valida ou transforma dados'],
            ['ProcessorPipeline', 'Composição da lógica de negócio com resiliência', 'Cuida da codificação do protocolo'],
            ['Controle adaptativo', 'Coleta de métricas e avaliação de limites', 'Altera um estado em processamento'],
            ['Adaptador de protocolo', 'Codificação e decodificação do transporte', 'Guarda regras de negócio'],
          ],
        } },
        { p: 'Duas restrições mantêm as camadas juntas: as dependências entre camadas não formam ciclos, e os dados fluem em um único sentido (`Protocol → DPO → PayloadState → Pipeline → Protocol`). O DPO fica antes do PayloadState de propósito: a entrada inválida é recusada antes do trabalho caro, a validação roda uma vez na fronteira em vez de em cada processador, e só dados preparados entram no estado imutável.' },
      ],
    },
    {
      id: 'fluxo',
      heading: 'O fluxo canônico',
      blocks: [
        { p: 'Uma execução, da mensagem que chega até a resposta:' },
        { ol: [
          'O adaptador de protocolo decodifica a entrada em dados brutos.',
          'Um DPO é montado a partir dos dados brutos e processado: sanitizar, validar, transformar.',
          'Quando o DPO tem erros, o adaptador os codifica como resposta e a execução termina.',
          'Caso contrário, os dados preparados viram o primeiro PayloadState.',
          'O pipeline roda seus processadores na ordem declarada; cada um devolve um novo estado.',
          'O controle adaptativo registra as métricas do pipeline e, quando uma regra se aplica, muda a configuração das execuções seguintes.',
          'O adaptador codifica o estado final como resposta.',
        ] },
      ],
    },
    {
      id: 'payload-state',
      heading: 'PayloadState',
      blocks: [
        { p: 'O contêiner imutável que leva os dados de uma execução pelo pipeline.' },
        { table: {
          caption: 'Campos de um PayloadState',
          head: ['Campo', 'Significado'],
          rows: [
            ['`data`', 'A carga útil; nunca é alterada depois da construção'],
            ['`metadata`', 'Contexto do protocolo e identificadores de correlação'],
            ['`errors`', 'Erros acumulados até o momento'],
            ['`history`', 'Transições mantidas pela política de retenção; cada uma guarda um snapshot dos dados'],
            ['`retentionPolicy`', 'Quanto histórico é mantido'],
            ['`version`', 'Contador monotônico das transformações dos dados'],
            ['`timestamp`', 'Momento da criação, em nanossegundos'],
            ['`hash`', 'SHA-256 dos dados serializados'],
          ],
        } },
        { h3: 'Políticas de retenção' },
        { table: {
          caption: 'Políticas de retenção do histórico de estados',
          head: ['Política', 'Mantém'],
          rows: [
            ['`Full`', 'Todas as transições: o histórico completo'],
            ['`Bounded N`', 'As últimas N transições'],
            ['`Sampled`', 'As transições cujos metadados (versão, momento, marca de reversão) atendem a um predicado'],
            ['`Disabled`', 'Nenhum histórico; a versão continua aumentando'],
          ],
        } },
        { p: 'O histórico só é completo com `Full`. As versões 1.0 a 1.2 prometiam histórico completo e compressão ao mesmo tempo; a versão 1.3 liga a completude à política configurada, e a implementação precisa documentar qual política está ativa.' },
        { h3: 'Invariantes' },
        { ul: [
          '**I1, imutabilidade**: nenhum campo muda depois da construção.',
          '**I2, monotonicidade da versão**: cada transformação soma exatamente 1 à versão; uma versão nunca é reutilizada, nem depois de uma reversão.',
          '**I3, consistência do histórico**: o histórico guarda no máximo `version − 1` transições, exatamente esse número com `Full`.',
          '**I4, integridade do hash**: o hash cobre só os dados serializados; metadados e erros ficam fora dele.',
        ] },
        { h3: 'Operações' },
        { ul: [
          '`transform` aplica uma função aos dados e devolve um novo estado com a versão seguinte e uma nova transição.',
          '`addError` devolve uma nova instância com os mesmos dados, versão e hash: registrar um erro enriquece o estado sem transformá-lo.',
          '`revertToVersion` devolve um novo estado com os dados de uma versão mantida. A versão continua aumentando, e a operação não devolve nada com `Disabled` ou quando a versão já não está no histórico.',
        ] },
        { h3: 'PayloadState e event sourcing' },
        { table: {
          caption: 'PayloadState comparado com event sourcing',
          head: ['Dimensão', 'PayloadState', 'Event sourcing'],
          rows: [
            ['Unidade guardada', 'Snapshot do estado', 'Evento (diferença)'],
            ['Estado atual', 'O(1), leitura direta', 'O(k), repetição de k eventos'],
            ['Estado anterior', 'O(h), busca no histórico', 'O(k), repetição até aquele ponto'],
            ['Armazenamento por transição', 'O(s), um snapshot', 'O(δ), um evento'],
            ['Trilha de auditoria', 'O estado em cada versão', 'Os eventos que o mudaram'],
            ['Indicado para', 'Pipelines por requisição, com 5 a 20 transformações', 'Agregados de longa duração, com milhares de eventos'],
          ],
        } },
        { p: 'Onde s é o tamanho do estado, δ o tamanho do evento, h o tamanho do histórico e k o número de eventos. Os dois podem conviver: os resultados do DPO registram o que foi validado, e o histórico do PayloadState registra o que o pipeline fez.' },
      ],
    },
    {
      id: 'pipeline',
      heading: 'ProcessorPipeline',
      blocks: [
        { p: 'Uma lista ordenada de processadores, uma estratégia de erro e middleware opcional. No nível Core um processador recebe um estado e devolve outro; no nível Reactive devolve um Future do novo estado. Rodar n processadores custa O(n × p), onde p é o custo médio de um processador.' },
        { h3: 'Estratégias de erro' },
        { table: {
          caption: 'Como o pipeline reage a um erro de processador',
          head: ['Estratégia', 'Comportamento'],
          rows: [
            ['`FailFast`', 'Para no primeiro erro e o lança junto com o estado que o registra'],
            ['`Accumulate`', 'Registra todos os erros no estado e segue em frente'],
            ['`Custom`', 'Um handler decide para cada erro: `Continue` registra e segue, `Halt` para, `Skip` mantém o estado e passa ao próximo processador'],
          ],
        } },
        { p: 'Todo erro é tratado por exatamente um handler, com um handler padrão para o que não tiver correspondência. Uma estratégia `Custom` sem handler é recusada na montagem do pipeline.' },
        { h3: 'Resiliência' },
        { p: 'Os padrões de resiliência são decoradores em volta de um processador: eles se combinam sem mexer na lógica do processador e mantêm a sua interface.' },
        { ul: [
          '**Circuit breaker**: `Closed` abre depois do limite de falhas, `Open` passa a `HalfOpen` depois de um tempo, e `HalfOpen` fecha com sucesso ou abre de novo com falha.',
          '**Limitador de taxa**: token bucket, leaky bucket, janela fixa, janela deslizante ou registro deslizante (sliding log), na camada de protocolo ou em volta de processadores específicos.',
          '**Nova tentativa**: espera exponencial com 10% de jitter, para que os clientes não repitam ao mesmo tempo e sobrecarreguem um serviço em recuperação.',
          '**Timeout**: um prazo por processador.',
        ] },
      ],
    },
    {
      id: 'dpo',
      heading: 'Data Preparation Object',
      blocks: [
        { p: 'Um DPO concentra o tratamento da entrada na fronteira do sistema, em ordem fixa. Sanitizar primeiro faz os validadores verem a entrada limpa; transformar por último faz só dados válidos virarem tipos de domínio.' },
        { ol: [
          '**Sanitizar**: limpar a entrada bruta (remover espaços, tirar HTML, normalizar Unicode).',
          '**Validar**: conferir as restrições (obrigatório, formato, faixa, regras próprias) e reunir todos os erros.',
          '**Transformar**: converter para tipos de domínio (datas, enumerações, hash), só quando não há erro.',
        ] },
        { code: {
          label: 'Declarando um DPO com atributos do PHP (ilustrativo)',
          lang: 'php',
          text: "final readonly class CreateUserDPO\n{\n    #[Sanitize(processors: ['trim', 'strip_tags'])]\n    #[Validate(processors: ['required', 'length:2,100'])]\n    public string $name;\n\n    #[Sanitize(processors: ['trim', 'lowercase'])]\n    #[Validate(processors: ['required', 'email'])]\n    public string $email;\n\n    #[Validate(processors: ['required', 'min:8', 'password_strength'])]\n    #[Transform(processors: ['hash_password'])]\n    public string $password;\n}",
        } },
        { table: {
          caption: 'DPO comparado com DTO',
          head: ['Aspecto', 'DPO (Data Preparation Object)', 'DTO (Data Transfer Object)'],
          rows: [
            ['Comportamento', 'Ativo: sanitiza, valida e transforma', 'Passivo: carrega dados'],
            ['Validação', 'Embutida e declarativa', 'Uma preocupação à parte'],
            ['Onde', 'Fronteira do sistema (entrada)', 'Entre processos'],
            ['Imutabilidade', 'Estrutura imutável; o processamento trabalha em uma cópia interna', 'Em geral imutável'],
            ['Erros', 'Acumula erros de validação', 'Sem conceito de erro'],
          ],
        } },
        { p: 'O DPO é a porta do pipeline: só dados preparados viram um PayloadState, então cada processador pode contar com as restrições declaradas. Processar um DPO custa O(f × v), para f campos e v validadores.' },
      ],
    },
    {
      id: 'controle-adaptativo',
      heading: 'Controle adaptativo',
      blocks: [
        { p: 'Um ciclo de realimentação no sentido da teoria de controle: medir, comparar com um valor de referência, agir. O pipeline informa métricas, um avaliador confere as regras de limite, e as regras que se aplicam mudam a configuração usada pelas execuções seguintes.' },
        { table: {
          caption: 'Métricas coletadas em cada execução do pipeline',
          head: ['Métrica', 'Tipo', 'Unidade'],
          rows: [
            ['`pipeline.duration`', 'Histograma', 'milissegundos'],
            ['`processor.{name}.duration`', 'Histograma', 'milissegundos'],
            ['`processor.{name}.success`, `processor.{name}.failure`', 'Contadores', 'execuções'],
            ['`pipeline.state.version`', 'Medidor', 'versão do estado final'],
            ['`pipeline.errors.count`', 'Contador', 'erros acumulados'],
          ],
        } },
        { code: {
          label: 'Regras de limite escritas por operadores (exemplos da especificação)',
          lang: 'text',
          text: 'IF processor.enrichment.duration P95 > 200 ms  THEN AdjustTimeout "enrichment" 300 ms\nIF processor.payment.failure_rate > 0.05       THEN EnableCircuitBreaker "payment"\nIF pipeline.duration P99 > 500 ms              THEN SkipProcessor "analytics"',
        } },
        { p: 'As ações disponíveis são `EnableCircuitBreaker`, `AdjustTimeout`, `SkipProcessor`, `ScaleWorkerPool`, `SwitchCacheStrategy` e `EmitAlert`. Avaliar r regras custa O(r). No nível Core as regras são avaliadas depois de cada requisição; no nível Full, sobre uma janela de tempo dentro de um processo worker.' },
        { note: {
          title: 'O que o controle adaptativo não é',
          ul: [
            'Não é aprendizado de máquina: nada é treinado; operadores escrevem as regras.',
            'Não se autocorrige: aplica mitigações predefinidas e não diagnostica causas.',
            'Não é autônomo: não cria regras por conta própria.',
            'Não é otimização em tempo real: as mudanças valem para as execuções seguintes, nunca para a atual.',
          ],
        } },
      ],
    },
    {
      id: 'observabilidade',
      heading: 'Observabilidade',
      blocks: [
        { ul: [
          '**Traces** seguem as convenções do OpenTelemetry: um trace por execução, um span por etapa e por processador.',
          '**Métricas** são as listadas no controle adaptativo.',
          '**Logs** são JSON estruturado, com identificadores de correlação que os ligam aos traces.',
        ] },
        { code: {
          label: 'Trace de uma execução',
          lang: 'text',
          text: 'pipeline-execution-{correlationId}\n├── protocol.decode\n├── dpo.process\n│   ├── sanitize\n│   ├── validate\n│   └── transform\n├── pipeline.execute\n│   ├── processor.authentication\n│   ├── processor.authorization\n│   ├── processor.business-logic\n│   └── processor.persistence\n├── adaptive-control.evaluate\n└── protocol.encode',
        } },
        { table: {
          caption: 'Metas de sobrecarga da observabilidade (metas de projeto, medidas por comparação A/B)',
          head: ['Nível', 'Meta', 'Motivo'],
          rows: [
            ['Core', 'No máximo 8% da latência P50', 'As métricas são coletadas e exportadas dentro da requisição'],
            ['Reactive', 'No máximo 5%', 'A exportação roda em uma fiber separada'],
            ['Full', 'No máximo 3%', 'Coleta em buffer com descarga periódica no worker'],
          ],
        } },
        { p: 'A comparação roda a mesma carga com a observabilidade ligada e desligada, no mesmo hardware e no mesmo runtime. Dados sensíveis ficam fora da telemetria: senhas, tokens e dados pessoais são ocultados campo a campo, os logs são sanitizados antes da exportação e os atributos dos traces são filtrados.' },
      ],
    },
    {
      id: 'conformidade',
      heading: 'Níveis de conformidade',
      blocks: [
        { p: 'Uma implementação declara um de três níveis, e cada um contém o anterior. O nível decide de qual runtime e de quais dependências ela precisa.' },
        { table: {
          caption: 'Os três níveis de conformidade da ARFA',
          head: ['Nível', 'Acrescenta', 'Runtime', 'Uso típico'],
          rows: [
            ['1,\u00a0Core', 'PayloadState e seus invariantes, pipeline síncrono, DPO, abstração de protocolo para requisição e resposta; nenhuma dependência externa', 'Qualquer runtime PHP 8.4: PHP-FPM, mod_php, CLI', 'Aplicações de requisição e resposta'],
            ['2,\u00a0Reactive', 'Future ou Promise, event loop não bloqueante, execução concorrente do pipeline, drivers de I/O não bloqueantes; o event loop é uma dependência declarada', 'Revolt com Fibers (Amp v3), Swoole ou OpenSwoole; em outras linguagens, Project Reactor, Vert.x, Tokio ou async/await', 'I/O concorrente dentro de uma requisição'],
            ['3,\u00a0Full', 'Modo worker, WebSocket, SSE e streaming, métricas mantidas entre requisições, adaptação entre requisições', 'Swoole, RoadRunner, FrankenPHP em modo worker, Amp HTTP Server', 'Processos de longa duração e streaming'],
          ],
        } },
        { table: {
          caption: 'Recursos por nível de conformidade',
          head: ['Recurso', 'Core', 'Reactive', 'Full'],
          rows: [
            ['PayloadState imutável, DPO, pipeline síncrono', 'Sim', 'Sim', 'Sim'],
            ['Pipeline assíncrono', 'Não', 'Sim', 'Sim'],
            ['HTTP, CLI, gRPC unário, GraphQL query e mutation', 'Sim', 'Sim', 'Sim'],
            ['gRPC com streaming, subscriptions do GraphQL, WebSocket, SSE', 'Não', 'Não', 'Sim'],
            ['Métricas por requisição', 'Sim', 'Sim', 'Sim'],
            ['Adaptação entre requisições', 'Não', 'Não', 'Sim'],
            ['Observabilidade com exportação assíncrona', 'Não', 'Sim', 'Sim'],
            ['Zero dependências externas', 'Sim', 'Não', 'Não'],
            ['I/O não bloqueante obrigatório', 'Não', 'Sim', 'Sim'],
            ['Modo worker obrigatório', 'Não', 'Não', 'Sim'],
          ],
        } },
        { note: {
          title: 'I/O bloqueante no nível Reactive',
          text: 'Com concorrência cooperativa (Fibers do PHP, corrotinas), uma única chamada bloqueante trava todas as fibers da thread. Uma implementação Reactive usa drivers não bloqueantes em toda chamada externa (banco de dados, HTTP, sistema de arquivos, Redis), documenta as funções bloqueantes a evitar e detecta chamadas bloqueantes acidentais.',
        } },
        { h3: 'Como declarar o nível' },
        { p: 'Um pacote KaririCode declara a versão e o nível no `composer.json`, e os testes de conformidade leem essa declaração:' },
        { code: {
          label: 'composer.json de um pacote no nível 1',
          lang: 'json',
          text: '{\n  "extra": {\n    "kariricode": {\n      "arfa": { "version": "1.3", "level": 1 }\n    }\n  }\n}',
        } },
        { p: 'A implementação também documenta as dependências de runtime do seu nível, as funções bloqueantes a evitar (Reactive e Full), seus benchmarks pelo método descrito abaixo e sua política de retenção. A especificação lembra ainda que a RFC True Async do PHP, discutida em 2025, pode mudar a forma de construir o nível Reactive em PHP, então a camada assíncrona deve continuar substituível.' },
      ],
    },
    {
      id: 'nucleo-formal',
      heading: 'Núcleo formal',
      blocks: [
        { p: 'As palavras de exigência seguem a RFC 2119 (MUST, SHOULD, MAY). A especificação traz três axiomas, quatro invariantes do PayloadState, cinco teoremas e sete algoritmos.' },
        { h3: 'Axiomas' },
        { ul: [
          '**4.1.1, transformação imutável de estado**: transformações são funções puras de estado para estado, sem efeito sobre o estado de entrada. A imutabilidade precisa ser garantida pela linguagem (`readonly`, `final`), por congelamento em tempo de execução ou por proteção de escrita.',
          '**4.1.2, composição de fluxo reativo**: a composição do pipeline é associativa; no nível Reactive isso depende de o `flatMap` do Future propagar valores e erros corretamente, o que testes de integração precisam conferir.',
          '**4.1.3, acúmulo de erros**: adicionar um erro o acrescenta e mantém os dados, então o processamento pode seguir depois de erros não fatais.',
        ] },
        { h3: 'Teoremas' },
        { table: {
          caption: 'Os cinco teoremas da ARFA 1.3 e quando cada um vale',
          head: ['Teorema', 'Afirma', 'Vale quando'],
          rows: [
            ['4.4.1, leitura concorrente segura', 'Todo leitor de um estado vê os mesmos dados, sem sincronização', 'Sempre, pelo invariante I1, com threads, fibers, corrotinas ou processos'],
            ['4.4.2, determinismo do pipeline', 'A mesma entrada dá a mesma saída', 'Só com processadores puros; efeitos colaterais como gravações e chamadas ficam de fora'],
            ['4.4.3, preservação do acúmulo de erros', 'Todo erro lançado está no estado final', 'Com a estratégia `Accumulate`'],
            ['4.4.4, monotonicidade da versão', 'As versões crescem estritamente', 'Ao longo de `transform` e `revertToVersion`; `addError` mantém a versão'],
            ['4.4.5, integridade da cadeia de hashes', 'O hash de entrada de cada transição é igual ao hash de saída da anterior', 'Só com retenção `Full`'],
          ],
        } },
        { h3: 'Algoritmos' },
        { table: {
          caption: 'Os sete algoritmos da ARFA 1.3 e seu custo',
          head: ['#', 'Algoritmo', 'Custo'],
          rows: [
            ['1', 'Execução do pipeline, Core', 'O(n × p), n processadores de custo médio p'],
            ['2', 'Execução do pipeline, Reactive', 'O(n × p)'],
            ['3', 'Processamento do DPO', 'O(f × v), f campos e v validadores'],
            ['4', 'Casamento de rotas em uma árvore radix adaptativa', 'O(k), k segmentos do caminho, qualquer que seja o número de rotas'],
            ['5', 'Espera exponencial com jitter', 'O(r), r tentativas'],
            ['6', 'Avaliação de limites', 'O(r), r regras'],
            ['7', 'Reversão de versão de estado', 'O(h), h transições mantidas, menos com histórico indexado'],
          ],
        } },
      ],
    },
    {
      id: 'desempenho',
      heading: 'Desempenho e limites',
      blocks: [
        { p: 'A ARFA 1.3 não publica números absolutos de vazão. Uma afirmação de desempenho precisa informar seu método:' },
        { ul: [
          'O hardware: processador, memória e sistema operacional.',
          'A configuração do runtime: versão do PHP, extensões, ajustes do OPcache e número de workers.',
          'A carga: número de etapas, tamanho dos dados e I/O.',
          'A ferramenta de medição e seus ajustes, como wrk, k6 ou ab.',
          'Uma linha de base com a mesma lógica e sem as abstrações da ARFA.',
        ] },
        { table: {
          caption: 'Sobrecarga esperada do modelo imutável (estimativas da especificação)',
          head: ['Origem', 'Estimativa', 'Mitigação'],
          rows: [
            ['Cópia do estado a cada transformação', '1% a 5%', 'Copy-on-write do runtime'],
            ['SHA-256 por estado', '2% a 8%', 'Desligar o hash em pipelines sem auditoria'],
            ['Histórico completo', 'O(n × s) de memória', 'Retenção `Bounded` ou `Sampled`'],
            ['Coleta de métricas', '1% a 3%', 'Coleta em buffer'],
            ['Spans de trace', '1% a 2%', 'Amostragem'],
          ],
        } },
        { p: 'A especificação estima de 5% a 18% no total, comparado a uma implementação mutável, conforme a configuração. São estimativas da especificação, não medições dos pacotes do KaririCode. No PHP 8.4 os arrays são copy-on-write, então dados que não mudam ficam compartilhados entre estados sem estruturas persistentes no código do usuário; uma implementação não pode alegar economia de memória sem benchmarks publicados.' },
      ],
    },
    {
      id: 'seguranca',
      heading: 'Considerações de segurança',
      blocks: [
        { ul: [
          'O DPO é uma defesa em profundidade na fronteira: sanitização, validação e depois conversão para objetos de domínio tipados.',
          'A imutabilidade impede estado corrompido e condições de corrida sem travas.',
          'Com retenção `Full`, uma alteração em um estado intermediário quebra a cadeia de hashes.',
          'As respostas de erro escondem pilhas de chamadas e estado interno; mensagens de validação citam campos e restrições, não caminhos do código.',
          'A limitação de taxa protege contra abuso, ataques de credenciais em massa e execuções caras.',
          'O histórico de estados pode conter dados pessoais: entradas sensíveis são criptografadas, leis de retenção como a LGPD e o GDPR são respeitadas, e o histórico de uma entidade pode ser apagado.',
        ] },
      ],
    },
    {
      id: 'kariricode',
      heading: 'A ARFA no KaririCode',
      blocks: [
        { p: 'Cada pacote do KaririCode declara a versão e o nível da ARFA que segue, e uma suíte de conformidade (`ArfaConformanceTest`, ou `SpecConformanceTest` no kariricode/exception) confere as regras automaticamente, junto com as regras da [KaririCode Specification](https://spec.kariricode.org/pt-br/): classes concretas finais, objetos de valor readonly, nenhum estado estático mutável, constantes tipadas e os níveis declarados, entre outras. Os pacotes publicados em [kariricode.org](https://kariricode.org/pt-br/) declaram o nível 1:' },
        { table: {
          caption: 'Pacotes em kariricode.org que declaram conformidade com a ARFA 1.3',
          head: ['Pacote', 'Nível', 'Como os princípios aparecem'],
          rows: [
            ['[kariricode/contract](https://github.com/KaririCode-PHP/contract)', '1,\u00a0Core', 'Só interfaces, com assinaturas síncronas; os contratos não carregam dados de transporte (P4); as mudanças são aplicadas a uma cópia, o que permite DPOs readonly (P1)'],
            ['[kariricode/exception](https://github.com/KaririCode-PHP/exception)', '1,\u00a0Core', 'Os blocos de código e a tabela de códigos são valores readonly (P1); seis famílias nomeiam a falha e não carregam código de status, que a borda HTTP mapeia (P4); toda falha carrega um código estável do bloco do seu componente, impresso com o prefixo, como EX_1504, e os caracteres de controle da mensagem são escapados para que ela não forje uma linha de log (P5)'],
            ['[kariricode/framework](https://github.com/KaririCode-PHP/framework)', '1,\u00a0Core', 'Aplicação, kernel e valores são finais e readonly (P1); a aplicação não conhece protocolo (P4); um relatório de inicialização registra ambiente, providers e duração (P5)'],
            ['[kariricode/processor-pipeline](https://github.com/KaririCode-PHP/processor-pipeline)', '1,\u00a0Core', 'O pipeline e seus decoradores são readonly (P1); nenhum tipo de transporte (P4); a mesma identidade de etapa nas exceções, no observador, no trace e nas chaves de erro (P5)'],
            ['[kariricode/parser](https://github.com/KaririCode-PHP/parser)', '1,\u00a0Core', 'Os cinco, lidos no seu domínio: árvores imutáveis (P1), um gerador de tokens (P2), passadas escolhidas por quem chama e árvores memorizadas (P3), um registro de gramáticas (P4), diagnósticos e tempos por passada (P5)'],
          ],
        } },
        { p: 'O portal lista os pacotes publicados até agora, com referência de API, arquitetura e decisões; a lista cresce conforme novos pacotes são lançados.' },
      ],
    },
    {
      id: 'historico',
      heading: 'Histórico de versões',
      blocks: [
        { table: {
          caption: 'Versões da especificação ARFA',
          head: ['Versão', 'Data', 'Mudanças'],
          rows: [
            ['1.0', 'Novembro de 2025', 'Especificação inicial'],
            ['1.1', 'Novembro de 2025', 'Errata: políticas de retenção do histórico, terminologia da reversão'],
            ['1.2', 'Novembro de 2025', 'Data Preparation Object, guia de API REST, padrões de resiliência'],
            ['1.3', 'Fevereiro de 2026', 'Três níveis de conformidade; controle heurístico no lugar de "otimização por aprendizado de máquina"; copy-on-write no lugar de economias de memória alegadas; completude do histórico ligada à política de retenção; um método de benchmark no lugar de números de vazão; só os algoritmos e teoremas que podem ser verificados (sete e cinco)'],
          ],
        } },
        { p: 'A versão 1.3 passou por duas rodadas de revisão antes da versão final. Elas corrigiram a ordem das fases do DPO na visão geral, definiram `∘` como pipe, separaram `addError` do contador de versão, passaram a guardar um snapshot em cada transição para que a reversão possa restaurar dados, alinharam o `FailFast` entre o algoritmo e o código de referência e listaram cinco algoritmos de limitação de taxa em vez de três.' },
      ],
    },
    {
      id: 'trabalhos-relacionados',
      heading: 'Relação com trabalhos anteriores',
      blocks: [
        { ul: [
          '[Event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (Fowler, 2005): a ARFA guarda snapshots do estado em vez de eventos e troca armazenamento por acesso direto a cada versão mantida.',
          '[Reactive Streams](https://www.reactive-streams.org/) (2014): composição parecida; a ARFA não exige backpressure no nível da especificação.',
          'Circuit breaker (Nygard, Release It!, 2ª edição, 2018): adotado diretamente para resiliência.',
          'Estruturas de dados persistentes (Okasaki, Purely Functional Data Structures, 1999): a teoria do compartilhamento estrutural; a ARFA usa o copy-on-write do runtime no lugar delas.',
          'Pipes and Filters (Hohpe e Woolf, Enterprise Integration Patterns, 2003): estendido com reconfiguração adaptativa.',
          'Referências normativas: a [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) para as palavras de exigência e a [especificação do OpenTelemetry](https://opentelemetry.io/docs/specs/otel/) para traces.',
        ] },
      ],
    },
    {
      id: 'perguntas',
      heading: 'Perguntas frequentes',
      blocks: [
        { faq: [
          { q: 'A ARFA é um framework?', a: 'Não. A ARFA é uma especificação de arquitetura. O KaririCode Framework é a sua implementação de referência em PHP 8.4 ou superior, e qualquer linguagem com valores imutáveis e funções de primeira classe pode implementá-la.' },
          { q: 'A ARFA exige PHP assíncrono?', a: 'Só a partir do nível 2. O nível 1 (Core) roda de forma síncrona no PHP-FPM, no mod_php ou na linha de comando, sem extensão e sem dependência externa.' },
          { q: 'O controle adaptativo é aprendizado de máquina?', a: 'Não. Ele avalia regras de limite escritas por operadores e muda a configuração das execuções seguintes; nada é treinado e nenhuma regra é gerada.' },
          { q: 'Qual a diferença entre a ARFA e o event sourcing?', a: 'A ARFA guarda snapshots do estado, então o estado atual é lido em tempo constante e uma versão mantida é restaurada diretamente. O event sourcing guarda eventos e reconstrói o estado repetindo-os, o que ocupa menos armazenamento em históricos longos.' },
          { q: 'Como um pacote mostra que está em conformidade?', a: 'Ele declara a versão e o nível da ARFA no composer.json e roda uma suíte de testes de conformidade. Nos níveis Reactive e Full também documenta o event loop de que depende e as funções bloqueantes a evitar.' },
        ] },
      ],
    },
  ],
};
