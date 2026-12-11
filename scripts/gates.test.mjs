// The search gate, the static accessibility gate, the build step and IndexNow,
// each proved with a good input and a broken one (as in the Cifra & Braço gates).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CACHE, CACHE_TIERS, cacheControl, contentSecurityPolicy, htaccess, inlineScriptHashes, readBuiltPage, searchShortcutHint, withCspMeta } from '../geo-integration.mjs';
import { diff, pageSignature } from './indexnow.mjs';
import { INDEXNOW_KEY, ORGANIZATION, jsonLdGraph, jsonLdText, ogImage, socialTags } from '../site-identity.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
// The unit-test job runs before `npm ci`; the static accessibility gate needs parse5,
// so its test runs in the step after the install (see the workflow).
const hasParse5 = (() => { try { createRequire(import.meta.url).resolve('parse5'); return true; } catch { return false; } })();
const run = (script, dir, report) => spawnSync(process.execPath, [join(repo, 'scripts', script), dir, '--report', report], { encoding: 'utf8' });

const TITLE = 'Demo guide: kariricode/demo documentation';
const DESCRIPTION = 'The demo guide explains how kariricode/demo boots providers in two phases and serves HTTP requests through a validated pipeline.';
const LEAD = 'kariricode/demo boots its service providers in two phases, registers every binding first and resolves deferred services only after all providers registered.';

function page({ path, title = TITLE, description = DESCRIPTION, lead = LEAD, h1 = 'Demo guide', jsonld = null, extraHead = '', lang = 'en' }) {
  const canonical = 'https://kariricode.org' + path;
  const meta = socialTags({ canonical, title, description, lang })
    .map(([a, k, c]) => `<meta ${a}="${k}" content="${c.replace(/"/g, '&quot;')}">`).join('');
  const graph = jsonld ?? jsonLdText(jsonLdGraph({ path, heading: h1, description, crumbs: [{ name: 'Home', path: '/' }, { name: h1, path }] }));
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${description}">`
    + `<meta name="robots" content="index, follow"><link rel="canonical" href="${canonical}">${meta}${extraHead}`
    + `<script type="application/ld+json">${graph}</script></head><body><a href="#main">Skip to content</a>`
    + `<header><nav><a href="/">Home</a></nav></header><main id="main"><nav aria-label="Breadcrumb"><a href="/">Home</a></nav><h1>${h1}</h1><p>${lead}</p></main>`
    + `<footer><a href="https://github.com/KaririCode-PHP">Source</a> <a href="/accessibility/">Accessibility</a> <a href="https://github.com/KaririCode-PHP/documentation/issues">Report an issue</a></footer></body></html>`;
}

function site(pages) {
  const dir = mkdtempSync(join(tmpdir(), 'kc-gate-'));
  const card = ogImage('en');
  mkdirSync(join(dir, 'og'), { recursive: true });
  copyFileSync(join(repo, 'public', card.path), join(dir, card.path));
  copyFileSync(join(repo, 'public', ORGANIZATION.logo.path), join(dir, ORGANIZATION.logo.path));
  const urls = [];
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(join(dir, path), { recursive: true });
    writeFileSync(join(dir, path, 'index.html'), html);
    urls.push('https://kariricode.org' + path);
  }
  writeFileSync(join(dir, 'sitemap-index.xml'), '<sitemapindex><sitemap><loc>https://kariricode.org/sitemap-0.xml</loc></sitemap></sitemapindex>');
  writeFileSync(join(dir, 'sitemap-0.xml'), '<urlset>' + urls.map(u => `<url><loc>${u}</loc></url>`).join('') + '</urlset>');
  writeFileSync(join(dir, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://kariricode.org/sitemap-index.xml\n');
  const lines = Object.keys(pages).filter(p => p !== '/').map(p => `- [Demo guide](https://kariricode.org${p}): ${DESCRIPTION}`);
  writeFileSync(join(dir, 'llms.txt'), `# KaririCode\n\n> KaririCode is a Brazilian PHP framework ecosystem.\n\n## Pages\n\n${lines.join('\n')}\n\n- [Sitemap](https://kariricode.org/sitemap-index.xml): every URL\n`);
  writeFileSync(join(dir, 'llms-full.txt'), '# KaririCode: full documentation\n');
  return dir;
}

const home = page({ path: '/', title: 'KaririCode Framework: PHP component documentation', h1: 'KaririCode Framework', description: 'Documentation of the KaririCode Framework PHP components: API reference, architecture maps, decision records and guides, built from each source.', jsonld: jsonLdText(jsonLdGraph({ path: '/', heading: 'KaririCode Framework', description: 'x' })) });

test('search gate: a correct site passes', () => {
  const dir = site({ '/': home, '/demo/': page({ path: '/demo/' }) });
  const result = run('seo-gate.mjs', dir, join(dir, 'report.json'));
  const report = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
  assert.equal(result.status, 0, result.stdout + JSON.stringify(report.findings.filter(f => f.sev === 'error'), null, 1));
});

test('search gate: each broken rule is reported', () => {
  const dir = site({
    '/': home,
    '/a/': page({ path: '/a/', title: 'Short — title' }),
    '/b/': page({ path: '/b/', description: 'Too short.' }),
    '/c/': page({ path: '/c/', jsonld: '{not json' }),
    '/d/': page({ path: '/d/', lead: 'In this page you will find a lot of things about the component, its providers and the pipeline it serves.' }),
    '/e/': page({ path: '/e/', title: 'The best PHP framework docs for every developer' }),
  });
  run('seo-gate.mjs', dir, join(dir, 'report.json'));
  const rules = new Set(JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8')).findings.filter(f => f.sev === 'error').map(f => f.cat + '/' + f.rule));
  for (const rule of ['seo/title-length', 'seo/title-dash', 'seo/description-length', 'schema/json-invalid', 'aeo/lead-meta-text', 'claims/superlative', 'seo/duplicate-description', 'llms/description-drift'])
    assert.ok(rules.has(rule), rule + ' not reported; got ' + [...rules].join(', '));
});

test('search gate: "not X, it is Y" is caught; a list of conditions is not', () => {
  const leads = {
    '/contrast/': 'kariricode/demo is not a framework of conventions, it is a set of components that each declare their own contract and errors.',
    '/contraste/': 'O kariricode/demo não é um framework de convenções, é um conjunto de componentes que declaram o próprio contrato e os próprios erros.',
    '/conditions/': "A component's ErrorCode enum breaks a rule of the registry: it is not an ErrorCode enum at all, its prefix has the wrong shape, it is backed by strings, or one of its cases lies outside its block.",
    '/condicoes/': 'O enum do componente quebra uma regra do registro: não é um enum ErrorCode, o prefixo tem a forma errada, é sustentado por strings ou um dos casos fica fora do bloco.',
  };
  const pages = { '/': home };
  for (const [path, lead] of Object.entries(leads)) pages[path] = page({ path, lead, description: DESCRIPTION.replace('demo guide', 'demo guide ' + path.slice(1, -1)) });
  const dir = site(pages);
  run('seo-gate.mjs', dir, join(dir, 'report.json'));
  const flagged = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8')).findings.filter(f => f.rule === 'lead-not-x-but-y').map(f => f.page).sort();
  assert.deepEqual(flagged, ['/contrast/', '/contraste/']);
});

test('static accessibility gate: a correct page passes and broken ones are caught', { skip: hasParse5 ? false : 'parse5 is installed by npm ci; this test runs after it' }, () => {
  const good = site({ '/': home, '/demo/': page({ path: '/demo/' }) });
  assert.equal(run('a11y-static.mjs', good, join(good, 'a11y.json')).status, 0, readFileSync(join(good, 'a11y.json'), 'utf8'));
  const broken = page({ path: '/x/' })
    .replace('<h1>Demo guide</h1>', '<h1>Demo guide</h1><h3>Skipped</h3><img src="/x.png"><a href="/y/"></a><input id="q"><button aria-label="Close"><span>Open</span></button>')
    .replace('<a href="/accessibility/">Accessibility</a>', '');
  const bad = site({ '/': home, '/x/': broken });
  run('a11y-static.mjs', bad, join(bad, 'a11y.json'));
  const rules = new Set(JSON.parse(readFileSync(join(bad, 'a11y.json'), 'utf8')).failures.map(f => f.rule));
  for (const rule of ['heading-order', 'img-alt', 'link-name', 'form-label', 'label-in-name', 'consistent-help']) assert.ok(rules.has(rule), rule + ' not reported; got ' + [...rules].join(', '));
});

test('build step: inline script hashes, the CSP meta, headers and the search hint', () => {
  const html = '<html><head><meta charset="utf-8"><script>a()</script><script type="application/ld+json">{}</script><script src="/x.js"></script></head><body><button data-open-modal aria-label="Search" aria-keyshortcuts="Control+K"><span>Search</span><kbd class="sl-hidden md:sl-flex"><kbd>Ctrl</kbd></kbd></button></body></html>';
  const hashes = inlineScriptHashes([html]);
  assert.equal(hashes.length, 1, 'only executable inline scripts are hashed');
  const policy = contentSecurityPolicy(hashes);
  assert.ok(policy.includes("script-src 'self' 'wasm-unsafe-eval' 'sha256-") && !policy.includes('frame-ancestors'));
  assert.ok(contentSecurityPolicy(hashes, { header: true }).includes("frame-ancestors 'none'"));
  const withMeta = withCspMeta(html, policy);
  assert.ok(withMeta.indexOf('Content-Security-Policy') > withMeta.indexOf('charset') && withMeta.indexOf('Content-Security-Policy') < withMeta.indexOf('<script>'));
  assert.ok(searchShortcutHint(html).includes('<kbd aria-hidden="true" class="sl-hidden md:sl-flex">'));
  const server = htaccess(policy);
  for (const part of ['RewriteCond %{HTTP_HOST} ^www\\.kariricode\\.org$ [NC]', 'X-Frame-Options "DENY"', 'no-transform', 'AddType text/markdown .md']) assert.ok(server.includes(part), part);
  // Hashed names get a year, and that rule comes after the daily css/js tier and before the share cards.
  const hashed = server.indexOf('<FilesMatch "\\.(?:[0-9a-f]{10}|[A-Za-z0-9_-]{8})\\.');
  assert.ok(hashed > server.indexOf('pf_fragment') && hashed < server.indexOf('^(?:kariricode|arfa|spec)-'), 'content-hash tier in order');
  assert.ok(server.slice(hashed, server.indexOf('</FilesMatch>', hashed)).includes('immutable'));
  assert.deepEqual(readBuiltPage('<head><title>T</title><meta name="description" content="D"></head><main><h1>H</h1></main>'), { title: 'T', description: 'D', robots: '', h1: 'H' });
});

test('cache tiers: the .htaccess writes every tier, and each kind of file gets its lifetime', () => {
  const server = htaccess('POLICY');
  for (const tier of CACHE_TIERS) assert.ok(server.includes(`<FilesMatch "${tier.pattern}">\n    Header unset Expires\n    Header set Cache-Control "${tier.value}"`), tier.pattern);
  const expected = {
    'Search.astro_astro_type_script_index_0_lang.CIcUPm-U.js': CACHE.immutable, // Vite, eight characters
    'ec.w36nc.css': CACHE.immutable, // Expressive Code, five base36 characters
    'ec.0vx5m.js': CACHE.immutable,
    'portal-scroll-accessibility.js': CACHE.daily, // public/, no hash
    'pagefind-ui.css': CACHE.daily,
    'kariricode-en.0123456789.jpg': `${CACHE.immutable}, no-transform`,
    'favicon.ico': `${CACHE.monthly}, no-transform`,
    'index.html': CACHE.revalidate,
  };
  for (const [name, value] of Object.entries(expected)) assert.equal(cacheControl(name), value, name);
});

test('IndexNow: a template change is not a change; content is', () => {
  const a = '<html><head><title>T</title><meta name="description" content="D"></head><body><main><p>Text <a href="/x/">x</a></p></main><footer>v1</footer></body></html>';
  const template = a.replace('<footer>v1</footer>', '<footer>v2</footer>').replace('<p>', '<p class="new">');
  const content = a.replace('Text', 'Changed text');
  assert.equal(pageSignature(a), pageSignature(template));
  assert.notEqual(pageSignature(a), pageSignature(content));
  const d = diff({ pages: { u1: 'a', u2: 'b' } }, { pages: { u1: 'a', u2: 'c', u3: 'd' } });
  assert.deepEqual(d, { added: ['u3'], changed: ['u2'], removed: [] });
  assert.match(INDEXNOW_KEY, /^[a-f0-9]{32}$/);
  assert.equal(readFileSync(join(repo, 'public', INDEXNOW_KEY + '.txt'), 'utf8'), INDEXNOW_KEY);
});
