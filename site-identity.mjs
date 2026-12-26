// Site identity, search and sharing rules shared by the build (Astro), the
// generators (prepare.mjs, architecture-explorer.mjs) and the gates
// (scripts/seo-gate.mjs). One module so a title rule cannot pass in the gate
// and fail in the page, or the other way around.
//
// The rules follow the KaririCode search gate (ported from the Cifra & Braço
// site generator): title 25-60 characters, the brand once and only when it
// fits; description 120-155 characters in complete sentences; no em dash in
// titles, descriptions or leads; Open Graph equal to title and description.

import { legalPagePaths } from './legal-pages.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BRAND = 'KaririCode';

/**
 * The sites this repository builds. The portal (Astro) is the default; the ARFA
 * specification page (arfa/build.mjs) is selected with KC_SITE=arfa and the
 * KaririCode Specification site (spec/build.mjs) with KC_SITE=spec, so the same
 * gates (scripts/seo-gate.mjs, scripts/a11y-static.mjs) check all three.
 */
const SITES = {
  portal: {
    url: 'https://kariricode.org',
    about: `open-source documentation of the ${BRAND} Framework`,
    llmsTitle: BRAND,
    ogManifest: 'og-images.json',
    accessibility: ['/accessibility/', '/pt-br/acessibilidade/'],
  },
  arfa: {
    url: 'https://arfa.kariricode.org',
    about: 'the ARFA architecture specification of the KaririCode Framework',
    llmsTitle: `${BRAND} ARFA`,
    ogManifest: 'arfa/og-images.json',
    accessibility: ['https://kariricode.org/accessibility/', 'https://kariricode.org/pt-br/acessibilidade/'],
  },
  spec: {
    url: 'https://spec.kariricode.org',
    about: `the code-quality specification of the ${BRAND} Framework`,
    llmsTitle: `${BRAND} Specification`,
    ogManifest: 'spec/og-images.json',
    accessibility: ['https://kariricode.org/accessibility/', 'https://kariricode.org/pt-br/acessibilidade/'],
  },
};
export const SITE_ID = Object.hasOwn(SITES, process.env.KC_SITE ?? '') ? process.env.KC_SITE : 'portal';
const SITE = SITES[SITE_ID];
export const SITE_URL = SITE.url;
export const SITE_HOST = new URL(SITE.url).host;
export const SITE_ABOUT = SITE.about;
/** The first line of /llms.txt ("# ..."). */
export const LLMS_TITLE = SITE.llmsTitle;
/** The portal, home of the organization on every site. */
export const PORTAL_URL = SITES.portal.url;

/** The organization as an entity: only profiles that are the same organization. */
export const ORGANIZATION = {
  name: BRAND,
  url: PORTAL_URL + '/',
  logo: { path: '/kariricode-logo.png', width: 880, height: 324 },
  sameAs: ['https://github.com/KaririCode-PHP'],
};

/** Help links every page carries in the same order (WCAG 3.2.6): source, accessibility statement, issues. */
export const HELP_LINKS = {
  source: 'https://github.com/KaririCode-PHP',
  accessibility: SITE.accessibility,
  issues: 'https://github.com/KaririCode-PHP/documentation/issues',
};

/** Languages of the portal: English is canonical, Portuguese has its own landing and statement. */
export const LANGUAGES = {
  en: { lang: 'en', ogLocale: 'en_US', home: '/', label: 'English' },
  'pt-BR': { lang: 'pt-BR', ogLocale: 'pt_BR', home: '/pt-br/', label: 'Português (Brasil)' },
};

/** Pages that exist in both languages: path in English and in Portuguese. */
export const TRANSLATED_PAGES = [
  ['/', '/pt-br/'],
  ['/libraries/', '/pt-br/libraries/'],
  ['/commands/', '/pt-br/commands/'],
  ['/api/', '/pt-br/api/'],
  ['/ai/', '/pt-br/ai/'],
  ['/accessibility/', '/pt-br/acessibilidade/'],
  ...Object.values(legalPagePaths).map(paths => [paths.en, paths['pt-BR']]),
];

export const THEME_COLOR = { dark: '#0c1515', light: '#f1fbfb' };

export const LIMITS = { title: [25, 60], description: [120, 155], h1: [3, 70], leadWords: [20, 70] };

/** Search and answer engines: blocking any of them removes the site from that engine. */
export const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'Applebot', 'DuckDuckBot'];
/** Training crawlers: the policy is the owner's decision; the portal allows them (open-source documentation). */
export const TRAINING_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot'];

/** IndexNow key (public by protocol: https://www.indexnow.org/documentation). Served as /<key>.txt. */
export const INDEXNOW_KEY = '19375890234ca394771736aeae7c12fb';

/** The language of a path: /pt-br/ and below are Portuguese, everything else is English. */
export const langOf = path => (path === '/pt-br/' || String(path).startsWith('/pt-br/') ? 'pt-BR' : 'en');

/** Absolute canonical URL of a path. */
export const absolute = path => SITE_URL + (String(path).startsWith('/') ? path : '/' + path);

/** The translated counterpart of a path, or null. */
export function translationOf(path) {
  // A tutorial of the Journal has one more level: its chapters.
  if (/^\/(?:pt-br\/)?(?:libraries\/(?:[a-z0-9-]+\/)?|journal\/(?:[a-z0-9-]+\/){0,2})$/.test(path)) {
    return path.startsWith('/pt-br/') ? {lang:'en',path:path.slice(6)} : {lang:'pt-BR',path:'/pt-br'+path};
  }
  for (const [en, pt] of TRANSLATED_PAGES) {
    if (path === en) return { lang: 'pt-BR', path: pt };
    if (path === pt) return { lang: 'en', path: en };
  }
  return null;
}

// ---------- Share images ----------

/**
 * A file at the repository root. Next to this module when run by Node; from the
 * working directory when bundled by Astro for prerendering (the build runs at the root).
 */
export function repoFile(name) {
  const local = fileURLToPath(new URL('./' + name, import.meta.url));
  return existsSync(local) ? local : join(process.cwd(), name);
}

let ogCache = null;
/** The share card of a language, from og-images.json (written by scripts/og-images.mjs). */
export function ogImage(lang = 'en') {
  ogCache ??= JSON.parse(readFileSync(repoFile(SITE.ogManifest), 'utf8'));
  const card = ogCache.cards[lang] ?? ogCache.cards.en;
  return { url: absolute(card.path), path: card.path, width: card.width, height: card.height, type: card.type, alt: card.alt };
}

// ---------- Head: sharing and structured data ----------

/** Open Graph and X card tags of a page, as [attribute, key, content] triples. */
export function socialTags({ canonical, title, description, lang = 'en', type = 'article' }) {
  const card = ogImage(lang);
  return [
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:type', type],
    ...(canonical ? [['property', 'og:url', canonical]] : []),
    ['property', 'og:site_name', BRAND],
    ['property', 'og:locale', LANGUAGES[lang].ogLocale],
    ['property', 'og:image', card.url],
    ['property', 'og:image:type', card.type],
    ['property', 'og:image:width', String(card.width)],
    ['property', 'og:image:height', String(card.height)],
    ['property', 'og:image:alt', card.alt],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', card.url],
    ['name', 'twitter:image:alt', card.alt],
  ];
}

/**
 * The JSON-LD @graph of a page: the organization and the website (on every
 * page, with stable @ids), the page itself, its breadcrumb and, for a component
 * overview, the component as SoftwareSourceCode. Only what the page shows.
 */
export function jsonLdGraph({ path, lang = 'en', heading, description, crumbs = null, software = null }) {
  const canonical = absolute(path);
  const orgId = ORGANIZATION.url + '#org';
  const siteId = SITE_URL + '/#website';
  const card = ogImage(lang);
  const graph = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: ORGANIZATION.name,
      url: ORGANIZATION.url,
      logo: { '@type': 'ImageObject', url: absolute(ORGANIZATION.logo.path), width: ORGANIZATION.logo.width, height: ORGANIZATION.logo.height },
      sameAs: ORGANIZATION.sameAs,
    },
    { '@type': 'WebSite', '@id': siteId, name: BRAND, url: SITE_URL + '/', inLanguage: ['en', 'pt-BR'], publisher: { '@id': orgId } },
  ];
  const page = {
    '@type': 'WebPage',
    '@id': canonical + '#webpage',
    url: canonical,
    name: heading,
    description,
    inLanguage: lang,
    isPartOf: { '@id': siteId },
    publisher: { '@id': orgId },
    primaryImageOfPage: { '@type': 'ImageObject', url: card.url, width: card.width, height: card.height },
  };
  if (crumbs?.length) {
    page.breadcrumb = { '@id': canonical + '#breadcrumb' };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': canonical + '#breadcrumb',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absolute(c.path) })),
    });
  }
  if (software) {
    page.mainEntity = { '@id': canonical + '#software' };
    graph.push({
      '@type': 'SoftwareSourceCode',
      '@id': canonical + '#software',
      name: software,
      description,
      url: canonical,
      programmingLanguage: { '@type': 'ComputerLanguage', name: 'PHP' },
      publisher: { '@id': orgId },
    });
  }
  graph.push(page);
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** JSON-LD serialized for an inline script: "<" escaped so a value can never close the element. */
export const jsonLdText = doc => JSON.stringify(doc).replace(/</g, '\\u003c');

// ---------- Text rules ----------

const DASH = /\s*—\s*/g;

/** Collapses whitespace and removes Markdown emphasis that leaks into plain text. */
export function clean(value) {
  // Code spans keep their text (`var_dump()`, `__construct()`); elsewhere the
  // marks of emphasis go, but not an underscore inside a word (snake_case).
  return String(value ?? '')
    .split(/(`+[^`]+`+)/)
    .map((part, index) => index % 2
      ? part.replace(/`/g, '')
      : part.replace(/[`*]/g, '').replace(/(^|[^\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, '$1'))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A title without the em dash: "A — B" becomes "A: B", or "A, B" when A already has a colon. */
export function titleText(value) {
  const text = clean(value);
  return text.replace(DASH, (m, offset) => (text.slice(0, offset).includes(':') ? ', ' : ': '));
}

/** A sentence without the em dash and with final punctuation. */
export function sentence(value) {
  // Space before punctuation is dropped only when the mark ends a word (" .kcode/" keeps its space).
  let text = clean(value).replace(DASH, ', ').replace(/\s+([,.;:!?])(?=\s|$)/g, '$1');
  text = text.replace(/(?:…|\.\.\.)$/, '').trim();
  if (!text) return '';
  return /[.!?)]$/.test(text) ? text : text + '.';
}

/**
 * The first candidate that fits in `max`, from the most complete to the shortest.
 * The brand is appended (" | KaririCode") only when it fits and is not already in the text.
 */
export function fitTitle(candidates, max = LIMITS.title[1]) {
  const list = candidates.map(titleText).filter(Boolean);
  for (const c of list) {
    const branded = c + ' | ' + BRAND;
    if (!c.includes(BRAND) && branded.length <= max) return branded;
    if (c.length <= max) return c;
  }
  return list[list.length - 1] ?? BRAND;
}

/**
 * Shortens a long heading by removing its trailing qualifiers ("A: B, C and D"
 * → "A: B, C" → "A: B"; "&" counts as "and", "from X" is a qualifier too),
 * never below the first separator. Used for <title> only; the visible heading
 * keeps the author's wording.
 */
export function shortenHeading(value, max = LIMITS.title[1]) {
  let text = titleText(value);
  const separators = [', ', ' and ', ' & ', ' with ', ' by ', ' for ', ' from ', ' on ', ' in ', ': ', ' (', ' - '];
  while (text.length > max) {
    let cut = -1;
    for (const s of separators) {
      const at = text.lastIndexOf(s);
      if (at > cut && at >= 12) cut = at;
    }
    if (cut < 0) break;
    text = text.slice(0, cut).replace(/[,:;(\s-]+$/, '');
  }
  return text;
}

/** Words a shortened title does not end on. */
const DANGLING = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'for', 'in', 'on', 'with', 'by', 'from', 'as', 'at', 'its']);

/**
 * The last resort for a heading that has no qualifier to drop: its leading
 * words, as many as fit, without a dangling article or preposition at the end
 * ("ADR-022: The coverage counts the launcher processes the tests start" →
 * "ADR-022: The coverage counts the launcher processes"). For <title> only.
 */
export function truncateTitle(value, max = LIMITS.title[1]) {
  const words = titleText(value).split(' ');
  while (words.length > 1 && (words.join(' ').length > max || DANGLING.has(words.at(-1).toLowerCase()))) words.pop();
  return words.join(' ').replace(/[,:;(\s-]+$/, '');
}

/**
 * Builds a description from clauses in priority order. Each clause is a sentence
 * or a list of versions from the longest to the shortest; later clauses may be
 * left out. Picks the combination inside [min, max] that keeps the most
 * information from the earliest clauses; if none fits, the longest one under max.
 */
export function fitDescription(clauses, min = LIMITS.description[0], max = LIMITS.description[1]) {
  const options = clauses.map((c, i) => {
    const versions = (Array.isArray(c) ? c : [c]).map(sentence).filter(Boolean);
    return i === 0 ? versions : [...versions, ''];
  }).filter(o => o.length);
  // Lexicographic preference: the richest version of the first clause wins,
  // then of the second, and so on; an omitted clause ranks below any version.
  const better = (a, b) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
    return false;
  };
  let best = null;
  const visit = (i, picked, ranks) => {
    if (i === options.length) {
      const text = picked.filter(Boolean).join(' ');
      const inRange = text.length >= min && text.length <= max;
      const key = [inRange ? 1 : 0, ...(inRange ? ranks : [text.length <= max ? text.length : -text.length])];
      if (!best || better(key, best.key)) best = { text, key };
      return;
    }
    options[i].forEach((version, v) => visit(i + 1, [...picked, version], [...ranks, version ? options[i].length - v : 0]));
  };
  visit(0, [], []);
  return best?.text ?? '';
}

/** Words of a text, counting only tokens with a letter or a digit. */
export const words = text => String(text ?? '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;

/** Absolute claims the portal never makes in its own copy (title, description, lead, JSON-LD, llms.txt). */
export const FORBIDDEN_CLAIMS = [
  ['superlative', /\bthe (?:best|fastest|only|most (?:powerful|advanced|complete))\b|\b(?:best|fastest)[- ]in[- ]class\b|\bworld[- ]class\b|\bnumber one\b|\bo (?:melhor|mais rápido|único) (?:framework|componente)\b/i],
  ['absolute-guarantee', /\b100\s?% (?:secure|safe|compliant|tested|coverage)\b|\bfully (?:compliant|traceable|tested|secure)\b|\btotalmente (?:rastreável|seguro|testado)\b|\bguaranteed\b/i],
  ['hype', /\b(?:blazing(?:ly)?|revolutionary|game[- ]changing|cutting[- ]edge|next[- ]gen(?:eration)?)\b/i],
];
