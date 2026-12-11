// Bodies of the generated pages that are built from code and catalogs: the
// API reference of a declaration, the API index and the home of a component,
// and the "Referenced by" section of its decision records and specifications.
//
// Everything comes from the admitted bundle: the docblock as its author wrote
// it (see docblock.mjs), the signatures, the source lines and the routes. The
// relations are computed, not written: a docblock that cites ADR-004 links to
// that record, and the record lists the declarations that cite it.
import { capitalize, code, exampleMarkdown, fence, linkProse, parseDocblock, rewriteDescription } from './docblock.mjs';
import { inlineTags, plain } from './portal-highlights.mjs';
import { documentSentence, phpDocSentence } from './seo-pages.mjs';
import { sentence } from './site-identity.mjs';

const list = value => (Array.isArray(value) ? value : []);
const text = value => String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/[\\`*_[\]{}<>#!|~]/g, '\\$&');
const scopeKey = route => route.package + '@' + route.version;
const cmp = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
/** The anchor github-slugger gives a heading (what Starlight renders), without the repeat counter. */
const slugOf = value => plain(value).replace(/\\(.)/g, '$1').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');
const RECORD = /\b(ADR|SPEC)-(\d{1,4})\b/g;
/** The record a document is, from its file name: docs/adr/ADR-004-x.md is ADR-4. */
const recordOf = source => { const m = /(?:^|\/)(ADR|SPEC)-(\d{1,4})\b[^/]*$/i.exec(String(source ?? '')); return m ? m[1].toUpperCase() + '-' + Number(m[2]) : null; };

/** The paragraphs that §17 of the specification lists as the contract of a declaration, in page order. */
const CONTRACT = ['Preconditions', 'Postconditions', 'Invariants', 'Thread-safety', 'Side effects', 'Complexity', 'Errors'];
const KIND_NAMES = { interface: 'interface', enum: 'enum', trait: 'trait' };

class Slugger {
  constructor() { this.seen = new Map(); }
  slug(value) {
    const base = slugOf(value);
    const count = this.seen.get(base) ?? 0;
    this.seen.set(base, count + 1);
    return count ? base + '-' + count : base;
  }
}

/** ATX headings of rewritten Markdown, outside fences. */
function headingsOf(markdown) {
  const found = [];
  let open = null;
  for (const line of String(markdown ?? '').split('\n')) {
    const f = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) { if (f && f[1][0] === open[0] && f[1].length >= open.length && !line.trim().slice(f[1].length)) open = null; continue; }
    if (f) { open = f[1]; continue; }
    const h = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (h) found.push(h[1]);
  }
  return found;
}

/** A list item whose first line follows a bold label; later lines are indented into the item. */
function fact(label, markdown) {
  const body = String(markdown ?? '').trim();
  if (!body) return '- **' + label + '**';
  return '- **' + label + ':** ' + body.split('\n').map((line, i) => (i && line ? '  ' + line : line)).join('\n');
}

/** A list item with a bold label and a nested list: lists reflow on a phone, where table columns do not. */
function factList(label, items) {
  return '- **' + label + ':**\n' + items.map(item => '  - ' + item.split('\n').join('\n    ')).join('\n');
}

/** "`$name` (`type`): description", with what is known. */
function named(name, type, description) {
  return [name ? code(name) : '', type ? (name ? '(' + code(type) + ')' : code(type)) : ''].filter(Boolean).join(' ') + (description ? ': ' + description : '');
}

/** "`type`. Description." */
function typed(type, description, ctx) {
  const said = description ? capitalize(linkProse(description, ctx)) : '';
  return [type ? code(type) : '', said ? said.replace(/([^.!?])$/, '$1.') : ''].filter(Boolean).join(type && said ? '. ' : '');
}

/** The labelled sections of a parsed docblock with one label, in source order. */
function sectionsOf(doc, label) {
  return doc.sections.filter(s => s.label === label);
}

function sectionText(section, ctx, base) {
  return capitalize(linkProse(rewriteDescription(section.lines.join('\n'), { base }), ctx));
}

/** The description without its first paragraph when that paragraph is the sentence the lead already says. */
function withoutLeadSentence(markdown, said) {
  if (!said) return markdown;
  const match = /^(?![#`~>|-])([^\n]+(?:\n(?!\s*\n)[^\n]+)*)(\n\s*\n|$)/.exec(markdown);
  if (!match) return markdown;
  const paragraph = match[1];
  const flat = plain(inlineTags(paragraph));
  if (sentence(flat) === said) return markdown.slice(match[0].length);
  const core = said.replace(/[.!?]$/, '');
  if (flat.startsWith(core) && paragraph.replace(/\s+/g, ' ').startsWith(core)) {
    const rest = paragraph.replace(/\s+/g, ' ').slice(core.length).replace(/^[.!?]\s*/, '');
    return (rest ? rest + match[2] : '') + markdown.slice(match[0].length);
  }
  return markdown;
}

/**
 * The model of every API page: the parsed docblocks and the anchor each
 * method heading gets, so a link to `Foo::bar()` lands on its heading.
 */
function modelOf(page) {
  const { content } = page;
  const doc = parseDocblock(content.phpDoc);
  const description = rewriteDescription(doc.text, { base: 2 });
  const methods = list(content.methods).map(method => {
    const parsed = parseDocblock(method.phpDoc);
    return { method, doc: parsed, description: rewriteDescription(parsed.text, { base: 4 }) };
  });
  const slugger = new Slugger();
  for (const h of headingsOf(description)) slugger.slug(h);
  if (CONTRACT.some(l => sectionsOf(doc, l).length)) slugger.slug('Contract');
  if (sectionsOf(doc, 'Example').length) slugger.slug('Example');
  if (sectionsOf(doc, 'References').length || doc.see.length) slugger.slug('References');
  if (methods.length) slugger.slug('Methods');
  const anchors = new Map();
  for (const m of methods) {
    anchors.set(m.method.name.toLowerCase(), slugger.slug(m.method.name + '()'));
    for (const h of headingsOf(m.description)) slugger.slug(h);
  }
  return { doc, description, methods, anchors };
}

/**
 * Indexes of the admitted pages: declarations by name, records by number and
 * who cites each record. `context(page)` gives the link resolvers of a page.
 */
export function apiCatalog(pages) {
  const scopes = new Map();
  const global = new Map();
  const globalShort = new Map();
  const models = new Map();
  for (const page of pages) {
    const key = scopeKey(page.route);
    if (!scopes.has(key)) scopes.set(key, { pages: [], byName: new Map(), byShort: new Map(), records: new Map(), citedBy: new Map() });
    const scope = scopes.get(key);
    scope.pages.push(page);
    if (page.content.format === 'api-reference') {
      const name = String(page.content.name ?? page.route.title).replace(/^\\/, '');
      const lower = name.toLowerCase();
      scope.byName.set(lower, page);
      const short = lower.split('\\').pop();
      scope.byShort.set(short, [...(scope.byShort.get(short) ?? []), page]);
      global.set(lower, [...(global.get(lower) ?? []), page]);
      globalShort.set(short, [...(globalShort.get(short) ?? []), page]);
      models.set(page.route.path, modelOf(page));
    }
    const id = page.content.format === 'markdown' && ['decision', 'specification'].includes(page.route.kind) ? recordOf(page.route.source) : null;
    if (id && !scope.records.has(id)) scope.records.set(id, page);
  }
  // Who cites a record: the docblocks of the declarations and the other documents of the same component.
  for (const scope of scopes.values()) {
    for (const page of scope.pages) {
      const sources = page.content.format === 'api-reference'
        ? [page.content.phpDoc, ...list(page.content.methods).map(m => m.phpDoc), ...list(page.content.members).map(m => m.phpDoc)]
        : page.content.format === 'markdown' ? [page.content.text] : [];
      const own = page.content.format === 'markdown' ? recordOf(page.route.source) : null;
      const cited = new Set();
      for (const source of sources) for (const m of String(source ?? '').matchAll(RECORD)) cited.add(m[1] + '-' + Number(m[2]));
      for (const id of cited) {
        if (id === own || !scope.records.has(id)) continue;
        if (!scope.citedBy.has(id)) scope.citedBy.set(id, []);
        scope.citedBy.get(id).push(page);
      }
    }
  }

  function findClass(name, scope, current) {
    const lower = String(name).replace(/^\\/, '').toLowerCase();
    if (!lower) return null;
    if (scope.byName.has(lower)) return scope.byName.get(lower);
    if (global.get(lower)?.length === 1) return global.get(lower)[0];
    const namespace = String(current?.content.name ?? '').split('\\').slice(0, -1).join('\\').toLowerCase();
    if (namespace && scope.byName.has(namespace + '\\' + lower)) return scope.byName.get(namespace + '\\' + lower);
    if (lower.includes('\\')) return null;
    // A short name: the one declaration of the component with it, else the one of the portal.
    const local = scope.byShort.get(lower) ?? [];
    if (local.length) return local.length === 1 ? local[0] : null;
    return globalShort.get(lower)?.length === 1 ? globalShort.get(lower)[0] : null;
  }

  function context(page) {
    const scope = scopes.get(scopeKey(page.route));
    return {
      resolve(target) {
        const value = String(target ?? '').trim();
        if (/^https:\/\/\S+$/.test(value)) return value;
        if (!scope || /^[a-z][a-z0-9+.-]*:(?!:)/i.test(value)) return null;
        const [owner, member] = value.includes('::') ? value.split('::', 2) : /\(\)$/.test(value) ? ['self', value] : [value, null];
        const declaration = /^(?:self|static|\$this)$/i.test(owner) ? (page.content.format === 'api-reference' ? page : null) : findClass(owner, scope, page);
        if (!declaration) return null;
        const method = member && /^\w+\(\)$/.test(member) ? models.get(declaration.route.path)?.anchors.get(member.slice(0, -2).toLowerCase()) : null;
        if (declaration === page && !method) return null;
        return declaration.route.path + (method ? '#' + method : '');
      },
      record(kind, number) {
        return scope?.records.get(kind.toUpperCase() + '-' + number)?.route.path ?? null;
      },
    };
  }

  return { scopes, models, context, scopeOf: page => scopes.get(scopeKey(page.route)) };
}

function seeList(entries, ctx) {
  return entries.map(entry => {
    const target = entry.target ?? entry.value ?? '';
    const url = ctx.resolve(target);
    const label = /^https:\/\//.test(target) ? target.replace(/^https:\/\//, '').replace(/\/$/, '') : '`' + target.replace(/^\\/, '') + '`';
    const said = entry.description ? ': ' + linkProse(entry.description, ctx) : '';
    return '- ' + (url ? '[' + label + '](' + url + ')' : label) + said;
  });
}

/** Facts every declaration level shares: deprecation, stability, since, type parameters, tags. */
function factsOf(doc, ctx, { level }) {
  const facts = [];
  if (doc.deprecated) facts.push(fact('Deprecated', [doc.deprecated.version ? 'since ' + doc.deprecated.version + '.' : '', doc.deprecated.description ? capitalize(linkProse(doc.deprecated.description, ctx)) : ''].filter(Boolean).join(' ') || 'yes.'));
  if (doc.experimental) facts.push(fact('Stability', 'experimental (`@experimental`), outside the compatibility promise.' + (doc.experimental.value ? ' ' + capitalize(linkProse(doc.experimental.value, ctx)) : '')));
  if (doc.internal) facts.push(fact('Stability', 'internal (`@internal`), no compatibility promise.' + (doc.internal.value ? ' ' + capitalize(linkProse(doc.internal.value, ctx)) : '')));
  if (doc.api && level === 'method') facts.push(fact('Stability', 'declared public API (`@api`).'));
  if (doc.since) facts.push(fact('Since', text(doc.since.version) + (doc.since.description ? '. ' + capitalize(linkProse(doc.since.description, ctx)) : '')));
  if (doc.category) facts.push(fact('Category', text(doc.category.value)));
  if (doc.templates.length) facts.push(fact('Type parameters', doc.templates.map(t => code(t.parameter + (t.bound ? ' of ' + t.bound : '')) + (t.variance ? ' (' + t.variance + ')' : '') + (t.description ? ': ' + linkProse(t.description, ctx) : '')).join('; ')));
  if (doc.impure) facts.push(fact('Impure', 'two calls with the same arguments can return different results (`@' + doc.impure.name + '`).'));
  if (doc.pure) facts.push(fact('Pure', 'no side effects; the result depends only on the arguments (`@' + doc.pure.name + '`).'));
  if (doc.types.length) facts.push(fact('Types', doc.types.map(t => code(t)).join(', ')));
  if (doc.other.length) facts.push(fact('Tags', doc.other.map(t => code(t)).join(', ')));
  return facts;
}

/** A signature as declared, its parameter lines re-indented by four spaces (the source keeps the class indentation). */
export function signatureOf(value) {
  const lines = String(value ?? '').replace(/\s+$/, '').split('\n');
  if (lines.length < 2) return lines[0] ?? '';
  const closing = /^[)\]}]/.test(lines.at(-1).trim()) ? lines.at(-1).trim() : null;
  const body = lines.slice(1, closing === null ? undefined : -1);
  const indent = Math.min(...body.filter(l => l.trim()).map(l => l.search(/\S/)));
  return [lines[0], ...body.map(l => (l.trim() ? '    ' + l.slice(Number.isFinite(indent) ? indent : 0) : '')), ...(closing === null ? [] : [closing])].join('\n');
}

function methodMarkdown(entry, page, ctx) {
  const { method, doc, description } = entry;
  const parts = ['### ' + text(method.name) + '()'];
  if (method.signature) parts.push(fence(signatureOf(method.signature), 'php'));
  const said = linkProse(description, ctx);
  if (said) parts.push(said);
  const facts = [];
  const params = doc.params.filter(p => p.variable || p.type);
  if (params.length) facts.push(factList('Parameters', params.map(p => named(p.variable, p.type, p.description ? linkProse(p.description, ctx) : ''))));
  if (doc.returns) facts.push(fact('Returns', typed(doc.returns.type, doc.returns.description, ctx)));
  for (const t of doc.throws) facts.push(fact('Throws', typed(t.type, t.description, ctx)));
  for (const label of CONTRACT) for (const section of sectionsOf(doc, label)) facts.push(fact(label, sectionText(section, ctx, 5)));
  facts.push(...factsOf(doc, ctx, { level: 'method' }));
  for (const section of sectionsOf(doc, 'References')) facts.push(fact('References', sectionText(section, ctx, 5)));
  if (doc.see.length) facts.push(fact('See also', seeList(doc.see, ctx).map(s => s.slice(2)).join('; ')));
  if (facts.length) parts.push(facts.join('\n'));
  for (const section of sectionsOf(doc, 'Example')) parts.push('**Example**\n\n' + linkProse(exampleMarkdown(section.lines, { base: 5 }), ctx));
  if (page.route.source && method.line) parts.push('Defined at ' + code(page.route.source + ':' + method.line) + '.');
  return parts.join('\n\n');
}

function membersMarkdown(members, ctx) {
  const groups = [['constant', 'Constants'], ['property', 'Properties'], ['enum-case', 'Enum cases']];
  const known = new Set(groups.map(g => g[0]));
  const parts = [];
  for (const [kind, title] of [...groups, ['other', 'Members']]) {
    const items = members.filter(m => (kind === 'other' ? !known.has(m.kind) : m.kind === kind));
    if (!items.length) continue;
    const rows = items.map(m => {
      const doc = parseDocblock(m.phpDoc);
      const summary = [doc.text.split(/\n\s*\n/)[0], doc.vars[0]?.description].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      return { name: m.name, type: doc.vars[0]?.type || m.signature || '', said: summary ? linkProse(summary, ctx) : '' };
    });
    // Enum cases without a word each read best as one line.
    if (kind === 'enum-case' && !rows.some(r => r.said || r.type)) {
      parts.push('## ' + title + '\n\n' + rows.map(r => code(r.name)).join(', ') + '.');
      continue;
    }
    parts.push('## ' + title + '\n\n' + rows.map(r => '- ' + named(r.name, r.type, r.said)).join('\n'));
  }
  return parts.join('\n\n');
}

/**
 * The body of an API reference page. `said` is the docblock sentence the
 * page lead already gives, so the description does not repeat it.
 */
export function apiReferenceBody(page, catalog, { said = null } = {}) {
  const model = catalog.models.get(page.route.path);
  const ctx = catalog.context(page);
  const { doc } = model;
  const parts = [];
  const description = linkProse(withoutLeadSentence(model.description, said), ctx);
  if (description.trim()) parts.push(description.trim());
  const facts = factsOf(doc, ctx, { level: 'class' });
  if (facts.length) parts.push(facts.join('\n'));
  const contract = CONTRACT.flatMap(label => sectionsOf(doc, label).map(s => fact(label, sectionText(s, ctx, 3))));
  if (contract.length) parts.push('## Contract\n\n' + contract.join('\n'));
  const examples = sectionsOf(doc, 'Example');
  if (examples.length) parts.push('## Example\n\n' + examples.map(s => linkProse(exampleMarkdown(s.lines, { base: 3 }), ctx)).join('\n\n'));
  const references = sectionsOf(doc, 'References').map(s => sectionText(s, ctx, 3));
  if (references.length || doc.see.length) parts.push('## References\n\n' + [...references, ...(doc.see.length ? [seeList(doc.see, ctx).join('\n')] : [])].join('\n\n'));
  if (model.methods.length) parts.push('## Methods\n\n' + model.methods.map(m => methodMarkdown(m, page, ctx)).join('\n\n'));
  const members = membersMarkdown(list(page.content.members), ctx);
  if (members) parts.push(members);
  return parts.join('\n\n');
}

const kindOf = page => KIND_NAMES[page.content.kind] ?? null;
const shortName = page => String(page.content.name ?? page.route.title).split('\\').pop();
const namespaceOf = page => String(page.content.name ?? page.route.title).split('\\').slice(0, -1).join('\\');

function apiEntry(page) {
  const summary = phpDocSentence(page.content.phpDoc);
  const kind = kindOf(page);
  return '- [' + text(shortName(page)) + '](' + page.route.path + ')' + (kind ? ' (' + kind + ')' : '') + (summary ? ': ' + text(summary) : '');
}

function byNamespace(pages) {
  const groups = new Map();
  for (const page of pages) groups.set(namespaceOf(page), [...(groups.get(namespaceOf(page)) ?? []), page]);
  return [...groups.entries()].sort((a, b) => cmp(a[0], b[0])).map(([ns, items]) => '### ' + (ns ? text(ns) : 'Global namespace') + '\n\n' + items.sort((a, b) => cmp(shortName(a), shortName(b))).map(apiEntry).join('\n'));
}

/** The API index of a component version: declarations by namespace, declared API first. */
export function apiIndexBody(scope) {
  const api = scope.filter(p => p.content.format === 'api-reference');
  const declared = api.filter(p => p.route.kind === 'api-explicit-api');
  const candidates = api.filter(p => p.route.kind !== 'api-explicit-api');
  const parts = [];
  if (declared.length) parts.push('## Declared public API\n\nDeclarations marked `@api`.\n\n' + byNamespace(declared).join('\n\n'));
  if (candidates.length) parts.push('## API candidates\n\nPublic declarations without `@api`. Candidates are not a support guarantee.\n\n' + byNamespace(candidates).join('\n\n'));
  return parts.join('\n\n');
}

const SUPPORT = {
  architecture: ['Architecture', 'dependency edges between declarations, coupling metrics per namespace and cycles.'],
  traceability: ['Traceability', 'declared links between contracts, sources and tests.'],
  evidence: ['Evidence index', 'the SHA-256 identity of every source file the pages were built from.'],
};
const DOCUMENT_GROUPS = [['document', 'Guides'], ['decision', 'Decision records'], ['specification', 'Specifications'], ['translation', 'Translations']];
// The kinds of guide of KaririCode Specification §17.2 (Diátaxis), by the directory a component keeps them in.
const GUIDE_KINDS = [['docs/tutorials/', 'Tutorials'], ['docs/how-to/', 'How-to guides'], ['docs/explanation/', 'Explanation']];

/** The home of a component version: where to start, then its documents by kind. */
export function componentHomeBody(scope, meta, { lead = '' } = {}) {
  const heading = page => meta.get(page.route.path)?.heading ?? page.route.title;
  const entry = (page, summary) => '- [' + text(heading(page)) + '](' + page.route.path + ')' + (summary ? ': ' + text(summary) : '');
  // A first sentence that only announces a list ("…rules:") says nothing alone.
  const summaryOf = page => { const said = documentSentence(page.content.text); return said && !/:\.?$/.test(said) ? said : null; };
  const start = [];
  const readme = scope.find(p => p.route.kind === 'overview' && p.content.format === 'markdown');
  if (readme) { const said = summaryOf(readme); start.push(entry(readme, said && !String(lead).includes(said) ? said : null)); }
  const api = scope.find(p => p.route.kind === 'api' && p.content.format === 'navigation');
  if (api) {
    const pages = scope.filter(p => p.content.format === 'api-reference');
    const declared = pages.filter(p => p.route.kind === 'api-explicit-api').length;
    const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
    start.push('- [API reference](' + api.route.path + '): ' + (declared ? count(declared, 'declared public API declaration', 'declared public API declarations') + ' and ' + count(pages.length - declared, 'candidate', 'candidates') : count(pages.length, 'declaration', 'declarations')) + ', by namespace.');
  }
  for (const [kind, [title, about]] of Object.entries(SUPPORT)) {
    const page = scope.find(p => p.route.kind === kind);
    if (page) start.push('- [' + title + '](' + page.route.path + '): ' + about);
  }
  const parts = start.length ? ['## Start here\n\n' + start.join('\n')] : [];
  // Without an API index page, the declarations are listed here, so every page stays reachable.
  const declarations = scope.filter(p => p.content.format === 'api-reference');
  if (!api && declarations.length) parts.push('## API\n\n' + byNamespace(declarations).join('\n\n'));
  const kindOf = page => GUIDE_KINDS.find(([directory]) => String(page.route.source ?? '').startsWith(directory))?.[1] ?? null;
  const groups = [];
  for (const [kind, title] of DOCUMENT_GROUPS) {
    const docs = scope.filter(p => p.content.format === 'markdown' && p.route.kind === kind).sort((a, b) => cmp(heading(a), heading(b)));
    // Guides are listed by what they are for: to learn, to do, to understand; the rest stay "Guides".
    if (kind === 'document') for (const [, guideTitle] of GUIDE_KINDS) groups.push([guideTitle, docs.filter(p => kindOf(p) === guideTitle)]);
    groups.push([title, kind === 'document' ? docs.filter(p => kindOf(p) === null) : docs]);
  }
  for (const [title, docs] of groups) if (docs.length) parts.push('## ' + title + '\n\n' + docs.map(p => entry(p, summaryOf(p))).join('\n'));
  const listed = new Set(['overview', 'api', ...Object.keys(SUPPORT), ...DOCUMENT_GROUPS.map(g => g[0])]);
  const rest = scope.filter(p => !listed.has(p.route.kind) && p.content.format !== 'api-reference');
  if (rest.length) parts.push('## Other pages\n\n' + rest.map(p => entry(p)).join('\n'));
  return parts.join('\n\n');
}

/** "Referenced by" for a decision record or specification: the declarations and documents that cite it. */
export function referencedBy(page, catalog, meta) {
  const id = recordOf(page.route.source);
  const scope = catalog.scopeOf(page);
  const citing = id ? scope?.citedBy.get(id) ?? [] : [];
  if (!citing.length) return '';
  const heading = p => meta.get(p.route.path)?.heading ?? p.route.title;
  const docs = citing.filter(p => p.content.format !== 'api-reference').sort((a, b) => cmp(heading(a), heading(b)));
  const api = citing.filter(p => p.content.format === 'api-reference').sort((a, b) => cmp(String(a.content.name), String(b.content.name)));
  const items = [
    ...docs.map(p => '- [' + text(heading(p)) + '](' + p.route.path + ')'),
    ...api.map(p => '- [' + text(shortName(p)) + '](' + p.route.path + ') (' + (kindOf(p) ?? 'class') + ' ' + code(String(p.content.name)) + ')'),
  ];
  return '## Referenced by\n\n' + items.join('\n');
}
