// Home page highlights projected from admitted knowledge pages only.
// Every value comes from a source document, a declaration or its phpDoc; the
// curated lists below only choose which admitted items to show first.

const PREFERRED_API = [
  'KaririCode\\Framework\\Application\\Application',
  'KaririCode\\Contract\\DI\\BindableContainer',
  'KaririCode\\Parser\\Contract\\Parser',
  'KaririCode\\Framework\\Http\\HttpKernel',
  'KaririCode\\Contract\\Resilience\\CircuitBreaker',
  'KaririCode\\Contract\\Context\\ContextStorage',
];
const PRIMARY_API = {
  'kariricode/contract': 'KaririCode\\Contract\\DI\\BindableContainer',
  'kariricode/devkit': 'KaririCode\\Devkit\\Core\\Devkit',
  'kariricode/framework': 'KaririCode\\Framework\\Application\\Application',
  'kariricode/parser': 'KaririCode\\Parser\\Contract\\Parser',
  'kariricode/processor-pipeline': 'KaririCode\\ProcessorPipeline\\ProcessorBuilder',
};
const PREFERRED_GUIDES = [
  ['kariricode/framework', 'README.md'],
  ['kariricode/devkit', 'docs/ADOPTION.md'],
  ['kariricode/processor-pipeline', 'README.md'],
];
const BOILERPLATE = new Set(['contents', 'table of contents', 'features', 'requirements', 'installation', 'development', 'documentation', 'security', 'contributing', 'changelog', 'license', 'overview', 'conformance', 'ecosystem', 'errors', 'upgrading', 'metrics', 'architecture', 'verification']);

const list = value => Array.isArray(value) ? value : [];
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;

/** Markdown inline syntax to plain text. */
export function plain(value) {
  return String(value ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, '$1$2')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First sentence of a text, without cutting inside abbreviations such as "e.g.". */
export function firstSentence(text, max = 240) {
  const value = plain(text);
  let sentence = value;
  for (const match of value.matchAll(/[.!?](?=\s+\S)/g)) {
    const before = value.slice(0, match.index + 1);
    if (/(?:\b(?:e\.g|i\.e|etc|vs|cf|approx|no|fig)|\b[A-Z])\.$/i.test(before)) continue;
    sentence = before;
    break;
  }
  if (sentence.length <= max) return sentence;
  const cut = sentence.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[,;:]$/, '') + '…';
}

/** Lines of a markdown text outside code fences, with fence blocks reported separately. */
function scan(text) {
  const lines = String(text ?? '').split('\n');
  const out = [];
  let fence = null;
  for (const line of lines) {
    const marker = /^\s*(```+|~~~+)\s*([\w+-]*)/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence.marker[0] && marker[1].length >= fence.marker.length && !marker[2]) { out.push({ type: 'code', lang: fence.lang, code: fence.lines.join('\n') }); fence = null; }
      else fence.lines.push(line);
      continue;
    }
    if (marker) { fence = { marker: marker[1], lang: marker[2].toLowerCase(), lines: [] }; continue; }
    out.push({ type: 'line', text: line });
  }
  return out;
}

/** Split markdown into heading sections; code blocks never produce headings. */
export function sections(text) {
  const result = [{ level: 0, title: null, items: [] }];
  for (const item of scan(text)) {
    const heading = item.type === 'line' ? /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(item.text) : null;
    if (heading) result.push({ level: heading[1].length, title: plain(heading[2]), items: [] });
    else result[result.length - 1].items.push(item);
  }
  return result;
}

/** First prose paragraph of a list of scanned items. */
function paragraph(items) {
  const buffer = [];
  for (const item of items) {
    if (item.type === 'code') { if (buffer.length) break; continue; }
    const line = item.text.trim();
    if (!line) { if (buffer.length) break; continue; }
    if (/^(#|!\[|\[!\[|\||>|<|[-*+]\s|\d+\.\s|---|===)/.test(line)) { if (buffer.length) break; continue; }
    // Navigation lines made only of links (breadcrumbs, "Handbook") are not prose.
    if (!line.replace(/\[[^\]]*\]\([^)]*\)/g, '').replace(/[\s|·•›>/,-]/g, '')) { if (buffer.length) break; continue; }
    buffer.push(line);
  }
  return buffer.join(' ');
}

export function markdownTitle(text) {
  const first = sections(text).find(s => s.level === 1);
  return first ? first.title : null;
}

/** First prose paragraph outside boilerplate sections, as plain text, or null. */
export function markdownParagraph(text) {
  for (const section of sections(text)) {
    if (section.level > 1 && BOILERPLATE.has(String(section.title).toLowerCase())) continue;
    const value = paragraph(section.items);
    if (value) return plain(value);
  }
  return null;
}

export function markdownSummary(text) {
  const value = markdownParagraph(text);
  return value ? firstSentence(value) : null;
}

function section(text, name) {
  const wanted = name.toLowerCase();
  return sections(text).find(s => s.level === 2 && String(s.title).toLowerCase() === wanted) ?? null;
}

const SHELL = ['bash', 'sh', 'shell', 'console', ''];
function codeBlock(found, test = () => true) {
  return found?.items.find(item => item.type === 'code' && SHELL.includes(item.lang) && test(item.code))?.code.trim() ?? null;
}

/** Prose directly before (step -1) or after (step 1) an item, up to a blank line. */
function adjacentProse(items, from, step) {
  const lines = [];
  for (let i = from; i >= 0 && i < items.length; i += step) {
    const item = items[i];
    if (item.type === 'code') break;
    const line = item.text.trim();
    if (!line) { if (lines.length) break; continue; }
    if (/^(#|!\[|\||>|<|---|===|[-*+]\s|\d+\.\s)/.test(line)) break;
    lines.push(line);
  }
  return (step < 0 ? lines.reverse() : lines).join(' ');
}

export function commentLines(text, width = 66) {
  const lines = [];
  let line = '';
  for (const word of plain(text).split(/\s+/).filter(Boolean)) {
    if (line && (line + ' ' + word).length > width) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines.map(l => '# ' + l).join('\n');
}

/** A shell block with the README sentences around it as comments: the sentence that
    introduces it (ending in a colon) and the paragraph that directly follows it. */
function annotatedBlock(found, test) {
  const items = found?.items ?? [];
  const index = items.findIndex(item => item.type === 'code' && SHELL.includes(item.lang) && test(item.code));
  if (index < 0) return null;
  const before = adjacentProse(items, index - 1, -1);
  const after = adjacentProse(items, index + 1, 1);
  return [/:$/.test(before) ? commentLines(before) : '', items[index].code.trim(), after ? commentLines(after) : ''].filter(Boolean).join('\n\n');
}

export function readingMinutes(text) {
  const words = (String(text ?? '').match(/[\p{L}\p{N}_]+/gu) ?? []).length;
  return Math.max(1, Math.round(words / 200));
}

/** PHPDoc inline tags as the text they stand for: {@see Foo::bar()} is Foo::bar(), {@link URL label} is label. */
export function inlineTags(text) {
  return String(text ?? '').replace(/\{@inheritdoc\}/gi, '').replace(/\{@(?:see|link)\s+([^\s}]+)(?:\s+([^}]*?))?\s*\}/g, (m, target, label) => label?.trim() || target.replace(/^\\/, ''));
}

/** phpDoc lines without the comment frame. */
export function docLines(doc) {
  return String(doc ?? '').split('\n').map(line => line.replace(/^\s*\/\*\*\s?/, '').replace(/^\s*\*\/\s*$/, '').replace(/^\s*\*\s?/, '').replace(/\s+$/, ''));
}

export function docSummary(doc) {
  const buffer = [];
  for (const line of docLines(doc)) {
    if (!line.trim()) { if (buffer.length) break; continue; }
    if (line.trim().startsWith('@')) break;
    buffer.push(line.trim());
  }
  return buffer.length ? firstSentence(inlineTags(buffer.join(' '))) : null;
}

/** The indented block after "Example:" in a phpDoc, or null. */
export function docExample(doc) {
  const lines = docLines(doc);
  const start = lines.findIndex(line => /^(Example|Examples|Usage):\s*$/.test(line.trim()));
  if (start < 0) return null;
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.trim()) { block.push(''); continue; }
    if (!line.startsWith('    ')) break;
    block.push(line.slice(4));
  }
  const code = block.join('\n').replace(/^\n+|\n+$/g, '');
  return code || null;
}

function apiHighlight(page) {
  const content = page.content;
  const example = docExample(content.phpDoc);
  if (!example) return null;
  const methods = list(content.methods);
  const names = new Set(methods.map(m => m.name));
  const used = [...example.matchAll(/(?:->|::)(\w+)\s*\(/g)].map(m => m[1]).find(name => names.has(name));
  const short = String(content.name).split('\\').pop();
  return {
    package: page.route.package,
    version: page.route.version,
    name: content.name,
    short,
    member: used ?? methods.find(m => m.name !== '__construct')?.name ?? null,
    kind: content.kind ?? 'class',
    summary: docSummary(content.phpDoc),
    example,
    signatures: methods.slice(0, 8).map(m => String(m.signature ?? '').trim()).filter(Boolean),
    source: page.route.source ?? null,
    line: page.route.line ?? null,
    route: page.route.path,
  };
}

function selectApi(pages, limit = 3) {
  const candidates = pages.filter(p => p.content?.format === 'api-reference').map(apiHighlight).filter(Boolean);
  const byName = new Map(candidates.map(c => [c.name, c]));
  const chosen = [];
  const take = c => { if (c && !chosen.includes(c) && chosen.length < limit) chosen.push(c); };
  for (const name of PREFERRED_API) { const c = byName.get(name); if (c && !chosen.some(x => x.package === c.package)) take(c); }
  for (const name of PREFERRED_API) take(byName.get(name));
  candidates.sort((a, b) => cmp(a.package, b.package) || cmp(a.name, b.name));
  for (const c of candidates) if (!chosen.some(x => x.package === c.package)) take(c);
  for (const c of candidates) take(c);
  return chosen;
}

function guide(page) {
  const text = page.content.text;
  const headings = sections(text).filter(s => (s.level === 2 || s.level === 3) && !BOILERPLATE.has(String(s.title).toLowerCase())).map(s => s.title).slice(0, 3);
  return {
    package: page.route.package,
    version: page.route.version,
    title: markdownTitle(text) ?? page.route.source,
    summary: markdownSummary(text),
    headings,
    minutes: readingMinutes(text),
    kind: page.route.kind,
    source: page.route.source,
    route: page.route.path,
  };
}

function selectGuides(markdown, limit = 3) {
  const chosen = [];
  const add = page => { if (page && !chosen.includes(page) && chosen.length < limit) chosen.push(page); };
  for (const [pkg, source] of PREFERRED_GUIDES) add(markdown.find(p => p.route.package === pkg && p.route.source === source));
  const rest = [...markdown].sort((a, b) => cmp(a.route.package, b.route.package) || cmp(a.route.source ?? '', b.route.source ?? ''));
  for (const p of rest) if (p.route.source === 'README.md' && !chosen.some(c => c.route.package === p.route.package)) add(p);
  for (const p of rest) if (p.route.kind !== 'decision' && p.route.kind !== 'translation') add(p);
  return chosen.map(guide);
}

/** Status, date and component line of an ADR header (between the title and the first section). */
export function decisionMeta(text) {
  const head = sections(text).filter(s => s.level <= 1).flatMap(s => s.items).filter(i => i.type === 'line').map(i => i.text.replace(/\*/g, ''));
  const meta = {};
  for (const line of head) {
    const m = /^\s*[-+]?\s*(Status|Date|Data|Component|Componente)\s*:\s*(.+?)\s*$/i.exec(line);
    if (m && !meta[m[1].toLowerCase()]) meta[m[1].toLowerCase()] = m[2];
  }
  const date = /\b(\d{4}-\d{2}-\d{2})\b/.exec(meta.date ?? meta.data ?? '')?.[1] ?? null;
  const status = meta.status ? plain(meta.status).split(/[;—(]| - /)[0].trim() || null : null;
  const version = /kariricode\/[\w.-]+\s+v?(\d+\.\d+(?:\.(?:\d+|x))?)/i.exec(meta.component ?? meta.componente ?? '')?.[1] ?? null;
  return { date, status, version };
}

function decision(page) {
  const text = page.content.text;
  const meta = decisionMeta(text);
  if (!meta.date) return null;
  const all = sections(text);
  const part = name => { const s = all.find(x => x.level === 2 && String(x.title).toLowerCase().startsWith(name)); const p = s ? paragraph(s.items) : ''; return p ? firstSentence(p, 200) : null; };
  const items = [['Context', part('context')], ['Decision', part('decision')], ['Consequences', part('consequences')]].filter(([, value]) => value).map(([label, value]) => ({ label, text: value }));
  return { package: page.route.package, version: meta.version, title: markdownTitle(text) ?? page.route.source, date: meta.date, status: meta.status, summary: items[0]?.text ?? markdownSummary(text), items, route: page.route.path };
}

function selectDecisions(markdown, limit = 4) {
  return markdown.filter(p => p.route.kind === 'decision').map(decision).filter(Boolean)
    .sort((a, b) => cmp(b.date, a.date) || cmp(a.package, b.package) || cmp(a.title, b.title)).slice(0, limit);
}

function install(markdown) {
  const readme = pkg => markdown.find(p => p.route.package === pkg && p.route.source === 'README.md')?.content.text ?? null;
  const framework = readme('kariricode/framework');
  const devkit = readme('kariricode/devkit');
  const tabs = [];
  const composer = annotatedBlock(section(framework, 'Installation'), code => /composer\s+require/.test(code));
  if (composer) tabs.push({ id: 'composer', label: 'Composer', code: composer, package: 'kariricode/framework', section: 'Installation' });
  const docker = annotatedBlock(section(devkit, 'Usage'), code => /\bkcode\s+(up|--docker)\b/.test(code));
  if (docker) tabs.push({ id: 'docker', label: 'Docker', code: docker, package: 'kariricode/devkit', section: 'Usage' });
  const phar = annotatedBlock(section(devkit, 'Installation'), code => /kcode\.phar/.test(code));
  if (phar) tabs.push({ id: 'phar', label: 'DevKit Phar', code: phar, package: 'kariricode/devkit', section: 'Installation' });
  if (!tabs.length) return null;
  const requirements = [section(framework, 'Requirements'), section(devkit, 'Requirements')].filter(Boolean).flatMap(s => s.items).filter(i => i.type === 'line').map(i => i.text).join('\n');
  const php = /PHP\s*(?:\^|>=\s*)?(\d+\.\d+)/.exec(requirements)?.[1] ?? null;
  const composerVersion = /Composer\s+(\d+(?:\.(?:\d+|x))?)/.exec(requirements)?.[1] ?? null;
  const licenseText = section(framework, 'License')?.items.filter(i => i.type === 'line').map(i => i.text).join(' ') ?? '';
  const license = /\b(MIT|Apache-2\.0|BSD-3-Clause|GPL-3\.0)\b/.exec(licenseText)?.[1] ?? null;
  return { php, composer: composerVersion, license, tabs };
}

/** Namespace shared by a component's declarations, and its primary declaration. */
export function componentIndex(pkg, apiPages, architecture) {
  const names = apiPages.map(p => String(p.content.name));
  let common = null;
  for (const parts of names.map(n => n.split('\\').slice(0, -1))) {
    if (!common) { common = parts; continue; }
    let i = 0;
    while (i < common.length && i < parts.length && common[i] === parts[i]) i++;
    common = common.slice(0, i);
  }
  const incoming = new Map(list(architecture?.nodes).map(n => [n.name, n.incoming ?? 0]));
  const ranked = [...names].sort((a, b) => (incoming.get(b) ?? 0) - (incoming.get(a) ?? 0) || cmp(a, b));
  const primary = names.includes(PRIMARY_API[pkg]) ? PRIMARY_API[pkg] : ranked[0] ?? null;
  return { namespace: common && common.length ? common.join('\\') : null, primaryApi: primary, primaryApiRoute: primary ? apiPages.find(p => p.content.name === primary)?.route.path ?? null : null };
}

export function projectHighlights(pages) {
  const markdown = pages.filter(p => p.content?.format === 'markdown' && typeof p.content.text === 'string' && p.route.locale !== 'pt-BR');
  return { api: selectApi(pages), guides: selectGuides(markdown), decisions: selectDecisions(markdown), install: install(markdown) };
}
