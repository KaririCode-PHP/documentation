// Search metadata of the generated component pages: the visible heading, the
// <title>, the meta description, the answer-first lead and the breadcrumb.
//
// Every value is projected from the admitted page itself (route, source text,
// declarations, counts); nothing is invented. Titles and descriptions follow
// the search gate (site-identity.mjs): unique, fact first, inside the limits.

import { decisionMeta, docLines, firstSentence, inlineTags, markdownParagraph, markdownTitle, readingMinutes, sections } from './portal-highlights.mjs';
import { clean, fitDescription, fitTitle, sentence, shortenHeading, titleText, truncateTitle, words, LIMITS } from './site-identity.mjs';

const list = value => (Array.isArray(value) ? value : []);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const shortRevision = version => (/^[a-f0-9]{40}$/.test(String(version)) ? String(version).slice(0, 7) : String(version));

/** Label of a document by its declared kind. */
const DOCUMENT_KIND = {
  decision: 'Architecture decision record',
  specification: 'Specification',
  document: 'Guide',
  overview: 'README',
  translation: 'Translation',
};

/** A phpDoc summary as one complete sentence (no ellipsis), or null. */
export function phpDocSentence(doc) {
  const buffer = [];
  for (const line of docLines(doc)) {
    if (!line.trim()) { if (buffer.length) break; continue; }
    if (line.trim().startsWith('@')) break;
    buffer.push(line.trim());
  }
  const value = buffer.length ? firstSentence(inlineTags(buffer.join(' ')), 1000) : '';
  return value && !value.endsWith('…') ? sentence(value) : null;
}

/** Sections whose paragraph is metadata, not a summary of the document. */
const METADATA_SECTIONS = new Set(['status', 'date', 'dates', 'deciders', 'authors', 'author', 'version', 'supersedes', 'superseded by', 'tags', 'metadata', 'contents', 'table of contents', 'toc']);
/** A block made only of "Key: value" lines (decision and specification headers). */
const isMetadataBlock = lines => lines.every(line => /^\s*(?:[-*]\s+)?(?:\*\*|__)?[A-Z][\w ()/.-]{1,40}?(?:\*\*|__)?\s*:(?:\*\*|__)?\s+\S/.test(line));

/** The first prose paragraph of a Markdown document: outside code, lists, tables, quotes and metadata. */
export function documentParagraph(text) {
  let section = null;
  let fence = null;
  let block = [];
  const flush = () => {
    const lines = block;
    block = [];
    if (!lines.length || METADATA_SECTIONS.has(String(section).toLowerCase()) || isMetadataBlock(lines)) return null;
    const value = clean(markdownParagraph(lines.join('\n')) ?? '');
    return value.length >= 40 ? value : null;
  };
  for (const line of String(text ?? '').split('\n')) {
    const marker = /^\s*(```+|~~~+)/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = null;
      continue;
    }
    if (marker) { const found = flush(); if (found) return found; fence = marker[1]; continue; }
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) { const found = flush(); if (found) return found; section = heading[1].length > 1 ? clean(heading[2]) : null; continue; }
    if (!line.trim()) { const found = flush(); if (found) return found; continue; }
    if (/^\s*(?:[-*+]\s|\d+\.\s|\||>|!\[|\[!\[|<|---|===)/.test(line)) { const found = flush(); if (found) return found; continue; }
    block.push(line.trim());
  }
  return flush();
}

/** The first sentence of a Markdown document, complete, or null. */
export function documentSentence(text) {
  const paragraph = documentParagraph(text);
  const value = paragraph ? firstSentence(paragraph, 1000) : '';
  return value && !value.endsWith('…') ? sentence(value) : null;
}

/**
 * The lead: the first candidate (a list of sentences) inside the word limits,
 * so an optional sentence (a long PHPDoc summary) is dropped before a fact.
 */
function lead(...candidates) {
  const texts = candidates.map(c => c.map(sentence).filter(Boolean).join(' ')).filter(Boolean);
  return texts.find(t => words(t) >= LIMITS.leadWords[0] && words(t) <= LIMITS.leadWords[1]) ?? texts.at(-1) ?? '';
}

/** The first level-1 heading line of a Markdown text, outside code fences, if it opens the document. */
export function leadingHeading(text) {
  const lines = String(text ?? '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const match = /^#\s+(.+?)\s*#*\s*$/.exec(line);
    return match ? { index: i, title: clean(match[1]) } : null;
  }
  return null;
}

/** The Markdown text without its opening level-1 heading (the page renders the heading itself). */
export function withoutLeadingHeading(text) {
  const heading = leadingHeading(text);
  if (!heading) return text;
  const lines = String(text).split('\n');
  lines.splice(heading.index, 1);
  return lines.join('\n').replace(/^\n+/, '');
}

function componentPages(page, pages) {
  const { package: pkg, version } = page.route;
  return pages.filter(p => p.route.package === pkg && p.route.version === version);
}

function crumbsFor(page, pages, name) {
  const { route } = page;
  const scope = componentPages(page, pages);
  const overview = scope.find(p => p.route.kind === 'overview' && p.content.format === 'navigation');
  const api = scope.find(p => p.route.kind === 'api' && p.content.format === 'navigation');
  const crumbs = [{ name: 'Home', path: '/' }];
  if (overview && overview.route.path !== route.path) crumbs.push({ name: route.package, path: overview.route.path });
  if (api && page.content.format === 'api-reference') crumbs.push({ name: 'API reference', path: api.route.path });
  crumbs.push({ name, path: route.path });
  return crumbs;
}

/**
 * Metadata of one page: `heading` (visible H1), `titles` (candidates for
 * <title>, most complete first; `alternates` disambiguate duplicates),
 * `description` clauses, `lead` (generated pages only), `lang` and `crumbs`.
 */
function describe(page, pages) {
  const { route, content } = page;
  const pkg = route.package;
  const revision = shortRevision(route.version);
  const scope = componentPages(page, pages);
  const apiPages = scope.filter(p => p.content.format === 'api-reference');
  const documents = scope.filter(p => p.content.format === 'markdown');
  const count = kind => documents.filter(p => p.route.kind === kind).length;

  switch (content.format) {
    case 'navigation': {
      if (route.kind === 'api') {
        const kinds = {};
        for (const p of apiPages) kinds[p.content.kind ?? 'declaration'] = (kinds[p.content.kind ?? 'declaration'] ?? 0) + 1;
        const names = { class: ['class', 'classes'], interface: ['interface', 'interfaces'], enum: ['enum', 'enums'], trait: ['trait', 'traits'] };
        const parts = Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => plural(n, ...(names[k] ?? ['declaration', 'declarations'])));
        const inventory = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0] ?? '0 declarations';
        const explicit = apiPages.filter(p => p.route.kind === 'api-explicit-api').length;
        const heading = `${pkg} API reference`;
        return {
          heading,
          titles: [heading],
          description: [
            `API reference of ${pkg}: ${inventory}.`,
            [`${explicit} are declared public API and ${apiPages.length - explicit} are candidates; each page shows signatures, PHPDoc and the source line.`, `${explicit} are declared public API and ${apiPages.length - explicit} are candidates.`],
            `Revision ${revision}.`,
          ],
          lead: lead([`The ${pkg} API at revision ${revision} has ${inventory}.`, `${plural(explicit, 'declaration is', 'declarations are')} public API, and ${apiPages.length - explicit} are candidates, which are not a support guarantee.`, 'Each page shows the signature, the PHPDoc and the source line of every method and member.']),
          crumbs: crumbsFor(page, pages, 'API reference'),
        };
      }
      const readme = documents.find(p => p.route.kind === 'overview');
      const summary = readme ? documentSentence(readme.content.text) : null;
      const inventory = `${plural(apiPages.length, 'API page', 'API pages')}, ${plural(count('decision'), 'decision record', 'decision records')} and ${plural(count('specification'), 'specification', 'specifications')}`;
      return {
        heading: route.title,
        titles: [`${pkg}: PHP component documentation`, `${pkg} documentation`],
        description: [
          summary ? [`${pkg}: ${summary}`, `${pkg} is a KaririCode PHP component.`] : `${pkg} is a KaririCode PHP component.`,
          [`Documentation with ${inventory}.`, `Documentation with ${plural(apiPages.length, 'API page', 'API pages')}.`],
          `Built from revision ${revision}.`,
        ],
        lead: lead([
          summary ?? `${pkg} is a KaririCode PHP component.`,
          `${pkg} at revision ${revision} has ${inventory}${count('document') ? ', plus ' + plural(count('document'), 'guide', 'guides') : ''}, listed below.`,
        ]),
        crumbs: crumbsFor(page, pages, pkg),
      };
    }
    case 'api-reference': {
      const fqcn = String(content.name ?? route.title);
      const segments = fqcn.split('\\');
      const short = segments.at(-1);
      const namespace = segments.slice(0, -1).join('\\');
      const qualified = segments.slice(-2).join('\\');
      const kind = content.kind ?? 'declaration';
      const status = route.kind === 'api-explicit-api' ? 'declared public API' : 'an API candidate, not a support guarantee';
      const summary = phpDocSentence(content.phpDoc);
      const methods = plural(list(content.methods).length, 'method', 'methods');
      const members = plural(list(content.members).length, 'member', 'members');
      return {
        heading: route.title,
        titles: [`${short} ${kind}: ${pkg} API`, `${short}: ${pkg} API`, `${short} ${kind}`],
        alternates: [`${qualified} ${kind}: ${pkg} API`, `${qualified}: ${pkg} API`, `${qualified} ${kind}`, fqcn],
        description: [
          [`${short} is a PHP ${kind} in ${namespace || 'the global namespace'} (${pkg}).`, `${short} is a PHP ${kind} in ${pkg}.`],
          summary ? [summary] : '',
          [`It declares ${methods} and ${members}, with signatures and PHPDoc from ${route.source ?? 'the source'}.`, `It declares ${methods} and ${members}.`],
          `Status: ${route.kind === 'api-explicit-api' ? 'declared public API' : 'API candidate'}.`,
        ],
        lead: lead(
          [`${short} is a PHP ${kind} in the ${namespace || 'global'} namespace of ${pkg}.`, summary ?? '', `It declares ${methods} and ${members}, listed below with signatures and source lines; it is ${status}.`],
          [`${short} is a PHP ${kind} in the ${namespace || 'global'} namespace of ${pkg}.`, `It declares ${methods} and ${members}, listed below with signatures and source lines; it is ${status}.`],
        ),
        crumbs: crumbsFor(page, pages, short),
      };
    }
    case 'architecture': {
      const report = content.report ?? {};
      const nodes = list(report.nodes).length;
      const edges = list(report.edges).length;
      const namespaces = list(report.namespaces?.nodes).length;
      const cycles = list(report.cycles).length;
      const heading = `${pkg} architecture`;
      return {
        heading,
        titles: [`${heading}: dependencies and metrics`, heading],
        description: [
          `Architecture of ${pkg}: ${plural(edges, 'dependency edge', 'dependency edges')} between ${plural(nodes, 'declaration', 'declarations')} in ${plural(namespaces, 'namespace', 'namespaces')}, and ${plural(cycles, 'cycle', 'cycles')}.`,
          ['Namespace metrics: incoming and outgoing coupling, instability, abstractness and distance.', 'Includes namespace coupling metrics.'],
          `Measured at revision ${revision}.`,
        ],
        lead: lead([`At revision ${revision}, ${pkg} has ${plural(nodes, 'declaration', 'declarations')} in ${plural(namespaces, 'namespace', 'namespaces')}, connected by ${plural(edges, 'dependency edge', 'dependency edges')}, with ${plural(cycles, 'cycle', 'cycles')}.`, 'The tables list every edge and, per namespace, incoming and outgoing coupling, instability, abstractness and distance from the main sequence.']),
        crumbs: crumbsFor(page, pages, 'Architecture'),
      };
    }
    case 'traceability': {
      const report = content.report ?? {};
      const links = list(report.links).length;
      const contracts = list(report.contracts).length;
      const sources = list(report.sources).length;
      const configured = report.configured === true;
      const heading = `${pkg} traceability`;
      return {
        heading,
        titles: [`${heading}: declared links`, heading],
        description: [
          `Traceability of ${pkg}: ${plural(links, 'declared link', 'declared links')} across ${plural(contracts, 'contract', 'contracts')} and ${plural(sources, 'source', 'sources')}.`,
          configured ? 'A traceability manifest is configured at this revision.' : 'No traceability manifest is configured at this revision.',
          'Declared links are not proof of compliance.',
          `Revision ${revision}.`,
        ],
        lead: lead([`At revision ${revision}, ${pkg} declares ${plural(links, 'traceability link', 'traceability links')} across ${plural(contracts, 'contract', 'contracts')} and ${plural(sources, 'source file', 'source files')}.`, configured ? 'A traceability manifest is configured.' : 'No traceability manifest is configured yet.', 'Declared links are recorded facts, not proof of compliance.']),
        crumbs: crumbsFor(page, pages, 'Traceability'),
      };
    }
    case 'evidence-index': {
      const files = list(content.sources).length;
      const heading = `${pkg} source evidence`;
      return {
        heading,
        titles: [`${heading}: file identities`, heading],
        description: [
          `Source evidence of ${pkg}: ${plural(files, 'file', 'files')} identified by SHA-256 at revision ${revision}.`,
          ['The index records file identities only; execution outcomes are not certified.', 'Identities only; execution outcomes are not certified.'],
          'Use it to check that a page matches the source it was built from.',
        ],
        lead: lead([`At revision ${revision}, the evidence index of ${pkg} identifies ${plural(files, 'source file', 'source files')} by SHA-256.`, 'It records identities only: execution outcomes, test results and compliance are not certified here.']),
        crumbs: crumbsFor(page, pages, 'Source evidence'),
      };
    }
    case 'markdown': {
      const heading = markdownTitle(content.text) ?? route.title;
      const base = titleText(heading);
      const label = DOCUMENT_KIND[route.kind] ?? 'Document';
      const summary = documentSentence(content.text);
      const titles = route.kind === 'overview'
        ? [`${base}: ${pkg} README`, base]
        : [base.includes(':') ? `${base} (${pkg})` : `${base}: ${pkg}`, `${shortenHeading(base, 60 - pkg.length - 3)} (${pkg})`, base, shortenHeading(base), truncateTitle(base)];
      return {
        heading,
        titles,
        // The document's own first sentence when it fits; otherwise its heading and
        // kind, followed by where it comes from (never the same fact twice).
        description: (() => {
          const withSummary = summary && fitDescription([summary, [`${label} published by ${pkg} from ${route.source} at revision ${revision}.`, `${label} from ${pkg}, revision ${revision}.`, `${label} from ${pkg}.`, `From ${pkg}.`]]);
          if (withSummary && withSummary.length >= LIMITS.description[0] && withSummary.length <= LIMITS.description[1]) return withSummary;
          // Facts of the document itself pad a short description: its decision status,
          // its first section headings, its reading time.
          const meta = route.kind === 'decision' ? decisionMeta(content.text) : {};
          const topics = sections(content.text).filter(sec => sec.level === 2 && !/^(?:table of )?contents$/i.test(String(sec.title))).map(sec => clean(sec.title)).filter(Boolean);
          const join = items => (items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0]);
          const padding = [
            ...(meta.status ? [`Status: ${meta.status}${meta.date ? ', ' + meta.date : ''}.`] : []),
            ...(topics.length >= 3 ? [`Covers ${join(topics.slice(0, 3))}.`] : []),
            ...(topics.length >= 2 ? [`Covers ${join(topics.slice(0, 2))}.`] : []),
            `About ${plural(readingMinutes(content.text), 'minute', 'minutes')} to read.`,
          ];
          return fitDescription([`${base}: ${label.toLowerCase()} from ${pkg}.`, [`Published from ${route.source} at revision ${revision}.`, `Source: ${route.source}, revision ${revision}.`, `Source: ${route.source}.`, `Revision ${revision}.`], padding]);
        })(),
        lead: null,
        crumbs: crumbsFor(page, pages, base),
        lang: route.locale && /^pt/i.test(route.locale) ? 'pt-BR' : 'en',
      };
    }
    default:
      return { heading: route.title, titles: [route.title], description: [route.title], lead: null, crumbs: crumbsFor(page, pages, route.title) };
  }
}

/**
 * Metadata for every admitted page, keyed by route path. Titles and
 * descriptions are unique across the portal: duplicates fall back to their
 * disambiguating candidates (namespace, then the component name).
 */
export function pageMetadata(pages) {
  const entries = pages.map(page => ({ page, info: describe(page, pages) }));
  const titles = new Map();
  for (const entry of entries) {
    entry.title = fitTitle(entry.info.titles);
    titles.set(entry.title, [...(titles.get(entry.title) ?? []), entry]);
  }
  for (const [, group] of titles) {
    if (group.length < 2) continue;
    for (const entry of group) {
      const { route } = entry.page;
      const extra = [...(entry.info.alternates ?? []), ...entry.info.titles.map(t => (t.includes(route.package) ? t : `${t} (${route.package})`))];
      entry.title = fitTitle(extra);
    }
  }
  const result = new Map();
  for (const { page, info, title } of entries) {
    result.set(page.route.path, {
      heading: info.heading,
      title,
      description: Array.isArray(info.description) ? fitDescription(info.description) : info.description,
      lead: info.lead,
      crumbs: info.crumbs,
      lang: info.lang ?? 'en',
      kind: page.route.kind,
      format: page.content.format,
      package: page.route.package,
      version: page.route.version,
    });
  }
  return result;
}
