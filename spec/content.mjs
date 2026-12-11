// What spec.kariricode.org says about the KaririCode Specification, apart from
// the specification itself: the title, description, lead and facts of each page,
// the Portuguese landing page and the interface words. The normative text is
// never here: every module page renders its file from the pinned specification repository unchanged.
//
// Inline syntax in these strings: `code`, [label](url) and **strong**.

import { readFileSync } from 'node:fs';
import { loadSpecification } from '../scripts/specification.mjs';

const SPECIFICATION = loadSpecification();
/** The pinned KaririCode-PHP/specification checkout (registry/specification.json). */
export const SPEC_DIR = SPECIFICATION.dir;
export const SOURCE = SPECIFICATION.source;
export const ARFA = SPECIFICATION.arfa;
export const VERSION = SOURCE.version;
/** The last erratum the changelog module defines. */
export const LAST_ERRATUM = 'E-' + String(Math.max(...[...readFileSync(SPEC_DIR + '/spec/07-Changelog-and-Errata.md', 'utf8')
  .matchAll(/^### E-(\d{3})\b/gm)].map(m => Number(m[1])))).padStart(3, '0');
export const SHORT_COMMIT = SOURCE.commit.slice(0, 7);

/**
 * The signed release tag of the pin, { tag, date }, when registry/specification.json
 * names one; scripts/specification.mjs has verified its signature. Null otherwise.
 */
export const RELEASE = SOURCE.release;
/** The tree of the release tag on GitHub, when the pin has one. */
const TAG_URL = RELEASE ? `https://github.com/${SOURCE.repository}/tree/${RELEASE.tag}` : null;

/**
 * The status the site shows. Releases are signed tags (§32.2), and a release
 * candidate becomes final once its author signs the release tag; so a release
 * candidate pinned through its verified tag is shown as final. Any other status
 * is shown as the manifest gives it.
 */
export function effectiveStatus(status, release) {
  return status === 'release-candidate' && release ? 'final' : status;
}

/** The status, in each language; a status the site cannot name stops the build. */
const STATUSES = { 'release-candidate': { en: 'Release candidate', 'pt-BR': 'Versão candidata' }, final: { en: 'Final release', 'pt-BR': 'Versão final' } };
const STATUS_KEY = effectiveStatus(SOURCE.status, RELEASE);
export const STATUS = STATUSES[STATUS_KEY] ?? (() => { throw new Error(`Unknown specification status: ${STATUS_KEY}`); })();

/**
 * The release date (YYYY-MM-DD): the date of the signed tag when there is one,
 * the manifest's date otherwise; as a month and year or as a full date, in each language.
 */
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  'pt-BR': ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
};
const DATE = RELEASE?.date ?? SOURCE.released;
const [YEAR, MONTH, DAY] = (/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(DATE)) ?? (() => { throw new Error(`Unreadable specification date: ${DATE}`); })()).slice(1).map(Number);
export const RELEASED = {
  en: { month: `${MONTHS.en[MONTH - 1]} ${YEAR}`, day: `${DAY} ${MONTHS.en[MONTH - 1]} ${YEAR}` },
  'pt-BR': { month: `${MONTHS['pt-BR'][MONTH - 1].replace(/^./, c => c.toUpperCase())} de ${YEAR}`, day: `${DAY} de ${MONTHS['pt-BR'][MONTH - 1]} de ${YEAR}` },
};

/** The modules in reading order. `file` is the module under spec/ of the pinned repository. */
export const MODULES = [
  {
    file: '01-Foundations.md',
    path: '/foundations/',
    code: '01',
    part: 'Part I',
    sections: '§1–§4',
    h1: 'Foundations',
    title: `Foundations: KaririCode Specification ${VERSION}`,
    description: `Part I of the KaririCode Specification ${VERSION}: the philosophy, the literature map, the five ARFA 1.3 principles and the three conformance levels.`,
    lede: `Part I of the KaririCode Specification ${VERSION} states the philosophy behind every rule, maps each concept to its primary source, gives the five ARFA 1.3 principles with their formal definitions and defines the three conformance levels of ARFA 1.3: Core, Reactive and Full.`,
    pt: { name: 'Parte I, Fundamentos', covers: 'Filosofia, mapa da literatura, os cinco princípios da ARFA e os três níveis de conformidade' },
  },
  {
    file: '02-Type-System-and-Domain-Modeling.md',
    path: '/type-system/',
    code: '02',
    part: 'Part II',
    sections: '§5–§12',
    h1: 'Type System and Domain Modeling',
    title: `Type System and Domain Modeling: KaririCode Spec ${VERSION}`,
    description: `Part II of the KaririCode Specification ${VERSION}: DPOs, value objects and entities, aggregates, the error model, reconstitution, enums, hooks and concurrency.`,
    lede: 'Part II defines the three type categories (DPO, value object and entity), how to make illegal states unrepresentable, aggregates, the hybrid error model of domain results and exceptions, serialization and reconstitution through a hydrator, enums, property hooks and the state rules for persistent runtimes.',
    pt: { name: 'Parte II, Sistema de tipos e modelagem de domínio', covers: 'Taxonomia de tipos (DPO, objeto de valor, entidade), estados ilegais irrepresentáveis, agregados, modelo de erros, serialização e reconstituição, enums, property hooks, concorrência e segurança de estado' },
  },
  {
    file: '03-Code-Standardization.md',
    path: '/code-standardization/',
    code: '03',
    part: 'Part III',
    sections: '§13–§19',
    h1: 'Code Standardization',
    title: `Code Standardization: KaririCode Specification ${VERSION}`,
    description: `Part III of the KaririCode Specification ${VERSION}: complexity budgets, algorithmic cost, performance, method design, naming, documentation and testing.`,
    lede: 'Part III sets the complexity budgets, the algorithmic cost a measurement proves and how performance is measured, the method and module design rules that reconcile Martin and Ousterhout, connascence as the coupling metric, the naming conventions, the documentation standard with examples that run, the prohibited antipatterns and the testing standard, with property-based and mutation testing.',
    pt: { name: 'Parte III, Padronização de código', covers: 'Orçamentos de complexidade, custo algorítmico e desempenho medido, desenho de métodos (Martin × Ousterhout), conascença, nomes, documentação, antipadrões e padrão de testes' },
  },
  {
    file: '04-Security.md',
    path: '/security/',
    code: '04',
    part: 'Part IV',
    sections: '§20–§24',
    h1: 'Security',
    title: `Security: KaririCode Specification ${VERSION}`,
    description: `Part IV of the KaririCode Specification ${VERSION}: security tenets, OWASP Top 10:2025 and ASVS 5.0 maps, controls, a fail-closed gate, vulnerability handling.`,
    lede: 'Part IV makes security a design property: four tenets led by fail closed, a control for each OWASP Top 10:2025 category, the OWASP ASVS 5.0 level each component must reach, concrete controls from injection to telemetry and the gate a component passes before it ships.',
    pt: { name: 'Parte IV, Segurança', covers: 'Filosofia de segurança, mapas do OWASP Top 10:2025 e do ASVS 5.0, controles concretos e o portão de segurança' },
  },
  {
    file: '05-Aesthetics.md',
    path: '/aesthetics/',
    code: '05',
    part: 'Part V',
    sections: '§25–§27',
    h1: 'Aesthetics',
    title: `Aesthetics: KaririCode Specification ${VERSION}`,
    description: `Part V of the KaririCode Specification ${VERSION}: code aesthetics above PER Coding Style 3.1, CLI output and error messages, and UI design tokens.`,
    lede: 'Part V treats beauty as low cognitive load: vertical rhythm, line length and member order above the PER Coding Style 3.1 floor, the shape of CLI output and error messages, and the design tokens and WCAG 2.2 AA requirements for components that render a user interface.',
    pt: { name: 'Parte V, Estética', covers: 'Estética do código e das saídas (CLI e mensagens de erro) e tokens de design de interface (WCAG 2.2 AA)' },
  },
  {
    file: '06-Process-and-Governance.md',
    path: '/process-and-governance/',
    code: '06',
    part: 'Part VI',
    sections: '§28–§33',
    h1: 'Process and Governance',
    title: `Process and Governance: KaririCode Specification ${VERSION}`,
    description: `Part VI of the KaririCode Specification ${VERSION}: the 18 principles, quality gate, PHP 8.4, ecosystem, versioning, CI and release integrity, migration.`,
    lede: 'Part VI turns the standard into a process: the 18 principles, the automated quality gate with the production-readiness gates G1 to G6, the PHP 8.4 features every component uses, integration through kariricode/contract, release governance with the compatibility promise, CI hardening and release integrity, and the migration steps from the previous version.',
    pt: { name: 'Parte VI, Processo e governança', covers: 'Os 18 princípios, o portão de qualidade, recursos do PHP 8.4+, integração com o ecossistema, versionamento e migração' },
  },
  {
    file: '07-Changelog-and-Errata.md',
    path: '/changelog-and-errata/',
    code: '07',
    part: 'Errata',
    sections: `E-001 to ${LAST_ERRATUM}`,
    h1: 'Changelog and Errata',
    title: `Changelog and Errata: KaririCode Specification ${VERSION}`,
    description: `Every correction of the KaririCode Specification up to ${VERSION}, from E-001 to ${LAST_ERRATUM}, with how it was found and the resolution that made it binding.`,
    lede: `The changelog lists every erratum of the KaririCode Specification, E-001 to ${LAST_ERRATUM}, with the problem, how it was found and its resolution. Errata are binding in place, and each version says which ones it adds.`,
    pt: { name: 'Changelog e errata', covers: 'Cada correção, com o método que a encontrou e a resolução' },
  },
  {
    file: '08-Proof-Checklist.md',
    path: '/proof-checklist/',
    code: '08',
    part: 'Proof',
    sections: 'Module 08',
    h1: 'Proof Checklist',
    title: `Proof Checklist: KaririCode Specification ${VERSION}`,
    description: `How the KaririCode Specification ${VERSION} was verified: compiled PHP examples, runtime checks, audited CI, external sources and the items still open.`,
    lede: `The proof checklist records how version ${VERSION} was verified: PHP examples compiled and loaded on PHP 8.4 and 8.5, the runtime behavior behind the rules, the repository and CI audited with specialized tools, the grounding in KaririCode Devkit and the components, the external sources and what remains open.`,
    pt: { name: 'Checklist de provas', covers: 'A verificação desta versão: o que está provado, com qual ferramenta, e o que segue em aberto' },
  },
];

/** The file every module page and the overview link to as the index. */
export const INDEX_FILE = '00-README.md';

/** Interface words, by language. */
export const UI = {
  en: {
    lang: 'en',
    skip: 'Skip to content',
    mainNav: 'Main',
    nav: [
      ['/#how-the-modules-fit-together', 'Modules'],
      ['/changelog-and-errata/', 'Errata'],
      ['/proof-checklist/', 'Proof'],
      ['https://arfa.kariricode.org/', 'ARFA 1.3'],
    ],
    otherLanguage: { href: '/pt-br/', label: 'Português', lang: 'pt-BR' },
    site: `Spec ${VERSION}`,
    home: 'https://kariricode.org/',
    logoAlt: 'KaririCode',
    breadcrumb: 'Breadcrumb',
    crumbs: [['https://kariricode.org/', 'KaririCode'], ['/', 'Specification']],
    modules: 'Modules',
    toc: 'On this page',
    pager: 'Previous and next module',
    previous: 'Previous',
    next: 'Next',
    overview: 'Overview',
    tableRegion: 'Table',
    helpNav: 'Help',
    help: [
      ['https://github.com/KaririCode-PHP', 'Source code on GitHub'],
      ['https://kariricode.org/accessibility/', 'Accessibility'],
      ['https://github.com/KaririCode-PHP/documentation/issues', 'Report a problem'],
    ],
    footer: `KaririCode Specification ${VERSION}, the code-quality standard of the KaririCode Framework, by Walmir Silva under the MIT license. Its architecture is [ARFA 1.3](https://arfa.kariricode.org/). Part of the [KaririCode documentation](https://kariricode.org/).`,
    facts: { sections: 'Sections', version: 'Version', source: 'Source file', markdown: 'Markdown' },
  },
  'pt-BR': {
    lang: 'pt-BR',
    skip: 'Pular para o conteúdo',
    mainNav: 'Principal',
    nav: [
      ['/pt-br/#modulos', 'Módulos'],
      ['/changelog-and-errata/', 'Errata'],
      ['/proof-checklist/', 'Provas'],
      ['https://arfa.kariricode.org/pt-br/', 'ARFA 1.3'],
    ],
    otherLanguage: { href: '/', label: 'English', lang: 'en' },
    site: `Spec ${VERSION}`,
    home: 'https://kariricode.org/pt-br/',
    logoAlt: 'KaririCode',
    breadcrumb: 'Trilha de navegação',
    crumbs: [['https://kariricode.org/pt-br/', 'KaririCode'], ['/pt-br/', 'Specification']],
    modules: 'Módulos (em inglês)',
    toc: 'Nesta página',
    tableRegion: 'Tabela',
    helpNav: 'Ajuda',
    help: [
      ['https://github.com/KaririCode-PHP', 'Código-fonte no GitHub'],
      ['https://kariricode.org/pt-br/acessibilidade/', 'Acessibilidade'],
      ['https://github.com/KaririCode-PHP/documentation/issues', 'Relatar um problema'],
    ],
    footer: `KaririCode Specification ${VERSION}, o padrão de qualidade de código do KaririCode Framework, de Walmir Silva, sob a licença MIT. A arquitetura é a [ARFA 1.3](https://arfa.kariricode.org/pt-br/). Faz parte da [documentação do KaririCode](https://kariricode.org/pt-br/).`,
  },
};

/** The English overview: hero texts around the master index (00-README.md). */
export const OVERVIEW = {
  lang: 'en',
  path: '/',
  h1: 'KaririCode Specification',
  title: `KaririCode Specification ${VERSION}: PHP code-quality standard`,
  description: 'The code-quality standard of the KaririCode Framework for PHP 8.4+: types, errors, security, code style, aesthetics and the quality gate, on ARFA 1.3.',
  eyebrow: `Version ${VERSION} · ARFA 1.3 · ${STATUS.en}`,
  lede: `The KaririCode Specification is the code-quality standard every component of the KaririCode Framework follows. Version ${VERSION} applies the ARFA 1.3 architecture to PHP 8.4 and later in eight modules: foundations, type system, code standardization, security, aesthetics, process, errata and the proof of verification.`,
  facts: [
    ['Version', `${VERSION} (ARFA 1.3)`],
    ['Status', STATUS.en],
    ...(RELEASE ? [['Tag', `[\`${RELEASE.tag}\`](${TAG_URL}), signed by the author`]] : []),
    ['Date', RELEASED.en.month],
    ['Author', 'Walmir Silva'],
    ['License', 'MIT'],
  ],
  cta: [
    ['/foundations/', 'Start with Part I: Foundations'],
    ['/changelog-and-errata/', 'Read the errata'],
  ],
  about: {
    id: 'about-this-site',
    heading: 'About this site',
    blocks: [
      { p: `This site renders the nine modules of the specification repository at ${RELEASE ? `the signed tag \`${RELEASE.tag}\` (commit \`${SHORT_COMMIT}\`, ${RELEASED.en.day})` : `commit \`${SHORT_COMMIT}\` (${RELEASED.en.day})`} without editing them. Only the summary at the top of each page and the facts beside it are written for the site.` },
      { p: 'Each page also exists in Markdown, at `index.html.md` under its address, and [/llms-full.txt](/llms-full.txt) holds the whole specification in one file. Section and errata references (§N, E-NNN) link to where they are defined.' },
    ],
  },
};

/** The Portuguese landing page: the same specification, introduced in Portuguese. */
export const OVERVIEW_PT = {
  lang: 'pt-BR',
  path: '/pt-br/',
  h1: 'KaririCode Specification',
  title: `KaririCode Specification ${VERSION}: qualidade de código PHP`,
  description: 'O padrão de qualidade de código do KaririCode Framework para PHP 8.4+: tipos, erros, segurança, estilo, estética e portão de qualidade, sobre a ARFA 1.3.',
  eyebrow: `Versão ${VERSION} · ARFA 1.3 · ${STATUS['pt-BR']}`,
  lede: `A KaririCode Specification é o padrão de qualidade de código que todo componente do KaririCode Framework segue. A versão ${VERSION} aplica a arquitetura ARFA 1.3 ao PHP 8.4 ou superior em oito módulos: fundamentos, sistema de tipos, padronização de código, segurança, estética, processo, errata e a prova de verificação.`,
  facts: [
    ['Versão', `${VERSION} (ARFA 1.3)`],
    ['Situação', STATUS['pt-BR']],
    ...(RELEASE ? [['Tag', `[\`${RELEASE.tag}\`](${TAG_URL}), assinada pelo autor`]] : []),
    ['Data', RELEASED['pt-BR'].month],
    ['Autor', 'Walmir Silva'],
    ['Licença', 'MIT'],
  ],
  cta: [
    ['/foundations/', 'Começar pela Parte I (em inglês)'],
    ['#modulos', 'Ver os módulos'],
  ],
  sections: [
    {
      id: 'modulos',
      heading: 'Os módulos',
      blocks: [
        { p: 'O texto normativo está em inglês, dividido em módulos que levam a mesma versão. Os números de seção (§N) são globais: valem para a especificação inteira, qualquer que seja o módulo.' },
        { modules: true },
      ],
    },
    {
      id: 'resumo',
      heading: 'Resumo em um parágrafo',
      blocks: [
        { p: 'O código KaririCode segue a **ARFA 1.3** (P1 estado imutável · P2 fluxo reativo · P3 controle adaptativo por métricas · P4 independência de protocolo · P5 observabilidade contínua), no nível de conformidade **1 Core**, **2 Reactive** ou **3 Full**. Os tipos de domínio são **DPO, Value Object e Entity**, e os estados ilegais ficam irrepresentáveis. O **modelo de erros é híbrido**: objetos de resultado de domínio para os desfechos esperados, a hierarquia `Contract\\Exception\\*` para violações, `NotFound` e falhas de infraestrutura (fail-fast, com uma consulta `canX()` ao lado), e os caminhos de segurança **falham fechados**; a mônada genérica `Result<T,E>` é opcional. A reconstituição usa o **Data Mapper com Hydrator** do ORM (`newInstanceWithoutConstructor`, sem revalidar). O acoplamento é medido pela **conascença**, a complexidade por **orçamentos**, a segurança pelo **OWASP ASVS 5.0 e o Top 10:2025**, a formatação pelo **PER Coding Style** e as interfaces por **tokens de design e WCAG 2.2 AA**. A qualidade é **verificada, não afirmada**: o portão roda pelo KaririCode Devkit, e o portão de segurança **falha fechado**, ou seja, uma verificação que não terminou nunca passa.' },
        { p: 'Este parágrafo traduz o resumo do índice da especificação ([em inglês](/#the-one-paragraph-summary)).' },
      ],
    },
    {
      id: 'como-declarar',
      heading: 'Como um componente declara a conformidade',
      blocks: [
        { p: 'O componente declara a conformidade no `composer.json` (§4). `arfa` e `asvs` são exigidos pelo portão G4 (§29.3). `spec` é recomendado (E-044) e registra a versão da especificação contra a qual o componente foi verificado.' },
        { code: { label: 'composer.json de um componente', lang: 'json', text: `{\n  "extra": {\n    "kariricode": {\n      "arfa": { "version": "1.3", "level": 1 },\n      "asvs": { "version": "5.0", "level": 2 },\n      "spec": "${VERSION}"\n    }\n  }\n}` } },
        { p: 'Depois, o componente passa pelo portão de qualidade (§29) e pelas regras dos testes de conformidade (§29.2). Componentes novos seguem a versão atual; os existentes migram conforme a §33.' },
      ],
    },
    {
      id: 'como-citar',
      heading: 'Como citar',
      blocks: [
        { p: `Cite pela versão e pela seção global, por exemplo **"KaririCode Spec V${VERSION} §8.2"** (modelo de erros) ou **"V${VERSION} §9.2"** (reconstituição). Errata, como **"E-035"**. Como os números de seção são globais, a citação não é ambígua, qualquer que seja o arquivo em que a seção está.` },
      ],
    },
    {
      id: 'sobre-este-site',
      heading: 'Sobre este site',
      blocks: [
        { p: `O site mostra os nove módulos do repositório da especificação ${RELEASE ? `na tag assinada \`${RELEASE.tag}\` (commit \`${SHORT_COMMIT}\`, ${RELEASED['pt-BR'].day})` : `no commit \`${SHORT_COMMIT}\` (${RELEASED['pt-BR'].day})`}, sem editar o texto. Só o resumo no topo de cada página e os dados ao lado dele são escritos para o site.` },
        { p: 'Cada página também existe em Markdown, em `index.html.md` sob o mesmo endereço, e o arquivo [/llms-full.txt](/llms-full.txt) reúne a especificação inteira. As referências de seção e de errata (§N, E-NNN) levam ao ponto em que são definidas.' },
      ],
    },
  ],
};
