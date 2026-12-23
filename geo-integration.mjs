// Build step for search engines, answer engines and the server, run after
// Astro writes the site (astro:build:done). Everything it writes is derived
// from the built pages, so a map can never describe a page differently from
// the page itself:
//
//   index.html.md   the Markdown of every generated documentation page (llmstxt.org convention)
//   llms.txt        the curated map: H1 and description read from each built page
//   llms-full.txt   every README, guide, decision record and specification in one Markdown file
//   robots.txt      search, answer and training crawlers by name, and the sitemap
//   .htaccess       security headers with a hash-based Content-Security-Policy, cache tiers,
//                   the www and HTTPS redirects (Apache/LiteSpeed, Hostinger)
//   <meta> CSP      the same policy in every page, so a local preview enforces it too
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { journalPaths } from './portal-pages.mjs';
import { BRAND, SEARCH_BOTS, SITE_ABOUT, SITE_HOST, SITE_URL, TRAINING_BOTS, absolute } from './site-identity.mjs';

const decode = s => String(s ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = s => decode(String(s ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function* walk(dir, test) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path, test);
    else if (test(name)) yield path;
  }
}

/** Public path of a built file: a/b/index.html → /a/b/. */
const publicPath = (root, file) => {
  const rel = relative(root, file).split(sep).join('/');
  return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel;
};

/** What the maps need from a built page. */
export function readBuiltPage(html) {
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const attr = (tag, name) => decode(new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(tag)?.[1] ?? '');
  const metaOf = key => {
    for (const m of head.matchAll(/<meta\b[^>]*>/gi)) if (attr(m[0], 'name') === key || attr(m[0], 'property') === key) return attr(m[0], 'content');
    return '';
  };
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? html;
  return {
    title: strip(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1]),
    description: metaOf('description'),
    robots: metaOf('robots'),
    h1: strip(main.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]),
  };
}

// ---------- Markdown twins ----------

function parseFrontmatter(source) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) return { data: {}, body: source };
  const data = {};
  for (const line of match[1].split('\n')) {
    const at = line.indexOf(': ');
    if (at > 0) {
      try { data[line.slice(0, at)] = JSON.parse(line.slice(at + 2)); } catch { data[line.slice(0, at)] = line.slice(at + 2); }
    }
  }
  return { data, body: source.slice(match[0].length) };
}

/** Root-relative Markdown links become absolute, so the file works outside the site. */
const absoluteLinks = markdown => markdown.replace(/\]\((\/[^)\s]*)\)/g, (m, path) => '](' + SITE_URL + path + ')');

function twinOf(data, body) {
  return '# ' + data.title + '\n\n> ' + data.description + '\n\n' + absoluteLinks(body).replace(/\s+$/, '') + '\n';
}

// ---------- llms.txt ----------

const KIND_ORDER = ['overview', 'document', 'decision', 'specification', 'translation'];

function llmsTxt(pages, docs) {
  const line = path => {
    const page = pages.get(path);
    if (!page) throw new Error('llms.txt: page not built: ' + path);
    return `- [${page.h1}](${absolute(path)}): ${page.description}`;
  };
  const components = [...new Set(docs.map(d => d.kc.package))].sort();
  const intro = [
    `# ${BRAND}`,
    '',
    `> ${BRAND} is a Brazilian PHP framework ecosystem. This site documents ${components.length} of its components (${components.join(', ')}) from their source: API reference, architecture, decision records, specifications and guides.`,
    '',
    'The API reference uses pinned component revisions. The library and command directories describe separate public source snapshots. API candidates are not a support guarantee, and declared traceability links are not proof of compliance. English is the canonical language; the home page, directories, Journal and accessibility statement are also available in Brazilian Portuguese.',
    '',
  ];
  const start = ['## Start here', '', ...['/', '/pt-br/', '/libraries/', '/commands/', '/journal/', '/centers/ecosystem/', '/centers/architecture/', '/centers/engineering/', '/centers/observatory/'].filter(p => pages.has(p)).map(line), ''];
  const learn = ['## Learn by building', '', ...journalPaths('en').filter(p => pages.has(p)).map(line), ''];
  const sections = [];
  for (const pkg of components) {
    const own = docs.filter(d => d.kc.package === pkg);
    const pick = (kind, format) => own.filter(d => d.kc.kind === kind && d.kc.format === format);
    const core = [...pick('overview', 'navigation'), ...pick('overview', 'markdown'), ...pick('api', 'navigation'), ...pick('architecture', 'architecture')];
    sections.push(`## ${pkg}`, '', ...core.map(d => line(d.path)), '');
  }
  const narrative = docs.filter(d => d.kc.format === 'markdown' && d.kc.kind !== 'overview')
    .sort((a, b) => KIND_ORDER.indexOf(a.kc.kind) - KIND_ORDER.indexOf(b.kc.kind) || a.kc.package.localeCompare(b.kc.package) || pages.get(a.path).h1.localeCompare(pages.get(b.path).h1));
  const guides = narrative.filter(d => d.kc.kind === 'document' || d.kc.kind === 'translation');
  const decisions = narrative.filter(d => d.kc.kind === 'decision' || d.kc.kind === 'specification');
  if (guides.length) sections.push('## Guides', '', ...guides.map(d => line(d.path)), '');
  if (decisions.length) sections.push('## Decision records and specifications', '', ...decisions.map(d => line(d.path)), '');
  const optional = [
    '## Optional',
    '',
    `- [Full documentation in Markdown](${SITE_URL}/llms-full.txt): every README, guide, decision record and specification in one file`,
    ...(pages.has('/architecture-explorer/') ? [line('/architecture-explorer/')] : []),
    ...(pages.has('/accessibility/') ? [line('/accessibility/')] : []),
    `- [Sitemap](${SITE_URL}/sitemap-index.xml): every indexable URL of kariricode.org`,
    '',
  ];
  return [...intro, ...start, ...learn, ...sections, ...optional].join('\n');
}

function llmsFullTxt(docs, pages) {
  const narrative = docs.filter(d => d.kc.format === 'markdown')
    .sort((a, b) => a.kc.package.localeCompare(b.kc.package) || KIND_ORDER.indexOf(a.kc.kind) - KIND_ORDER.indexOf(b.kc.kind) || a.path.localeCompare(b.path));
  const parts = [
    `# ${BRAND}: full documentation`,
    '',
    `> Every README, guide, architecture decision record and specification published on ${SITE_HOST}, as Markdown. The curated map is ${SITE_URL}/llms.txt.`,
    '',
  ];
  for (const doc of narrative) {
    const page = pages.get(doc.path);
    parts.push('---', '', '# ' + page.h1, '', `URL: ${absolute(doc.path)}`, `Component: ${doc.kc.package} · Revision: ${doc.kc.version}`, '', absoluteLinks(doc.body).replace(/\s+$/, ''), '');
  }
  return parts.join('\n');
}

// ---------- robots.txt ----------

export function robotsTxt() {
  return [
    `# ${SITE_HOST}: ${SITE_ABOUT}.`,
    '# Search and answer engines are welcome. Training crawlers are allowed too (owner decision).',
    '',
    ...[...SEARCH_BOTS, ...TRAINING_BOTS].map(bot => 'User-agent: ' + bot),
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    '',
  ].join('\n');
}

// ---------- Content-Security-Policy ----------

/** SHA-256 sources of every inline script the browser executes (JSON data blocks excluded). */
export function inlineScriptHashes(htmlFiles) {
  const hashes = new Set();
  for (const html of htmlFiles) {
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1] ?? '';
      if (/\ssrc=/i.test(attrs)) continue;
      const type = /\stype="([^"]*)"/i.exec(attrs)?.[1]?.toLowerCase();
      if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
      hashes.add("'sha256-" + createHash('sha256').update(m[2], 'utf8').digest('base64') + "'");
    }
  }
  return [...hashes].sort();
}

/** The policy. WebAssembly is needed by the search index (Pagefind); styles stay inline (Astro, Starlight). */
export function contentSecurityPolicy(hashes, { header = false } = {}) {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "form-action 'self'",
    ...(header ? ["frame-ancestors 'none'"] : []),
    'upgrade-insecure-requests',
  ].join('; ');
}

export const CACHE = {
  immutable: 'public, max-age=31536000, immutable',
  monthly: 'public, max-age=2592000, stale-while-revalidate=604800',
  daily: 'public, max-age=86400, stale-while-revalidate=604800',
  revalidate: 'public, max-age=0, must-revalidate',
};

// Cache tiers, broadest first. The .htaccess writes one <FilesMatch> per tier, and a later
// <FilesMatch> replaces the value an earlier one set; cacheControl() applies the same rule
// to a file name, so the build can check what the server will send.
export const CACHE_TIERS = [
  { note: [], pattern: '\\.(?:avif|webp|png|jpe?g|gif|svg|ico)$', value: CACHE.monthly },
  { note: ['Generated without a content hash in the name (search index entry, scripts in public/).'],
    pattern: '\\.(?:js|css|json|wasm|pf_meta|pf_index|pf_fragment)$', value: CACHE.daily },
  { note: ["Names with a content hash (Astro's /_astro/ files, the /assets/ files of the ARFA and spec sites): a year is true.",
    'A <FilesMatch> here, because it outranks the plain Header lines of a subdirectory .htaccess.'],
    pattern: '\\.(?:[0-9a-f]{10}|[A-Za-z0-9_-]{8})\\.(?:css|js|woff2|avif|webp|png|svg|jpe?g)$', value: CACHE.immutable },
  { note: ['Expressive Code names its stylesheet and script ec.<hash>.css and ec.<hash>.js, with a five-character',
    'base36 hash of the content (astro-expressive-code 0.44): a year is true for them too.'],
    pattern: '^ec\\.[0-9a-z]{5}\\.(?:css|js)$', value: CACHE.immutable },
  { note: ['Share cards carry a content hash: a year is true. no-transform keeps the CDN from re-encoding',
    'the JPEG (it may answer WebP under the .jpg URL without Vary: Accept, which some previewers do not draw).'],
    pattern: '^(?:kariricode|arfa|spec)-(?:en|pt-BR)\\.[0-9a-f]{10}\\.jpg$', value: `${CACHE.immutable}, no-transform` },
  { note: ['Favicons and the organization logo: served exactly as built (PNG/ICO, as declared).'],
    pattern: '^(?:favicon\\.ico|favicon-32x32\\.png|apple-touch-icon\\.png|kariricode-logo\\.png)$', value: `${CACHE.monthly}, no-transform` },
  { note: ['Documents, sitemaps, robots, llms and Markdown: revalidate on every visit.'],
    pattern: '\\.(?:html|xml|txt|md)$', value: CACHE.revalidate },
];

/** The Cache-Control the .htaccess gives a file name: the value of the last tier that matches, or null. */
export function cacheControl(name) {
  let value = null;
  for (const tier of CACHE_TIERS) if (new RegExp(tier.pattern).test(name)) value = tier.value;
  return value;
}

const cacheTierBlocks = () => CACHE_TIERS.map(tier => [
  ...tier.note.map(line => `  # ${line}`),
  `  <FilesMatch "${tier.pattern}">`,
  '    Header unset Expires',
  `    Header set Cache-Control "${tier.value}"`,
  '  </FilesMatch>',
].join('\n')).join('\n');

export function htaccess(policy, { generator = 'static site (Astro + Starlight), generated by geo-integration.mjs at build time' } = {}) {
  const host = SITE_HOST.replace(/\./g, '\\.');
  return `# ${SITE_HOST}: ${generator}.
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType image/avif .avif
  AddType image/x-icon .ico
  AddType font/woff2 .woff2
  AddType application/wasm .wasm
  AddType text/markdown .md
  AddDefaultCharset utf-8
  AddCharset utf-8 .md .txt .xml .json .js .css .svg
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  # www.${SITE_HOST} answered 200 with the whole site: one 301 hop to the canonical host, keeping path and query.
  RewriteCond %{HTTP_HOST} ^www\\.${host}$ [NC]
  RewriteRule ^ https://${SITE_HOST}%{REQUEST_URI} [R=301,NE,L]
  RewriteCond %{HTTPS} off
  RewriteRule ^ https://${SITE_HOST}%{REQUEST_URI} [R=301,NE,L]
</IfModule>

<IfModule mod_headers.c>
  Header always set Content-Security-Policy "${policy}"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  Header always set X-Frame-Options "DENY"
  Header always set Cross-Origin-Opener-Policy "same-origin"
  Header always set Strict-Transport-Security "max-age=31536000"

  # Cache tiers, broadest first: a later <FilesMatch> replaces the value set by an earlier one.
  # \`set\`, not \`always\`, so an error response never inherits a cache lifetime.
${cacheTierBlocks()}
</IfModule>
`;
}

export const HASHED_ASSETS_HTACCESS = `# Files with a content hash in the name: cached for a year.
<IfModule mod_headers.c>
  Header unset Expires
  Header set Cache-Control "${CACHE.immutable}"
</IfModule>
`;

/**
 * The search button shows "Ctrl K" next to its label and declares the same shortcut in
 * aria-keyshortcuts. The hint is hidden from assistive technology, so the visible label
 * stays the button's name (WCAG 2.5.3) and the shortcut is announced once.
 */
export function searchShortcutHint(html) {
  return html.replace(/(<button data-open-modal[^>]*aria-keyshortcuts="[^"]+"[^>]*>[\s\S]*?)<kbd class="sl-hidden md:sl-flex"/, '$1<kbd aria-hidden="true" class="sl-hidden md:sl-flex"');
}

/** Inserts the CSP <meta> right after the charset declaration, replacing an earlier one. */
export function withCspMeta(html, policy) {
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  const clean = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/gi, '');
  const charset = /<meta charset="utf-8"\s*\/?>/i.exec(clean);
  if (charset) return clean.slice(0, charset.index + charset[0].length) + tag + clean.slice(charset.index + charset[0].length);
  return clean.replace(/<head\b[^>]*>/i, m => m + tag);
}

// ---------- sitemap ----------

/**
 * Pages written outside Astro's routes (the architecture explorer, generated into
 * public/) are not in the sitemap Starlight produces. They are appended to the last
 * child sitemap, so every indexable page is listed exactly once.
 */
export function ensureInSitemap(root, paths) {
  const index = join(root, 'sitemap-index.xml');
  if (!existsSync(index)) throw new Error('sitemap-index.xml was not written before the geo step');
  const children = [...readFileSync(index, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => join(root, new URL(m[1]).pathname));
  const listed = new Set(children.flatMap(file => [...readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])));
  const missing = paths.filter(path => existsSync(join(root, path, 'index.html'))).map(absolute).filter(url => !listed.has(url));
  if (!missing.length) return 0;
  const last = children.at(-1);
  const xml = readFileSync(last, 'utf8');
  writeFileSync(last, xml.replace('</urlset>', missing.map(url => `<url><loc>${url}</loc></url>`).join('') + '</urlset>'));
  return missing.length;
}

// ---------- the integration ----------

export default function geoIntegration() {
  return {
    name: 'kariricode-geo',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const docsRoot = fileURLToPath(new URL('./src/content/docs/', import.meta.url));
        const htmlFiles = [...walk(root, n => n.endsWith('.html'))];
        const pages = new Map();
        const sources = new Map();
        for (const file of htmlFiles) {
          const html = readFileSync(file, 'utf8');
          sources.set(file, html);
          pages.set(publicPath(root, file), readBuiltPage(html));
        }

        const docs = [];
        if (existsSync(docsRoot)) {
          for (const file of walk(docsRoot, n => n.endsWith('.md'))) {
            const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'));
            if (!data.kc) continue;
            const path = '/' + relative(docsRoot, file).split(sep).join('/').replace(/\.md$/, '') + '/';
            if (!pages.has(path)) throw new Error('Generated page missing from the build: ' + path);
            const target = join(root, path, 'index.html.md');
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, twinOf(data, body));
            docs.push({ path, kc: data.kc, body });
          }
        }
        docs.sort((a, b) => a.path.localeCompare(b.path));
        if (docs.length) {
          writeFileSync(join(root, 'llms.txt'), llmsTxt(pages, docs));
          writeFileSync(join(root, 'llms-full.txt'), llmsFullTxt(docs, pages));
        }
        writeFileSync(join(root, 'robots.txt'), robotsTxt());
        ensureInSitemap(root, ['/architecture-explorer/']);

        const hashes = inlineScriptHashes(sources.values());
        const metaPolicy = contentSecurityPolicy(hashes);
        for (const [file, html] of sources) writeFileSync(file, withCspMeta(searchShortcutHint(html), metaPolicy));
        writeFileSync(join(root, '.htaccess'), htaccess(contentSecurityPolicy(hashes, { header: true })));
        if (existsSync(join(root, '_astro'))) writeFileSync(join(root, '_astro', '.htaccess'), HASHED_ASSETS_HTACCESS);
        logger.info(`${docs.length} Markdown twins, llms.txt, robots.txt, .htaccess; CSP with ${hashes.length} inline script hashes on ${htmlFiles.length} pages.`);
      },
    },
  };
}

