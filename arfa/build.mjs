#!/usr/bin/env node
// Builds arfa.kariricode.org, the page of the ARFA specification, into dist-arfa/.
//
// One page in English (/) and one in Portuguese (/pt-br/), each with its Markdown
// twin, plus a page for missing addresses, and everything the portal publishes
// for search and answer engines: canonical and hreflang links, Open Graph cards,
// JSON-LD, robots.txt, a sitemap, llms.txt and llms-full.txt, and an .htaccess with
// the security headers. The site runs no script, so its Content-Security-Policy
// allows none; styles and fonts come from hashed files under /assets/.
//
// Usage: node arfa/build.mjs [out]      (out defaults to dist-arfa)
// The share cards come from arfa/og-images.mjs (committed under arfa/public/og/).
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The site profile has to be chosen before the shared modules read it.
process.env.KC_SITE ??= 'arfa';
const identity = await import('../site-identity.mjs');
if (identity.SITE_ID !== 'arfa') throw new Error(`arfa/build.mjs runs with KC_SITE=arfa (got ${identity.SITE_ID})`);
const { BRAND, INDEXNOW_KEY, ORGANIZATION, SITE_URL, THEME_COLOR, absolute, jsonLdGraph, jsonLdText, ogImage, socialTags } = identity;
const { HASHED_ASSETS_HTACCESS, htaccess, robotsTxt } = await import('../geo-integration.mjs');
const { escape, htmlPage, markdown, notFoundPage } = await import('./render.mjs');
const en = (await import('./content.en.mjs')).default;
const pt = (await import('./content.pt-br.mjs')).default;

const repo = fileURLToPath(new URL('../', import.meta.url));
const at = p => join(repo, p);
const out = resolve(process.argv[2] ?? at('dist-arfa'));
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

// ---------- Fonts: the portal's self-hosted families, Latin and Latin Extended only ----------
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
const css = fontFaces.join('\n') + '\n\n' + readFileSync(at('arfa/arfa.css'), 'utf8');
const cssName = `arfa.${hash10(css)}.css`;
write('assets/' + cssName, css);

const assets = {
  css: '/assets/' + cssName,
  logoDark: asset(at('src/assets/kariricode-logo-dark.avif')),
  logoLight: asset(at('src/assets/kariricode-logo-light.avif')),
};
write('assets/.htaccess', HASHED_ASSETS_HTACCESS);
for (const file of ['kariricode-logo.png', 'favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', `${INDEXNOW_KEY}.txt`]) copyFileSync(at('public/' + file), join(out, file));
// The full ARFA text, byte for byte from the pinned specification repository (scripts/specification.mjs).
const { loadSpecification } = await import('../scripts/specification.mjs');
const { dir: specificationDir, arfa: ARFA } = loadSpecification();
const ARFA_FILE = basename(ARFA.documents[0].path);
copyFileSync(join(specificationDir, ARFA.documents[0].path), join(out, ARFA_FILE));
for (const file of readdirSync(at('arfa/public/og'))) {
  mkdirSync(join(out, 'og'), { recursive: true });
  copyFileSync(at('arfa/public/og/' + file), join(out, 'og', file));
}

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

/** JSON-LD: the organization, the website, the page and the article about ARFA. */
function structuredData(page, canonical) {
  const doc = jsonLdGraph({ path: page.path, lang: page.lang, heading: page.h1, description: page.description });
  const website = doc['@graph'].find(n => n['@type'] === 'WebSite');
  website.alternateName = 'KaririCode ARFA';
  const webpage = doc['@graph'].find(n => n['@type'] === 'WebPage');
  webpage.mainEntity = { '@id': canonical + '#article' };
  doc['@graph'].push({
    '@type': 'TechArticle',
    '@id': canonical + '#article',
    headline: page.h1,
    alternativeHeadline: page.eyebrow,
    description: page.description,
    inLanguage: page.lang,
    url: canonical,
    version: '1.3',
    image: ogImage(page.lang).url,
    author: { '@type': 'Person', name: 'Walmir Silva' },
    publisher: { '@id': ORGANIZATION.url + '#org' },
    isPartOf: { '@id': canonical + '#webpage' },
    about: { '@type': 'DefinedTerm', name: 'Adaptive Reactive Flow Architecture', alternateName: 'ARFA', description: page.description },
  });
  return doc;
}

// ---------- Pages ----------
const pages = [en, pt].map(p => ({ ...p, assets }));
const alternates = [
  { hreflang: 'en', href: absolute('/') },
  { hreflang: 'pt-BR', href: absolute('/pt-br/') },
  { hreflang: 'x-default', href: absolute('/') },
];
for (const page of pages) {
  const canonical = absolute(page.path);
  const other = absolute(page.lang === 'en' ? '/pt-br/' : '/');
  const dir = page.path === '/' ? '' : page.path.slice(1);
  const md = markdown(page, { canonical, other });
  write(dir + 'index.html.md', md);
  write(dir + 'index.html', htmlPage(page, {
    head: head({ title: page.title, description: page.description, lang: page.lang, canonical, alternates, markdownHref: canonical + 'index.html.md', jsonld: structuredData(page, canonical) }),
  }));
}

write('404.html', notFoundPage(pages[0], {
  head: head({
    title: 'Page not found: ARFA | KaririCode',
    description: 'This address is not part of the ARFA specification site. Go back to the overview of the Adaptive Reactive Flow Architecture or read it in Portuguese.',
    lang: 'en',
    robots: 'noindex, follow',
  }),
  text: {
    h1: 'Page not found',
    p: 'This address is not part of the ARFA specification site. The whole specification is on one page, in English and in Portuguese.',
    links: [['/', 'Adaptive Reactive Flow Architecture, in English'], ['/pt-br/', 'Adaptive Reactive Flow Architecture, em português', 'pt-BR'], ['https://kariricode.org/', 'KaririCode documentation']],
  },
}));

// ---------- Search engines, answer engines and the server ----------
write('robots.txt', robotsTxt());
const urlEntry = path => `<url><loc>${absolute(path)}</loc>${alternates.map(a => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`).join('')}</url>`;
write('sitemap-0.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map(p => urlEntry(p.path)).join('\n')}\n</urlset>\n`);
write('sitemap-index.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${SITE_URL}/sitemap-0.xml</loc></sitemap></sitemapindex>\n`);

write('llms.txt', [
  `# ${BRAND} ARFA`,
  '',
  '> ARFA (Adaptive Reactive Flow Architecture) 1.3 is the architecture specification of the KaririCode Framework for PHP: immutable state, composable pipelines, rule-based adaptive control, protocol independence and continuous observability, in three conformance levels.',
  '',
  'The specification is presented on one page, in English and in Brazilian Portuguese, each with a Markdown version. The component documentation of the framework is at [kariricode.org](https://kariricode.org/llms.txt).',
  '',
  '## Pages',
  '',
  ...pages.map(p => `- [${p.h1}](${absolute(p.path)}): ${p.description}`),
  '',
  '## Markdown',
  '',
  `- [ARFA in English, Markdown](${absolute('/index.html.md')})`,
  `- [ARFA em português, Markdown](${absolute('/pt-br/index.html.md')})`,
  `- [Both pages in one file](${absolute('/llms-full.txt')})`,
  `- [The full ARFA ${ARFA.version} text, as published](${absolute('/' + ARFA_FILE)})`,
  '',
  '## Site',
  '',
  `- [Sitemap](${absolute('/sitemap-index.xml')})`,
  '',
].join('\n'));
write('llms-full.txt', pages.map(p => readFileSync(join(out, p.path === '/' ? '' : p.path.slice(1), 'index.html.md'), 'utf8')).join('\n---\n\n'));

write('.htaccess', htaccess(headerPolicy, { generator: 'the ARFA specification page, generated by arfa/build.mjs' }));

console.log(`arfa: ${out} · ${pages.length} pages + 404 · ${assets.css}`);
