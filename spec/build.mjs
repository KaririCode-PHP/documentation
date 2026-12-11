#!/usr/bin/env node
// Builds spec.kariricode.org, the KaririCode Specification site, into dist-spec/.
//
// The specification text comes from the repository KaririCode-PHP/specification
// at the revision registry/specification.json pins (scripts/specification.mjs
// fetches and verifies it; the nine modules are rendered byte for byte, and their
// hashes and the build stops if one differs). Pages: the English overview
// around the master index (/), one page per module, the Portuguese landing
// page (/pt-br/) and the 404, each with its Markdown twin, plus what the portal
// publishes for search and answer engines: canonical and hreflang links, Open
// Graph cards, JSON-LD, robots.txt, a sitemap, llms.txt and llms-full.txt, and an
// .htaccess with the security headers. The site runs no script, so its
// Content-Security-Policy allows none; styles and fonts are hashed files under /assets/.
//
// Usage: node spec/build.mjs [out]      (out defaults to dist-spec)
// The share cards come from spec/og-images.mjs (committed under spec/public/og/).
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The site profile has to be chosen before the shared modules read it.
process.env.KC_SITE ??= 'spec';
const identity = await import('../site-identity.mjs');
if (identity.SITE_ID !== 'spec') throw new Error(`spec/build.mjs runs with KC_SITE=spec (got ${identity.SITE_ID})`);
const { BRAND, INDEXNOW_KEY, ORGANIZATION, SITE_URL, THEME_COLOR, absolute, jsonLdGraph, jsonLdText, ogImage, socialTags } = identity;
const { HASHED_ASSETS_HTACCESS, htaccess, robotsTxt } = await import('../geo-integration.mjs');
const { escape, renderModule } = await import('./markdown.mjs');
const { INDEX_FILE, MODULES, OVERVIEW, OVERVIEW_PT, SOURCE, SPEC_DIR, UI, VERSION } = await import('./content.mjs');
const { moduleLabel, moduleMarkdown, modulePage, notFoundPage, overviewMarkdown, overviewPage, overviewPtMarkdown, overviewPtPage } = await import('./render.mjs');
const { siteRefs } = await import('./refs.mjs');

const repo = fileURLToPath(new URL('../', import.meta.url));
const at = p => join(repo, p);
const out = resolve(process.argv[2] ?? at('dist-spec'));
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });

const write = (path, data) => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), data);
};
const hash10 = buffer => createHash('sha256').update(buffer).digest('hex').slice(0, 10);
/** Copies a file to /assets/ under a name carrying its content hash (cached as immutable). */
function asset(source, name = basename(source)) {
  const data = readFileSync(source);
  const hashed = name.replace(/(\.[a-z0-9]+)$/i, `.${hash10(data)}$1`);
  writeFileSync(join(out, 'assets', hashed), data);
  return '/assets/' + hashed;
}

// ---------- The source: the published text, exactly ----------
const sources = {};
for (const [file, sha256] of Object.entries(SOURCE.files)) {
  const bytes = readFileSync(join(SPEC_DIR, 'spec', file));
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== sha256) throw new Error(`spec/${file} differs from the pinned manifest (${actual})`);
  sources[file] = bytes.toString('utf8');
}
const refs = siteRefs(sources);

// ---------- Policy: no script at all ----------
const POLICY = [
  "default-src 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "script-src 'none'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "form-action 'none'",
  'upgrade-insecure-requests',
];
const metaPolicy = POLICY.join('; ');
const headerPolicy = [...POLICY.slice(0, -1), "frame-ancestors 'none'", POLICY.at(-1)].join('; ');

// ---------- Fonts and styles: the portal's families; the ARFA site's sheet plus the spec's ----------
const FAMILIES = ['mulish', 'instrument-sans', 'spline-sans-mono'];
const fontFaces = [];
const preloads = [];
for (const family of FAMILIES) {
  const dir = at(`node_modules/@fontsource-variable/${family}`);
  const css = readFileSync(join(dir, 'index.css'), 'utf8');
  for (const m of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)) {
    if (!/-latin(?:-ext)?-wght-normal$/.test(m[1])) continue;
    const file = m[2].match(/url\(\.\/files\/([^)]+)\)/)[1];
    const href = asset(join(dir, 'files', file));
    fontFaces.push(m[2].replace(/url\(\.\/files\/[^)]+\)/, `url(${href})`));
    if (/^(mulish|instrument-sans)-latin-wght/.test(file)) preloads.push(href);
  }
}
if (fontFaces.length !== FAMILIES.length * 2) throw new Error(`expected ${FAMILIES.length * 2} font faces, found ${fontFaces.length}`);
const css = fontFaces.join('\n') + '\n\n' + readFileSync(at('arfa/arfa.css'), 'utf8') + '\n' + readFileSync(at('spec/spec.css'), 'utf8');
const cssName = `spec.${hash10(css)}.css`;
write('assets/' + cssName, css);

const assets = {
  css: '/assets/' + cssName,
  logoDark: asset(at('src/assets/kariricode-logo-dark.avif')),
  logoLight: asset(at('src/assets/kariricode-logo-light.avif')),
};
write('assets/.htaccess', HASHED_ASSETS_HTACCESS);
for (const file of ['kariricode-logo.png', 'favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', `${INDEXNOW_KEY}.txt`]) copyFileSync(at('public/' + file), join(out, file));
mkdirSync(join(out, 'og'), { recursive: true });
for (const file of readdirSync(at('spec/public/og'))) copyFileSync(at('spec/public/og/' + file), join(out, 'og', file));

// ---------- Head ----------
function head({ title, description, lang, canonical = null, alternates = [], markdownHref = null, robots = null, jsonld = null }) {
  return [
    '<meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${metaPolicy}">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    robots && `<meta name="robots" content="${robots}">`,
    canonical && `<link rel="canonical" href="${canonical}">`,
    ...alternates.map(a => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}">`),
    markdownHref && `<link rel="alternate" type="text/markdown" href="${markdownHref}" title="Markdown">`,
    '<meta name="color-scheme" content="dark light">',
    `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${THEME_COLOR.dark}">`,
    `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${THEME_COLOR.light}">`,
    '<meta name="referrer" content="strict-origin-when-cross-origin">',
    '<link rel="icon" href="/favicon.ico" sizes="32x32">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    ...preloads.map(href => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`),
    `<link rel="stylesheet" href="${assets.css}">`,
    ...socialTags({ canonical, title, description, lang, type: 'article' }).map(([attr, key, content]) => `<meta ${attr}="${key}" content="${escape(content)}">`),
    jsonld && `<script type="application/ld+json">${jsonLdText(jsonld)}</script>`,
  ].filter(Boolean);
}

// ---------- JSON-LD: the organization, the website, the page and the specification ----------
const SPEC_ID = absolute('/') + '#specification';
const license = 'https://spdx.org/licenses/MIT.html';
const author = { '@type': 'Person', name: SOURCE.author };
function graph({ path, lang, heading, description, crumbs = null, article }) {
  const canonical = absolute(path);
  const doc = jsonLdGraph({ path, lang, heading, description, crumbs });
  doc['@graph'].find(n => n['@type'] === 'WebSite').alternateName = 'KaririCode Specification';
  doc['@graph'].find(n => n['@type'] === 'WebPage').mainEntity = { '@id': article['@id'] };
  doc['@graph'].push({ ...article, inLanguage: lang, url: canonical, author, license, publisher: { '@id': ORGANIZATION.url + '#org' }, isPartOf: { '@id': canonical + '#webpage' }, image: ogImage(lang).url });
  return doc;
}

// ---------- Pages ----------
const alternates = [
  { hreflang: 'en', href: absolute('/') },
  { hreflang: 'pt-BR', href: absolute('/pt-br/') },
  { hreflang: 'x-default', href: absolute('/') },
];
const pages = [];

{
  const canonical = absolute('/');
  const rendered = renderModule(sources[INDEX_FILE], { refs, ui: UI.en });
  const article = {
    '@type': 'TechArticle',
    '@id': SPEC_ID,
    headline: OVERVIEW.h1,
    alternativeHeadline: OVERVIEW.eyebrow,
    description: OVERVIEW.description,
    version: VERSION,
    datePublished: SOURCE.released,
    hasPart: MODULES.map(m => ({ '@type': 'TechArticle', headline: moduleLabel(m), url: absolute(m.path) })),
  };
  write('index.html.md', overviewMarkdown(OVERVIEW, sources[INDEX_FILE], { canonical, other: absolute('/pt-br/'), absolute }));
  write('index.html', overviewPage(OVERVIEW, rendered, {
    assets,
    refs,
    head: head({ title: OVERVIEW.title, description: OVERVIEW.description, lang: 'en', canonical, alternates, markdownHref: canonical + 'index.html.md', jsonld: graph({ path: '/', lang: 'en', heading: OVERVIEW.h1, description: OVERVIEW.description, article }) }),
  }));
  pages.push({ path: '/', h1: OVERVIEW.h1, description: OVERVIEW.description, markdown: 'Overview, Markdown', alternates: true });
}

MODULES.forEach((module, i) => {
  const canonical = absolute(module.path);
  const rendered = renderModule(sources[module.file], { refs, ui: UI.en });
  const prev = i === 0 ? { path: '/', label: UI.en.overview } : { path: MODULES[i - 1].path, label: moduleLabel(MODULES[i - 1]) };
  const next = MODULES[i + 1] ? { path: MODULES[i + 1].path, label: moduleLabel(MODULES[i + 1]) } : null;
  const article = {
    '@type': 'TechArticle',
    '@id': canonical + '#article',
    headline: module.h1,
    alternativeHeadline: `${module.part}, KaririCode Specification ${VERSION}`,
    description: module.description,
    version: VERSION,
    datePublished: SOURCE.released,
    isPartOf: { '@id': SPEC_ID },
  };
  const dir = module.path.slice(1);
  write(dir + 'index.html.md', moduleMarkdown(module, sources[module.file], canonical));
  write(dir + 'index.html', modulePage(module, rendered, {
    assets,
    refs,
    prev,
    next,
    head: head({ title: module.title, description: module.description, lang: 'en', canonical, markdownHref: canonical + 'index.html.md', jsonld: graph({ path: module.path, lang: 'en', heading: module.h1, description: module.description, crumbs: [{ name: 'Specification', path: '/' }, { name: module.h1, path: module.path }], article }) }),
  }));
  pages.push({ path: module.path, h1: module.h1, description: module.description, markdown: `${moduleLabel(module)}, Markdown` });
});

{
  const canonical = absolute('/pt-br/');
  const article = {
    '@type': 'TechArticle',
    '@id': canonical + '#article',
    headline: OVERVIEW_PT.h1,
    alternativeHeadline: OVERVIEW_PT.eyebrow,
    description: OVERVIEW_PT.description,
    version: VERSION,
    datePublished: SOURCE.released,
    isPartOf: { '@id': SPEC_ID },
  };
  write('pt-br/index.html.md', overviewPtMarkdown(OVERVIEW_PT, { canonical, other: absolute('/'), absolute }));
  write('pt-br/index.html', overviewPtPage(OVERVIEW_PT, {
    assets,
    refs,
    head: head({ title: OVERVIEW_PT.title, description: OVERVIEW_PT.description, lang: 'pt-BR', canonical, alternates, markdownHref: canonical + 'index.html.md', jsonld: graph({ path: '/pt-br/', lang: 'pt-BR', heading: OVERVIEW_PT.h1, description: OVERVIEW_PT.description, article }) }),
  }));
  pages.push({ path: '/pt-br/', h1: OVERVIEW_PT.h1, description: OVERVIEW_PT.description, markdown: 'Apresentação em português, Markdown', alternates: true });
}

write('404.html', notFoundPage({
  assets,
  head: head({
    title: 'Page not found: KaririCode Specification',
    description: 'This address is not part of the KaririCode Specification site. Go back to the overview, to one of its eight modules or to the KaririCode documentation.',
    lang: 'en',
    robots: 'noindex, follow',
  }),
}));

// ---------- Search engines, answer engines and the server ----------
write('robots.txt', robotsTxt());
const urlEntry = page => `<url><loc>${absolute(page.path)}</loc>${page.alternates ? alternates.map(a => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`).join('') : ''}</url>`;
write('sitemap-0.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map(urlEntry).join('\n')}\n</urlset>\n`);
write('sitemap-index.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE_URL}/sitemap-0.xml</loc></sitemap></sitemapindex>\n`);

write('llms.txt', [
  `# ${BRAND} Specification`,
  '',
  `> The KaririCode Specification ${VERSION} is the code-quality standard of the KaririCode Framework for PHP 8.4 and later: type system, error model, security, code standardization, aesthetics and the quality gate, on the ARFA 1.3 architecture.`,
  '',
  'The normative text is in English, split into eight modules whose section numbers (§N) are global; every page also exists in Markdown. The architecture is described at [arfa.kariricode.org](https://arfa.kariricode.org/llms.txt) and the component documentation at [kariricode.org](https://kariricode.org/llms.txt).',
  '',
  '## Pages',
  '',
  ...pages.map(p => `- [${p.h1}](${absolute(p.path)}): ${p.description}`),
  '',
  '## Markdown',
  '',
  ...pages.map(p => `- [${p.markdown}](${absolute(p.path + 'index.html.md')})`),
  `- [The whole specification in one file](${absolute('/llms-full.txt')})`,
  '',
  '## Site',
  '',
  `- [Sitemap](${absolute('/sitemap-index.xml')})`,
  '',
].join('\n'));
write('llms-full.txt', pages.map(p => readFileSync(join(out, p.path.slice(1), 'index.html.md'), 'utf8')).join('\n---\n\n'));

write('.htaccess', htaccess(headerPolicy, { generator: 'the KaririCode Specification site, generated by spec/build.mjs' }));

console.log(`spec: ${out} · ${pages.length} pages + 404 · ${assets.css}`);
