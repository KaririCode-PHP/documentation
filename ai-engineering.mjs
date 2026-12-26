// Editorial claims are scoped to source revisions, not inferred from CI status.
// This snapshot does not participate in runtime or release admission.
const org = 'https://github.com/KaririCode-PHP';
const component = (repo, revision, label, status, evidencePath, en, pt) => ({
  repo, revision, label, status, en, pt,
  evidencePath, source: `${org}/${repo}/blob/${revision}/${evidencePath}`,
});

export const aiComponents = [
  component('ai-platform', '5b3e8585d92a8694e4b09feb7b47d31553e35f36', 'AI Platform', 'design', 'docs/quality/P1-ENTRY-GATE.md',
    'Planned provider-neutral chat and embeddings, bounded responses and budget accounting. P1 authorizes a synthetic bounded response slice, not live inference.',
    'Projeto de chat e embeddings independentes de provedor, respostas limitadas e contabilização de orçamento. P1 autoriza uma fatia sintética de resposta limitada, não inferência real.'),
  component('mcp', '34290d9101a16ad9e61cd44c7bcb24662feb2185', 'MCP', 'review', 'docs/quality/M1-RUNTIME.md',
    'An unreleased application tool server over stdio (revision 2026-07-28). The M1 implementation is under review; HTTP and runtime admission remain outside this slice.',
    'Servidor de ferramentas de aplicação via stdio (revisão 2026-07-28), sem release. A implementação M1 está em revisão; HTTP e admissão de runtime continuam fora desta fatia.'),
  component('ai-agent', 'ddf42189881a85b0d8dfd8c81ee42190f1677c81', 'AI Agent', 'design', 'docs/spec/KC-AI-011.md',
    'Proposed bounded orchestration, durable invocation, authorization and reconciliation of uncertain effects. No agent runtime is released.',
    'Proposta de orquestração limitada, invocação durável, autorização e reconciliação de efeitos incertos. Nenhum runtime de agente foi publicado.'),
  component('ai-knowledge', '2679e3c00f30ecd6998d24b6ce34f534b0898c28', 'AI Knowledge', 'design', 'docs/spec/KC-AI-012.md',
    'Proposed tenant-scoped retrieval, versioned provenance and citation support. No storage adapter or RAG runtime is released.',
    'Proposta de recuperação por tenant, proveniência versionada e suporte a citações. Nenhum adaptador de armazenamento ou runtime RAG foi publicado.'),
];

export const aiStatus = {
  design: ['Specification / design', 'Especificação / projeto'],
  review: ['Implementation in review', 'Implementação em revisão'],
};

export const aiPageMetadata = {
  en: {
    heading: 'Engineering AI with KaririCode',
    title: 'Engineering AI with KaririCode and DevKit',
    description: 'Explore the AI component roadmap, explicit trust boundaries and DevKit workflows for specification-driven engineering and evidence-based admission.',
    lead: 'KaririCode applies its engineering specifications to the development of optional AI components. The portfolio separates model inference, application tools, agent orchestration and retrieval, with explicit trust boundaries and evidence required before admission.',
  },
  'pt-BR': {
    heading: 'Engenharia de IA com KaririCode',
    title: 'Engenharia de IA com KaririCode e DevKit',
    description: 'Conheça o plano dos componentes de IA, as fronteiras de confiança e o fluxo DevKit para engenharia orientada a especificações e evidências.',
    lead: 'O KaririCode aplica suas especificações de engenharia ao desenvolvimento de componentes opcionais de IA. O portfólio separa inferência, ferramentas da aplicação, orquestração de agentes e recuperação de informação, com fronteiras de confiança e evidências exigidas antes da admissão.',
  },
};

export const aiReferences = {
  specification: `${org}/specification/tree/d65c082fabee0f950452ce92a07cff472a04cc9e`,
  portfolio: `${org}/ai-platform/blob/${aiComponents[0].revision}/docs/architecture/PORTFOLIO.md`,
  entry: `${org}/ai-platform/blob/${aiComponents[0].revision}/docs/quality/P1-ENTRY-GATE.md`,
  admission: `${org}/ai-platform/blob/${aiComponents[0].revision}/docs/quality/ADMISSION.md`,
  devkit: `${org}/devkit/releases/tag/v1.12.1`,
};

const devkitCommand = (command, path, en, pt) => ({ command, en, pt, source: `${org}/devkit/blob/c75a510b96f5e487deff481584792ab7a89f9ca4/src/Command/${path}.php` });

export const aiCommands = [
  devkitCommand('kcode agent:skill', 'AgentSkillCommand', 'Print the versioned agent guidance to standard output. Review it before installing it in your coding agent.', 'Imprime a orientação versionada na saída padrão. Revise antes de instalá-la no agente de código.'),
  devkitCommand('kcode mcp', 'McpCommand', 'Run inside a trusted PHP project. Configure this as the engineering MCP client’s stdio server command; it waits for protocol messages until the client closes input. It is not a one-shot terminal example.', 'Execute dentro de um projeto PHP confiável. Configure como comando do servidor stdio do cliente MCP de engenharia; ele aguarda mensagens do protocolo até o cliente encerrar a entrada. Não é um exemplo isolado de terminal.'),
  devkitCommand('kcode quality', 'QualityCommand', 'Run inside a trusted PHP component after installing its locked dependencies and initializing DevKit. This executes the component’s code: style, static analysis, provider checks and tests. It is not a standalone portal command or release admission.', 'Execute em um componente PHP confiável após instalar as dependências travadas e inicializar o DevKit. Executa o código do componente: estilo, análise estática, providers e testes. Não é um comando isolado do portal nem admissão de release.'),
];
