import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { apiCatalog, apiIndexBody, apiReferenceBody, componentHomeBody, referencedBy } from './api-pages.mjs';
import { buildExplorer, explorerHtml } from './architecture-explorer.mjs';
import { createContentMap, resolveDocumentLinks } from './content-experience.mjs';
import { buildNavigation } from './navigation.mjs';
import { projectPortal } from './portal-model.mjs';
import { labelFences } from './docblock.mjs';
import { pageMetadata, phpDocSentence, withoutLeadingHeading } from './seo-pages.mjs';

const routePattern = /^\/components\/[a-z0-9][a-z0-9_.-]*\/[a-z0-9][a-z0-9_.-]*\/[a-zA-Z0-9][a-zA-Z0-9_.-]*(?:\/(?:api|architecture|traceability|evidence|documents)(?:\/[a-f0-9]{64})?)?\/$/;
const safe = path => typeof path === 'string' && routePattern.test(path) && !path.split('/').some(s => s === '.' || s === '..');
const list = value => Array.isArray(value) ? value : [];
const text = value => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/[\\\x60*_[\]{}<>#!|~]/g, '\\$&');
const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');
const frontmatter = title => '---\ntitle: ' + JSON.stringify(String(title)) + '\n---\n\n';
// Page frontmatter: the visible heading, the meta description and the search
// metadata read by the route middleware (src/route-seo.ts). JSON is valid YAML.
const pageFrontmatter = meta => '---\ntitle: ' + JSON.stringify(meta.heading)
  + '\ndescription: ' + JSON.stringify(meta.description)
  + '\nkc: ' + JSON.stringify({ title: meta.title, kind: meta.kind, format: meta.format, package: meta.package, version: meta.version, lang: meta.lang, crumbs: meta.crumbs })
  + '\n---\n\n';
const link = page => '[' + text(page.route.title) + '](' + page.route.path + ')';
function rows(headers, records) {
  return '| ' + headers.join(' | ') + ' |\n| ' + headers.map(() => '---').join(' | ') + ' |\n'
    + records.map(row => '| ' + row.map(text).join(' | ') + ' |').join('\n') + '\n';
}

function render(page, pages, contexts, meta, allMeta = new Map(), catalog = apiCatalog(pages)) {
  const { route, content } = page;
  const metadata = '**Component:** ' + text(route.package) + ' · **Version:** ' + text(route.version)
    + (route.locale ? ' · **Locale:** ' + text(route.locale) : '')
    + (route.source ? '\n\n**Source:** ' + text(route.source) + (route.line ? ':' + route.line : '') : '')
    + (route.sha256 ? '\n\n**SHA-256:** ' + text(route.sha256) : '') + '\n\n';
  const versions = pages.filter(p => p.route.package === route.package && p.route.kind === 'overview' && p.content.format === 'navigation');
  const navigation = '**Versions:** ' + versions.map(p => '[' + text(p.route.version) + '](' + p.route.path + ')').join(' · ') + '\n\n';
  const alternatives = contexts[route.path.slice(1,-1)+'.md']?.alternatives ?? [];
  const languages = alternatives.length ? '**Translations:** ' + alternatives.map(a => '[' + text(a.locale) + '](' + a.path + ')').join(' · ') + '\n\n' : '';
  let body;
  switch (content.format) {
    case 'markdown': {
      if (typeof content.text !== 'string' || digest(content.text) !== route.sha256) throw new Error('Markdown digest mismatch: ' + route.path);
      // The verified text, with PHP fences labelled; decision records and
      // specifications then list the declarations and documents that cite them.
      const cited = referencedBy(page, catalog, allMeta);
      const linked = resolveDocumentLinks(withoutLeadingHeading(content.text), contexts[route.path.slice(1,-1)+'.md']);
      body = labelFences(linked).replace(/\s+$/, '') + (cited ? '\n\n' + cited : '');
      break;
    }
    case 'api-reference': {
      // The lead already gives the first sentence of the docblock; the body does not repeat it.
      const said = phpDocSentence(content.phpDoc);
      body = apiReferenceBody(page, catalog, { said: said && meta?.lead?.includes(said) ? said : null });
      break;
    }
    case 'architecture':
      body = '[Open interactive architecture explorer](/architecture-explorer/#' + encodeURIComponent(route.package + '@' + route.version + ':declaration') + ')\n\n## Declaration dependencies\n\n' + rows(['From','To','Relation','Status'], list(content.report?.edges).map(e => [e.from,e.to,e.relation,e.status]))
        + '\n## Namespace metrics\n\n' + rows(['Namespace','In','Out','I','A','D'], list(content.report?.namespaces?.nodes).map(n => [n.name,n.incoming,n.outgoing,n.instability,n.abstractness,n.distance]))
        + '\n## Cycles\n\n' + list(content.report?.cycles).map(c => '- ' + text(list(c).join(' ↔ '))).join('\n');
      break;
    case 'traceability':
      body = 'Declared links, not proof of compliance.\n\n' + rows(['From','Relation','To'], list(content.report?.links).map(l => [l.from?.id,l.relation,l.to?.id]));
      break;
    case 'evidence-index':
      body = 'Source identities only; execution outcomes are not certified.\n\n' + rows(['Path','SHA-256'], list(content.sources).map(s => [s.path,s.sha256]));
      break;
    case 'navigation': {
      const scope = pages.filter(p => p.route.package === route.package && p.route.version === route.version && p.route.path !== route.path);
      body = route.kind === 'api' ? apiIndexBody(scope) : componentHomeBody(scope, allMeta, { lead: meta?.lead });
      break;
    }
    default: throw new Error('Unsupported content format');
  }
  // The answer comes first (the generated lead), then the content; the
  // provenance (component, revision, source, digest, versions, translations)
  // closes the page.
  const lead = meta?.lead ? text(meta.lead) + '\n\n' : '';
  const head = meta ? pageFrontmatter(meta) : frontmatter(route.title);
  return head + lead + body.replace(/\s+$/, '') + '\n\n## Provenance\n\n' + metadata + navigation + languages;
}

export function prepare(bundles, preview = false, includeResources = false, conformance = {}) {
  const pages = [];
  const paths = new Set();
  for (const bundle of bundles) {
    if (bundle?.schemaVersion !== '1.0' || bundle.passed !== true || bundle.catalog?.passed !== true
      || (!preview && bundle.catalog.publicationRequired !== true)
      || !Array.isArray(bundle.pages) || !Array.isArray(bundle.catalog.routes)) throw new Error('Bundle not admitted');
    const expected = new Map(bundle.catalog.routes.map(r => [r.path, r]));
    if (expected.size !== bundle.pages.length || expected.size !== bundle.catalog.routes.length) throw new Error('Route inventory mismatch');
    for (const page of bundle.pages) {
      const r = page?.route;
      if (!safe(r?.path) || !expected.has(r.path) || paths.has(r.path)
        || JSON.stringify(r) !== JSON.stringify(expected.get(r.path))
        || typeof r.title !== 'string' || typeof r.package !== 'string' || typeof r.version !== 'string'
        || typeof page.content?.format !== 'string') throw new Error('Invalid or duplicate page route');
      if (!r.path.startsWith('/components/' + r.package + '/' + r.version + '/')) throw new Error('Route identity mismatch');
      expected.delete(r.path);
      paths.add(r.path);
      pages.push(page);
    }
  }
  if (!pages.length) throw new Error('No admitted pages');
  pages.sort((a,b) => a.route.path < b.route.path ? -1 : a.route.path > b.route.path ? 1 : 0);
  const resources = createContentMap(bundles,pages);
  const metadataByPath = pageMetadata(pages);
  const catalog = apiCatalog(pages);
  const files = new Map([['index.md',frontmatter('KaririCode Engineering Portal') + 'Brazilian roots. Global engineering.\n\n## Components\n\n'
    + pages.filter(p => p.route.kind === 'overview' && p.content.format === 'navigation').map(p => '- ' + link(p) + ' — ' + text(p.route.version)).join('\n') + '\n']]);
  for (const page of pages) files.set(page.route.path.slice(1,-1) + '.md', render(page,pages,resources.contexts,metadataByPath.get(page.route.path),metadataByPath,catalog));
  return includeResources ? {files,resources,navigation:buildNavigation(pages),portal:projectPortal(pages,preview,conformance)} : files;
}

async function main(args) {
  const preview = args[0] === '--preview';
  if (preview) args.shift();
  let federation = null;
  if (args[0]?.startsWith('--federation=')) federation = JSON.parse(await readFile(args.shift().slice(13),'utf8'));
  // ARFA declarations by package, as recorded by the acceptance runner.
  let conformance = {};
  if (args[0]?.startsWith('--conformance=')) conformance = JSON.parse(args.shift().slice(14));
  if (!args.length) throw new Error('Usage: node prepare.mjs [--preview] [--federation=FILE] [--conformance=JSON] BUNDLE...');
  const bundles = await Promise.all(args.map(async path => JSON.parse(await readFile(path,'utf8'))));
  const {files,resources,navigation,portal} = prepare(bundles,preview,true,conformance);
  const explorer = explorerHtml(buildExplorer(bundles,federation,preview));
  const root = fileURLToPath(new URL('./src/content/docs/',import.meta.url));
  await mkdir(dirname(root), { recursive: true });
  const explorerRoot = fileURLToPath(new URL('./public/architecture-explorer/',import.meta.url));
  await mkdir(dirname(explorerRoot), { recursive: true });
  await mkdir(explorerRoot);
  await writeFile(resolve(explorerRoot,'index.html'),explorer,{flag:'wx'});
  const assetRoot = fileURLToPath(new URL('./public/portal-assets/',import.meta.url));
  await mkdir(assetRoot);
  for (const [name,bytes] of resources.files) await writeFile(resolve(assetRoot,name),bytes,{flag:'wx'});
  const mapPath = fileURLToPath(new URL('./generated-content-map.json',import.meta.url));
  await writeFile(mapPath,JSON.stringify(resources.contexts),{flag:'wx'});
  await writeFile(fileURLToPath(new URL('./generated-navigation.json',import.meta.url)),JSON.stringify(navigation),{flag:'wx'});
  await writeFile(fileURLToPath(new URL('./generated-portal-model.json',import.meta.url)),JSON.stringify(portal),{flag:'wx'});
  await mkdir(root,{recursive:false}); // Fail if existing; never overwrite generated content.
  for (const [path,value] of files) {
    if (path === 'index.md') continue; // Custom institutional Astro homepage owns this route.
    const target = resolve(root,path);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,value,{flag:'wx'});
  }
  console.log('Prepared ' + files.size + ' Starlight documents.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode=1; });
}
