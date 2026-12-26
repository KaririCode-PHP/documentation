// Search metadata of the portal's own pages (home, workspaces, accessibility
// statement, 404). The generated component pages carry theirs in frontmatter
// (seo-pages.mjs); these pages are written here, in one place, with every
// number read from the admitted knowledge model.

import { directories, packages } from './directory.mjs';
import { legalMetadata } from './legal-pages.mjs';
import { readFileSync } from 'node:fs';
import { fitDescription, fitTitle, repoFile } from './site-identity.mjs';
import { articleMetadata } from './journal-discovery.mjs';
import { tutorialMetadata, tutorialPages } from './tutorials.mjs';
import { arfaLabel } from './conformance.mjs';
import { arfaSummary } from './arfa/summary.mjs';
import { aiPageMetadata } from './ai-engineering.mjs';

let modelCache = null;
const model = () => (modelCache ??= JSON.parse(readFileSync(repoFile('generated-portal-model.json'), 'utf8')));
let journalCache = null;
let tutorialsCache = null;
const journal = () => (journalCache ??= JSON.parse(readFileSync(repoFile('generated-journal.json'), 'utf8')));
const tutorials = () => (tutorialsCache ??= JSON.parse(readFileSync(repoFile('generated-tutorials.json'), 'utf8')).tutorials);

/** The Journal in one language and in reading order: each tutorial with its chapters, then the articles. */
export const journalPaths = locale => [...tutorials().filter(tutorial => tutorial.locale === locale).flatMap(tutorialPages), ...journal().filter(article => article.locale === locale)].map(({ url }) => url);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** What the admitted sources declare, e.g. "All 4 components declare ARFA 1.3, level 1 (Core)". */
export function declaredConformance(components) {
  const groups = new Map();
  for (const c of components) if (c.arfa) groups.set(arfaLabel(c.arfa), (groups.get(arfaLabel(c.arfa)) ?? 0) + 1);
  if (!groups.size) return 'No component declares an ARFA level in its source yet.';
  const n = components.length;
  const parts = [...groups].sort(([a], [b]) => (a < b ? -1 : 1)).map(([label, k]) => `${k} ${k === 1 ? 'declares' : 'declare'} ${label}`);
  if (groups.size === 1 && [...groups.values()][0] === n) return `${n === 1 ? 'The component declares' : `All ${n} components declare`} ${[...groups.keys()][0]} in their source.`;
  return `Of the ${plural(n, 'component', 'components')}, ${parts.join('; ')} in their source.`;
}

/** Lead paragraph of each workspace: the answer first, with the measured counts. */
export function centerLead(center) {
  const { components, totals } = model();
  const n = plural(components.length, 'KaririCode PHP component', 'KaririCode PHP components');
  switch (center) {
    case 'ecosystem':
      return `The Ecosystem Explorer lists ${n} at pinned source revisions, with ${totals.api} API declarations and ${totals.documents} source documents. Each card links to the README, the API reference and the architecture of its component.`;
    case 'architecture':
      return `The Architecture Center presents ARFA ${arfaSummary().version}, the reference architecture of the ${n}: five principles, a layered data flow and three conformance levels. ${declaredConformance(components)} It also maps ${totals.edges} declared dependency references and ${plural(totals.cycles, 'detected cycle', 'detected cycles')}, static relationships rather than runtime traces.`;
    case 'engineering':
      return `The Engineering Center connects ${totals.documents} source documents, decision records and specifications of ${n} to their contracts, ${plural(totals.traceLinks, 'declared traceability link', 'declared traceability links')} and ${plural(totals.evidence, 'evidence identity', 'evidence identities')}.`;
    case 'observatory':
      return `The Engineering Observatory shows what the knowledge inventory measured: ${totals.routes} documented routes, ${totals.api} API declarations, ${totals.edges} declared references, ${plural(totals.cycles, 'cycle', 'cycles')}, ${plural(totals.traceLinks, 'trace link', 'trace links')} and ${plural(totals.evidence, 'evidence identity', 'evidence identities')}. No count certifies runtime health or test results.`;
    default:
      return '';
  }
}

function centers() {
  const { components, totals } = model();
  const n = components.length;
  return {
    ecosystem: {
      heading: 'Ecosystem Explorer',
      title: fitTitle(['Ecosystem Explorer: components, versions and APIs', 'Ecosystem Explorer']),
      description: fitDescription([
        `The Ecosystem Explorer lists ${plural(n, 'KaririCode PHP component', 'KaririCode PHP components')} at pinned revisions, with ${totals.api} API declarations and ${totals.documents} source documents.`,
        'Each component links to its README, API reference and architecture.',
      ]),
    },
    architecture: {
      heading: 'Architecture Center',
      title: fitTitle(['Architecture Center: ARFA, conformance and dependencies', 'Architecture Center: ARFA and dependencies', 'Architecture Center']),
      description: fitDescription([
        [`The Architecture Center presents ARFA ${arfaSummary().version}, the reference architecture of the KaririCode components, and the conformance level each one declares.`, `ARFA ${arfaSummary().version}, the reference architecture of the KaririCode components, and the level each one declares.`],
        [`It maps ${totals.edges} declared dependency references.`, 'Dependencies are static, not runtime traces.'],
      ]),
    },
    engineering: {
      heading: 'Engineering Center',
      title: fitTitle(['Engineering Center: documents, decisions and evidence', 'Engineering Center']),
      description: fitDescription([
        `The Engineering Center connects ${totals.documents} source documents, decision records and specifications to contracts, traceability links and evidence identities.`,
        `${plural(totals.traceLinks, 'traceability link is', 'traceability links are')} declared at the current revisions.`,
      ]),
    },
    observatory: {
      heading: 'Engineering Observatory',
      title: fitTitle(['Engineering Observatory: knowledge inventory', 'Engineering Observatory']),
      description: fitDescription([
        `The Engineering Observatory counts ${totals.routes} documented routes, ${totals.api} API declarations, ${totals.edges} declared references and ${plural(totals.evidence, 'evidence identity', 'evidence identities')}.`,
        ['No count certifies runtime health, quality scores or test results.', 'Counts are measured facts, not quality scores.'],
      ]),
    },
  };
}

/**
 * Metadata of a portal page by path, or null. Fields: heading (visible H1),
 * title (<title>), description, lang, type (Open Graph), crumbs, noindex.
 */
export function portalPage(path) {
  if (path === '/ai/' || path === '/pt-br/ai/') {
    const pt = path.startsWith('/pt-br/');
    const lang = pt ? 'pt-BR' : 'en';
    const meta = aiPageMetadata[lang];
    return { ...meta, lang, type: 'article', crumbs: [
      { name: pt ? 'Início' : 'Home', path: pt ? '/pt-br/' : '/' },
      { name: meta.heading, path },
    ] };
  }
  const lib = /^\/(pt-br\/)?libraries\/([a-z0-9-]+)\/$/.exec(path);
  if (lib) {
    const pkg = packages.find(p => p.repo === lib[2]);
    if (!pkg) return null;
    const pt = Boolean(lib[1]);
    const home = pt ? '/pt-br/' : '/';
    const heading = pkg.package;
    const description = fitDescription([pt ? pkg.pt : pkg.en, pt ? [
      'Veja os requisitos de instalação, o código e os testes do pacote '+heading,
      'Conheça o código e as dependências de '+heading,
      'Confira o código e os testes do pacote', 'Consulte as dependências'
    ] : [
      'Check the requirements, source code and test files for the PHP package '+heading,
      'Review the code and dependencies for '+heading,
      'See the source code and requirements', 'Review the source'
    ]]);
    const lead = (pt ? pkg.pt : pkg.en) + (pt
      ? ' Confira os requisitos do Composer e abra a declaração de '+pkg.source.split('/').pop()+' na revisão analisada para entender como o pacote funciona.'
      : ' Check the Composer requirements and open the declaration in '+pkg.source.split('/').pop()+' at the reviewed revision to see how the package works.');
    return { heading, description, lead, title: fitTitle([heading + (pt ? ' para PHP' : ' for PHP')]), lang:pt?'pt-BR':'en', type:'article',
      crumbs:[{name:pt?'Início':'Home',path:home},{name:pt?'Bibliotecas':'Libraries',path:home+'libraries/'},{name:heading,path}] };
  }
  const directory = /^\/(pt-br\/)?(libraries|commands|api)\/$/.exec(path);
  if (directory) {
    const pt = Boolean(directory[1]);
    const [heading, description] = directories[directory[2]][pt ? 1 : 0];
    return { heading, description, title: fitTitle([heading]), lang: pt ? 'pt-BR' : 'en', type: 'article',
      crumbs: [{name: pt ? 'Início' : 'Home', path: pt ? '/pt-br/' : '/'}, {name: heading, path}] };
  }
  if (/^\/(?:pt-br\/)?journal\/[a-z0-9-]+\//.test(path)) return articleMetadata(journal(), path) ?? tutorialMetadata(tutorials(), path);
  const legal = Object.hasOwn(legalMetadata, path) ? legalMetadata[path] : null;
  if (legal) {
    const pt = legal.lang === 'pt-BR';
    return { ...legal, type: 'article', crumbs: [
      { name: pt ? 'Início' : 'Home', path: pt ? '/pt-br/' : '/' },
      { name: legal.heading, path },
    ] };
  }
  if (path === '/') {
    return {
      heading: 'KaririCode Framework',
      title: 'KaririCode Framework for PHP applications and APIs',
      description: 'Build an API and a console command around the same PHP business rule. Explore KaririCode libraries, try kcli and check your project with DevKit.',
      lang: 'en',
      type: 'website',
      crumbs: null,
    };
  }
  if (path === '/pt-br/') {
    return {
      heading: 'KaririCode Framework',
      title: 'KaririCode Framework para aplicações e APIs em PHP',
      description: 'Use a mesma regra de negócio em uma API e no terminal com PHP. Explore as bibliotecas KaririCode, crie fluxos com kcli e valide o projeto com o DevKit.',
      lang: 'pt-BR',
      type: 'website',
      crumbs: null,
    };
  }
  const center = /^\/centers\/([a-z]+)\/$/.exec(path)?.[1];
  if (center) {
    const page = centers()[center];
    if (page) return { ...page, lang: 'en', type: 'article', crumbs: [{ name: 'Home', path: '/' }, { name: page.heading, path }] };
  }
  if (path === '/accessibility/') {
    return {
      heading: 'Accessibility statement',
      title: 'Accessibility statement | KaririCode',
      description: 'How kariricode.org meets WCAG 2.2 level AA, what the automated checks verify on every publication, the known limits and how to report a barrier.',
      lang: 'en',
      type: 'article',
      crumbs: [{ name: 'Home', path: '/' }, { name: 'Accessibility statement', path }],
    };
  }
  if (path === '/pt-br/acessibilidade/') {
    return {
      heading: 'Declaração de acessibilidade',
      title: 'Declaração de acessibilidade | KaririCode',
      description: 'Como o kariricode.org atende à WCAG 2.2 nível AA e à ABNT NBR 17225:2025, o que as verificações conferem a cada publicação e como relatar uma barreira.',
      lang: 'pt-BR',
      type: 'article',
      crumbs: [{ name: 'Início', path: '/pt-br/' }, { name: 'Declaração de acessibilidade', path }],
    };
  }
  if (path === '/404/' || path === '/404') {
    return {
      heading: 'Page not found',
      title: 'Page not found | KaririCode',
      description: 'The page you requested does not exist on kariricode.org. Search the documentation or start again from the KaririCode Framework home page.',
      lang: 'en',
      type: 'website',
      crumbs: null,
      noindex: true,
    };
  }
  return null;
}
