import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse } from 'parse5';
import { tutorialPages } from '../tutorials.mjs';

const [origin, file = 'generated-journal.json', tutorialsFile = 'generated-tutorials.json'] = process.argv.slice(2);
if (!origin) throw Error('Usage: node scripts/journal-live-smoke.mjs ORIGIN [CATALOG] [TUTORIALS]');
const base = new URL(origin);
const local = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
assert.ok((base.protocol === 'https:' || (local && base.protocol === 'http:')) &&
  base.pathname === '/' && !base.username && !base.password && !base.search && !base.hash,
'Pass an HTTPS origin or a loopback HTTP origin');

async function resource(path) {
  const url = new URL(path, base);
  assert.equal(url.origin, base.origin, 'Refusing a cross-origin resource');
  const result = await fetch(url, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000),
  });
  assert.equal(result.status, 200, url.href);
  return { type: result.headers.get('content-type') ?? '', body: await result.text() };
}

function scan(node, visit) {
  visit(node);
  for (const child of node.childNodes ?? []) scan(child, visit);
}

async function page(path) {
  const { type, body } = await resource(path);
  assert.match(type, /^text\/html\b/, path);
  const nodes = [];
  scan(parse(body), (node) => { if (node.tagName) nodes.push(node); });
  return {
    has: (tag, key, value) => nodes.some((node) => node.tagName === tag &&
      node.attrs?.some((attr) => attr.name === key && attr.value === value)),
  };
}

async function indexedPaths() {
  const pending = ['/sitemap-index.xml'];
  const files = new Set();
  const paths = new Set();
  while (pending.length) {
    const next = pending.shift();
    if (files.has(next)) continue;
    files.add(next);
    assert.ok(files.size <= 32, 'Sitemap expansion exceeded 32 files');
    const { body } = await resource(next);
    for (const [, loc] of body.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)) {
      const url = new URL(loc.trim());
      // A loopback preview still declares its production site in Astro.
      if (url.origin !== base.origin && !(local && url.origin === 'https://kariricode.org')) continue;
      if (url.pathname.endsWith('.xml')) pending.push(url.pathname);
      else paths.add(url.pathname);
    }
  }
  return paths;
}

const catalog = JSON.parse(await readFile(file, 'utf8'));
assert.ok(Array.isArray(catalog) && catalog.length, 'Expected a non-empty generated Journal catalog');
const { tutorials } = JSON.parse(await readFile(tutorialsFile, 'utf8'));
assert.ok(tutorials?.length, 'Expected a tutorial');
const roots = { en: '/', 'pt-BR': '/pt-br/' };
for (const [locale, root] of Object.entries(roots)) {
  const entries = catalog.filter((item) => item.locale === locale);
  assert.ok(entries.length, 'No content for ' + locale);
  const shelf = root + 'journal/';
  const home = await page(root);
  assert.ok(home.has('a', 'href', shelf), 'Journal not linked from ' + root);
  const listing = await page(shelf);
  for (const item of entries) {
    assert.match(item.key, /^[a-z][a-z0-9-]*$/);
    const route = shelf + item.key + '/';
    assert.ok(listing.has('a', 'href', route), 'Not in Journal index: ' + route);
    const article = await page(route);
    assert.ok(article.has('html', 'lang', locale), 'Wrong language: ' + route);
    const alternate = (locale === 'en' ? roots['pt-BR'] : roots.en) + 'journal/' + item.key + '/';
    assert.ok(article.has('a', 'href', alternate), 'Missing translation link: ' + route);
    if (item.revision) {
      assert.ok(article.has('div', 'data-examples-revision', item.revision), 'Wrong Examples revision: ' + route);
    }
    assert.equal(article.has('script', 'src', '/journal-assets/player.js'), item.interactive !== false,
      'Incorrect visualizer support: ' + route);
  }
}
for (const tutorial of tutorials) {
  const from = await Promise.all([roots[tutorial.locale], roots[tutorial.locale] + 'journal/'].map(page));
  const translation = tutorials.find(({ name, locale }) => name === tutorial.name && locale !== tutorial.locale);
  for (const { url } of tutorial.chapters) assert.ok(from.every((origin) => origin.has('a', 'href', url)), 'Not linked from the home and the index: ' + url);
  for (const [index, { url }] of tutorialPages(tutorial).entries()) {
    const chapter = await page(url);
    assert.ok(chapter.has('html', 'lang', tutorial.locale), 'Wrong language: ' + url);
    assert.ok(chapter.has('div', 'data-examples-revision', tutorial.revision), 'Wrong Examples revision: ' + url);
    assert.ok(chapter.has('a', 'href', tutorialPages(translation)[index].url), 'Missing translation link: ' + url);
  }
}
const paths = await indexedPaths();
for (const { url } of tutorials.flatMap(tutorialPages)) assert.ok(paths.has(url), 'Tutorial page missing from sitemap: ' + url);
for (const root of Object.values(roots)) assert.ok(paths.has(root + 'journal/'), 'Journal missing from sitemap: ' + root);
for (const item of catalog) assert.ok(paths.has(roots[item.locale] + 'journal/' + item.key + '/'),
  'Article missing from sitemap: ' + item.key + ' (' + item.locale + ')');
for (const path of ['/journal-assets/style.css', '/journal-assets/player.js']) {
  if (path.endsWith('player.js') && !catalog.some((item) => item.interactive !== false)) continue;
  const { type, body } = await resource(path);
  assert.ok(body.length > 0 && !type.startsWith('text/html'), 'Not a Journal asset: ' + path);
}
if (catalog.some((item) => item.copyControls === true)) {
  const { type, body } = await resource('/journal-assets/copy.js');
  assert.match(type, /javascript/);
  assert.ok(body.length > 0);
}
console.log('Journal smoke passed for ' + catalog.length + ' localized articles and ' + tutorials.flatMap(tutorialPages).length + ' tutorial pages at ' + base.origin);
