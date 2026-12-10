// Search metadata of the portal's own pages (home, workspaces, accessibility
// statement, 404). The generated component pages carry theirs in frontmatter
// (seo-pages.mjs); these pages are written here, in one place, with every
// number read from the admitted knowledge model.

import { readFileSync } from 'node:fs';
import { fitDescription, fitTitle, repoFile } from './site-identity.mjs';

let modelCache = null;
const model = () => (modelCache ??= JSON.parse(readFileSync(repoFile('generated-portal-model.json'), 'utf8')));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Lead paragraph of each workspace: the answer first, with the measured counts. */
export function centerLead(center) {
  const { components, totals } = model();
  const n = plural(components.length, 'KaririCode PHP component', 'KaririCode PHP components');
  switch (center) {
    case 'ecosystem':
      return `The Ecosystem Explorer lists ${n} at pinned source revisions, with ${totals.api} API declarations and ${totals.documents} source documents. Each card links to the README, the API reference and the architecture of its component.`;
    case 'architecture':
      return `The Architecture Center maps ${totals.edges} declared dependency references across ${n}, with namespace metrics and ${plural(totals.cycles, 'detected cycle', 'detected cycles')}. The graph explorer shows the same static relationships; they are not runtime traces.`;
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
      title: fitTitle(['Architecture Center: dependencies, metrics and cycles', 'Architecture Center']),
      description: fitDescription([
        `The Architecture Center maps ${totals.edges} declared dependency references across ${plural(n, 'component', 'components')}, with namespace metrics and ${plural(totals.cycles, 'cycle', 'cycles')}.`,
        ['Static relationships from the source, not runtime traces.', 'Static relationships only.'],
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
  if (path === '/') {
    return {
      heading: 'KaririCode Framework',
      title: 'KaririCode Framework: PHP component documentation',
      description: 'Documentation of the KaririCode Framework PHP components: API reference, architecture maps, decision records and guides, built from each source.',
      lang: 'en',
      type: 'website',
      crumbs: null,
    };
  }
  if (path === '/pt-br/') {
    return {
      heading: 'KaririCode Framework',
      title: 'KaririCode Framework: documentação dos componentes PHP',
      description: 'Documentação dos componentes PHP do KaririCode Framework: referência de API, mapas de arquitetura, registros de decisão e guias gerados do código-fonte.',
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
