// PHPDoc to Markdown, for the API reference pages.
//
// A docblock has a description, read as CommonMark (phpDocumentor reads it
// that way), and tags. The description keeps what its author wrote; the
// rewrites below only make it render as written:
//   - an indented code block, or a fence without a language, becomes a fence
//     with one, so the portal highlights it (PHP unless the code says
//     otherwise);
//   - "1. Overview" underlined with "=" stays a heading instead of turning
//     into a list item, and headings move under the heading of the place
//     they are shown in;
//   - a "Contents" section is dropped: the page has its own table of contents;
//   - a block of aligned terms and definitions ("Stage    One position…")
//     becomes a list;
//   - {@see X} and {@link X} become links, or code when X is not published,
//     and ADR-NNN and SPEC-NNN become links to the component's records.
// The labelled paragraphs that §17 of the KaririCode Specification asks for
// (Preconditions, Thread-safety, Side effects, Example, References) and the
// tags (@param, @return, @throws, @template, @see, @since, @api…) come back
// apart, so a page can show them as a contract, an example and lists.
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTable } from 'micromark-extension-gfm-table';

const FENCE = /^(\s*)(`{3,}|~{3,})\s*([^`\s]*)/;
const TAG = /^@([A-Za-z][\w-]*)(?:[ \t]+(.*))?$/;
const LABEL = /^(Preconditions|Postconditions|Invariants|Thread[- ]safety|Side[- ]effects|Complexity|Errors|Examples?|Usage|References):(?:[ \t]+(.*))?$/;
const LABEL_NAMES = { 'thread safety': 'Thread-safety', 'thread-safety': 'Thread-safety', 'side effects': 'Side effects', 'side-effects': 'Side effects', example: 'Example', examples: 'Example', usage: 'Example' };
/** Box drawing and arrows: a diagram, not code. */
const DIAGRAM = /[─━│┃┌┐└┘├┤┬┴┼═║╔╗╚╝▶◀►◄▲▼→←↑↓↔⇒⇐]/;
/** Words that read as code in an inline example (PHP keywords and types). */
const KEYWORDS = new Set('abstract and array as bool break callable case catch class clone const continue declare default do echo else elseif empty enum extends false final finally float fn for foreach function global goto if implements include instanceof insteadof int interface isset iterable list match mixed namespace never new null object or parent print private protected public readonly require return self static string switch throw trait true try unset use var void while xor yield'.split(' '));
/** Tags with no meaning for a reader of the API reference. */
const SILENT = new Set(['author', 'copyright', 'license', 'package', 'subpackage', 'version', 'filesource', 'codecoverageignore', 'psalm-suppress', 'phpstan-ignore', 'phpstan-ignore-line', 'phpstan-ignore-next-line', 'inheritdoc']);
const TYPE_TAGS = new Set(['extends', 'implements', 'use', 'mixin', 'template-extends', 'template-implements', 'template-use', 'phpstan-extends', 'phpstan-implements', 'phpstan-use', 'psalm-extends', 'psalm-implements', 'phpstan-type', 'psalm-type', 'phpstan-import-type', 'psalm-import-type', 'method', 'property', 'property-read', 'property-write', 'phpstan-assert', 'phpstan-assert-if-true', 'phpstan-assert-if-false', 'psalm-assert', 'psalm-assert-if-true', 'psalm-assert-if-false', 'phpstan-self-out', 'phpstan-this-out']);

const parse = text => fromMarkdown(text, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });

/** A fenced code block whose fence is longer than any backtick run inside. */
export function fence(code, language = '') {
  const body = String(code ?? '').replace(/\s+$/, '');
  const length = Math.max(3, ...Array.from(body.matchAll(/`+/g), m => m[0].length + 1));
  return '`'.repeat(length) + (language ?? '') + '\n' + body + '\n' + '`'.repeat(length);
}

function closes(line, open) {
  const m = /^\s*(`{3,}|~{3,})\s*$/.exec(line);
  return !!m && m[1][0] === open[0] && m[1].length >= open.length;
}

/** For each line, whether it belongs to a fenced block (fences included). */
function fenced(lines) {
  const states = [];
  let open = null;
  for (const line of lines) {
    if (open) { states.push(true); if (closes(line, open)) open = null; continue; }
    const m = FENCE.exec(line);
    if (m) open = m[2];
    states.push(!!m);
  }
  return states;
}

/** The lines of a PHPDoc comment, without the comment frame. */
export function commentLines(doc) {
  let source = String(doc ?? '').replace(/\r\n?/g, '\n').trim();
  if (!source) return [];
  if (source.startsWith('/**')) source = source.slice(3);
  else if (source.startsWith('/*')) source = source.slice(2);
  source = source.replace(/\*\/$/, '');
  const lines = source.split('\n').map((line, index) => (index === 0 ? line.replace(/^ /, '') : line.replace(/^\s*\*(?:\s|$)/, '')).replace(/\s+$/, ''));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  return lines;
}

/** The language of a code block: what the code says, else the fallback. */
export function inferLanguage(code, fallback = null) {
  const text = String(code ?? '').trim();
  const first = text.split('\n')[0];
  if (/^<\?php\b/.test(text)) return 'php';
  if (DIAGRAM.test(text)) return fallback === null ? null : 'text';
  if (/^(?:\$ )?(?:kcode|composer|git|docker|npm|npx|curl|make|vendor\/bin\/[\w.-]+)(?:\s|$)/.test(first) || /^(?:\$ )?php\s+-/.test(first)) return 'bash';
  if (/^<(?:[a-zA-Z][\w-]*|!--)[\s/>]/.test(text)) return 'html';
  if (/^[[{]/.test(text)) { try { JSON.parse(text); return 'json'; } catch { /* not JSON */ } }
  return fallback;
}

/** Whether an unlabelled block of a Markdown document is PHP. */
export function looksLikePhp(code) {
  const text = String(code ?? '').trim();
  if (/^<\?php\b/.test(text)) return true;
  if (DIAGRAM.test(text) || /<[a-z][\w-]*>/.test(text)) return false;
  return /\$[A-Za-z_]\w*|::|->|\bfunction\s+\w+\s*\(|\bnew\s+\\?[A-Z]|\b(?:namespace|use)\s+\\?[A-Z][\w\\]*\s*;/.test(text);
}

/** A Markdown document with its unlabelled fences of PHP code labelled `php`, so they are highlighted. */
export function labelFences(markdown) {
  const lines = String(markdown ?? '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = FENCE.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && !closes(lines[end], m[2])) end++;
    if (!m[3] && !lines[i].slice(m[1].length + m[2].length).trim() && looksLikePhp(lines.slice(i + 1, end).join('\n'))) lines[i] = m[1] + m[2] + 'php';
    i = end;
  }
  return lines.join('\n');
}

/** The description lines and the tags (`{ name, raw }`) of a comment. */
export function splitDocblock(lines) {
  const inFence = fenced(lines);
  const at = lines.findIndex((line, i) => !inFence[i] && TAG.test(line));
  if (at < 0) return { description: lines, tags: [] };
  const tags = [];
  for (const line of lines.slice(at)) {
    const m = TAG.exec(line);
    if (m) tags.push({ name: m[1].toLowerCase(), raw: m[2] ?? '' });
    else tags.at(-1).raw += '\n' + line;
  }
  return { description: lines.slice(0, at), tags: tags.map(t => ({ name: t.name, raw: t.raw.replace(/\s+$/, '') })) };
}

/**
 * The labelled paragraphs ("Preconditions: …") and the rest of the text. A
 * label opens a line that starts a sentence; its paragraph runs to the next
 * label or to a blank line, unless the next block is indented code or a fence.
 */
export function extractSections(lines) {
  const inFence = fenced(lines);
  const text = [];
  const sections = [];
  let current = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const starts = i === 0 || !lines[i - 1].trim() || /[.;:!?)\]}>`'"]$/.test(lines[i - 1]);
    const label = !inFence[i] && starts ? LABEL.exec(line) : null;
    if (label) {
      current = { label: LABEL_NAMES[label[1].toLowerCase()] ?? label[1], lines: label[2] ? [label[2]] : [] };
      sections.push(current);
      continue;
    }
    if (current && !inFence[i] && !line.trim()) {
      const next = lines.slice(i + 1).find(l => l.trim());
      if (next === undefined || !(/^\s{4}/.test(next) || FENCE.test(next))) current = null;
    }
    (current ? current.lines : text).push(line);
  }
  for (const section of sections) {
    while (section.lines.length && !section.lines.at(-1).trim()) section.lines.pop();
  }
  return { text, sections };
}

/** Reads a type expression: brackets may hold spaces, `|` may be spaced. */
function readType(text) {
  const s = String(text).replace(/^\s+/, '');
  let depth = 0;
  let i = 0;
  for (; i < s.length; i++) {
    const c = s[i];
    if ('<({['.includes(c)) depth++;
    else if ('>)}]'.includes(c)) { if (depth > 0) depth--; }
    else if (depth === 0 && /\s/.test(c)) {
      const union = /^\s*\|\s*/.exec(s.slice(i));
      if (union && i > 0) { i += union[0].length - 1; continue; }
      break;
    }
  }
  return [s.slice(0, i), s.slice(i)];
}

const compactType = type => String(type).replace(/\s+/g, ' ').replace(/([<({[])\s+/g, '$1').replace(/\s+([>)}\]])/g, '$1').replace(/\s*\|\s*/g, '|').replace(/,(?=\S)/g, ', ').trim();
const oneLine = text => String(text ?? '').replace(/\s+/g, ' ').trim();

/** One tag, read by kind. */
export function parseTag({ name, raw }) {
  switch (name) {
    case 'param': case 'phpstan-param': case 'psalm-param': {
      const [first, rest] = readType(raw);
      if (/^&?(?:\.\.\.)?\$/.test(first)) return { name: 'param', variable: first, type: null, description: oneLine(rest) };
      const m = /^\s*(&?\s*(?:\.\.\.)?\s*\$[A-Za-z_]\w*)([\s\S]*)$/.exec(rest);
      return { name: 'param', type: compactType(first), variable: m ? m[1].replace(/\s+/g, '') : null, description: oneLine(m ? m[2] : rest) };
    }
    case 'return': case 'returns': case 'phpstan-return': case 'psalm-return': {
      const [type, rest] = readType(raw);
      return { name: 'return', type: compactType(type), description: oneLine(rest) };
    }
    case 'throws': case 'throw': {
      const [type, rest] = readType(raw);
      return { name: 'throws', type: compactType(type), description: oneLine(rest) };
    }
    case 'var': {
      const [type, rest] = readType(raw);
      const m = /^\s*(\$[A-Za-z_]\w*)?([\s\S]*)$/.exec(rest);
      return { name: 'var', type: compactType(type), variable: m[1] ?? null, description: oneLine(m[2]) };
    }
    case 'template': case 'template-covariant': case 'template-contravariant': case 'phpstan-template': case 'psalm-template': {
      const m = /^(\w+)(?:\s+(?:of|as)\s+([\s\S]+))?$/.exec(oneLine(raw));
      if (!m) return { name: 'template', parameter: oneLine(raw), bound: null, description: '' };
      const [bound, rest] = m[2] ? readType(m[2]) : [null, ''];
      return { name: 'template', parameter: m[1], bound: bound ? compactType(bound) : null, variance: name.endsWith('covariant') ? name.replace('template-', '') : null, description: oneLine(rest) };
    }
    case 'see': case 'link': case 'uses': {
      const m = /^(\S+)\s*([\s\S]*)$/.exec(oneLine(raw));
      return { name, target: m?.[1] ?? '', description: m?.[2] ?? '' };
    }
    case 'since': {
      const m = /^(\S+)\s*([\s\S]*)$/.exec(oneLine(raw));
      return { name, version: m?.[1] ?? '', description: m?.[2] ?? '' };
    }
    case 'deprecated': {
      const m = /^(\d[\w.-]*)?\s*([\s\S]*)$/.exec(oneLine(raw));
      return { name, version: m?.[1] ?? null, description: m?.[2] ?? '' };
    }
    default:
      return { name, value: oneLine(raw) };
  }
}

/** Splits a docblock into description, labelled sections and tags. */
export function parseDocblock(doc) {
  const { description, tags } = splitDocblock(commentLines(doc));
  const { text, sections } = extractSections(description);
  const parsed = tags.map(parseTag);
  const flag = (...names) => parsed.find(t => names.includes(t.name)) ?? null;
  return {
    text: text.join('\n').replace(/^\n+|\s+$/g, ''),
    sections,
    params: parsed.filter(t => t.name === 'param'),
    returns: parsed.find(t => t.name === 'return') ?? null,
    throws: parsed.filter(t => t.name === 'throws'),
    vars: parsed.filter(t => t.name === 'var'),
    templates: parsed.filter(t => t.name === 'template'),
    see: parsed.filter(t => t.name === 'see' || t.name === 'link'),
    since: flag('since'),
    deprecated: flag('deprecated'),
    api: flag('api'),
    experimental: flag('experimental'),
    internal: flag('internal'),
    category: flag('category'),
    impure: flag('phpstan-impure', 'psalm-impure'),
    pure: flag('phpstan-pure', 'psalm-pure', 'pure'),
    types: tags.filter(t => TYPE_TAGS.has(t.name)).map(t => '@' + t.name + ' ' + compactType(t.raw)),
    other: tags.filter(t => !SILENT.has(t.name) && !TYPE_TAGS.has(t.name) && !['param', 'phpstan-param', 'psalm-param', 'return', 'returns', 'phpstan-return', 'psalm-return', 'throws', 'throw', 'var', 'template', 'template-covariant', 'template-contravariant', 'phpstan-template', 'psalm-template', 'see', 'link', 'uses', 'since', 'deprecated', 'api', 'experimental', 'internal', 'category', 'phpstan-impure', 'psalm-impure', 'phpstan-pure', 'psalm-pure', 'pure'].includes(t.name))
      .map(t => '@' + t.name + (t.raw ? ' ' + oneLine(t.raw) : '')),
  };
}

/** "1. Overview" underlined with "=" or "-": an ATX heading, so it does not read as a list item. */
function setextToAtx(lines) {
  const inFence = fenced(lines);
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    const underline = next !== undefined && !inFence[i + 1] && /^ {0,3}(=+|-+)\s*$/.exec(next);
    if (underline && !inFence[i] && line.trim() && !/^\s{4}/.test(line) && (i === 0 || !lines[i - 1].trim())
      && (underline[1][0] === '=' || !/^\s*[-*+]\s/.test(line)) && !/^\s*\|/.test(line)) {
      out.push((underline[1][0] === '=' ? '# ' : '## ') + line.trim());
      i++;
      continue;
    }
    out.push(line);
  }
  return out;
}

/** Aligned "Term    Definition" lines, with continuations aligned too, as a list; null otherwise. */
function definitionList(raw) {
  const TERM = /^(\S(?:.{0,38}?\S)?) {2,}(\S.*)$/;
  const lines = raw.split('\n');
  const items = [];
  let column = null;
  for (const line of lines) {
    const m = /^\S/.test(line) ? TERM.exec(line) : null;
    if (m) {
      const at = line.length - m[2].length;
      if (column !== null && at !== column) return null;
      column = at;
      items.push({ term: m[1], text: [m[2]] });
    } else if (items.length && /^\s+\S/.test(line) && Math.abs(line.search(/\S/) - column) <= 1) {
      items.at(-1).text.push(line.trim());
    } else return null;
  }
  if (items.length < 2 && !(items.length === 1 && lines.length > 1)) return null;
  return items.map(i => '- **' + i.term + '**: ' + i.text.join(' ')).join('\n');
}

const plainHeading = node => (node.children ?? []).map(c => c.value ?? plainHeading(c)).join('').trim();

/**
 * Rewrites a description (Markdown) for a page: headings start at `base`,
 * code gets a language (`language` when the code does not say), a "Contents"
 * section goes, aligned definitions become lists.
 */
export function rewriteDescription(markdown, { base = 2, language = 'php' } = {}) {
  const text = setextToAtx(String(markdown ?? '').split('\n')).join('\n');
  if (!text.trim()) return '';
  const tree = parse(text);
  const headings = [];
  const codes = [];
  (function walk(node) {
    for (const child of node.children ?? []) {
      if (child.type === 'heading') headings.push(child);
      else if (child.type === 'code') codes.push(child);
      else walk(child);
    }
  })(tree);
  const removed = [];
  for (const h of headings) {
    if (!/^(?:table of )?contents$|^toc$/i.test(plainHeading(h))) continue;
    const end = headings.find(o => o.position.start.offset > h.position.start.offset && o.depth <= h.depth);
    removed.push([h.position.start.offset, end ? end.position.start.offset : text.length]);
  }
  const gone = node => removed.some(([s, e]) => node.position.start.offset >= s && node.position.end.offset <= e);
  const edits = removed.map(([start, end]) => ({ start, end, value: '' }));
  const kept = headings.filter(h => !gone(h));
  const top = Math.min(...kept.map(h => h.depth));
  for (const h of kept) {
    const depth = Math.min(6, base + h.depth - top);
    const content = h.children.length ? text.slice(h.children[0].position.start.offset, h.children.at(-1).position.end.offset) : '';
    edits.push({ start: h.position.start.offset, end: h.position.end.offset, value: '#'.repeat(depth) + ' ' + content.replace(/\s*\n\s*/g, ' ') });
  }
  for (const c of codes) {
    if (gone(c)) continue;
    const raw = text.slice(c.position.start.offset, c.position.end.offset);
    if (/^\s*(`{3,}|~{3,})/.test(raw) && c.lang) continue;
    const indent = ' '.repeat(c.position.start.column - 1);
    edits.push({ start: c.position.start.offset, end: c.position.end.offset, value: fence(c.value, inferLanguage(c.value, language)).split('\n').join('\n' + indent) });
  }
  for (const p of tree.children) {
    if (p.type !== 'paragraph' || gone(p)) continue;
    const list = definitionList(text.slice(p.position.start.offset, p.position.end.offset));
    if (list) edits.push({ start: p.position.start.offset, end: p.position.end.offset, value: list });
  }
  edits.sort((a, b) => b.start - a.start);
  let out = text;
  for (const edit of edits) out = out.slice(0, edit.start) + edit.value + out.slice(edit.end);
  return out.replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, '');
}

/** Applies `fn` to the prose of Markdown: not to fences, code spans or links. */
export function mapProse(markdown, fn) {
  const lines = String(markdown ?? '').split('\n');
  const out = [];
  let buffer = [];
  let open = null;
  const flush = () => {
    if (!buffer.length) return;
    const text = buffer.join('\n');
    let result = '';
    let last = 0;
    for (const m of text.matchAll(/(`+)(?:[\s\S]*?[^`])?\1(?!`)|\[[^\]\n]*\]\([^)\s]*\)/g)) {
      result += fn(text.slice(last, m.index)) + m[0];
      last = m.index + m[0].length;
    }
    out.push(result + fn(text.slice(last)));
    buffer = [];
  };
  for (const line of lines) {
    if (open) { out.push(line); if (closes(line, open)) open = null; continue; }
    const m = FENCE.exec(line);
    if (m) { flush(); open = m[2]; out.push(line); continue; }
    buffer.push(line);
  }
  flush();
  return out.join('\n');
}

const shown = target => String(target).replace(/^\\/, '');

/**
 * Links in prose: {@see X} and {@link X} through `resolve(target)`, then
 * ADR-NNN and SPEC-NNN through `record(kind, number)`; both return a URL or null.
 */
export function linkProse(markdown, { resolve = () => null, record = () => null } = {}) {
  const tagged = mapProse(markdown, prose => prose
    .replace(/\{@inheritdoc\}/gi, '')
    .replace(/\{@(?:see|link)\s+([^\s}]+)(?:\s+([^}]*?))?\s*\}/g, (m, target, label) => {
      const url = /^https:\/\/\S+$/.test(target) ? target : resolve(target);
      const text = label?.trim() ? label.trim() : '`' + shown(target) + '`';
      if (url) return '[' + text + '](' + url + ')';
      return label?.trim() ? label.trim() + ' (`' + shown(target) + '`)' : text;
    }));
  return mapProse(tagged, prose => prose.replace(/(?<![\w/[#-])(ADR|SPEC)-(\d{1,4})(?![\w\]-])/g, (m, kind, number) => {
    const url = record(kind, Number(number));
    return url ? '[' + m + '](' + url + ')' : m;
  }));
}

/** Where English starts in an inline example: two plain words outside brackets and quotes, or -1. */
function proseStart(text) {
  let masked = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { masked += c === quote ? c : '_'; if (c === quote) quote = null; continue; }
    if ((c === '\'' || c === '"') && !/[\p{L}\p{N}]/u.test(text[i - 1] ?? '')) { quote = c; masked += c; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth = Math.max(0, depth - 1);
    masked += depth && /\s/.test(c) ? '_' : c;
  }
  const words = [...masked.matchAll(/\S+/g)];
  const plain = word => /^[a-z][a-z'-]*[,;:]?$/.test(word) && !KEYWORDS.has(word.replace(/[,;:]$/, ''));
  for (let k = 0; k + 1 < words.length; k++) if (plain(words[k][0]) && plain(words[k + 1][0])) return words[k].index;
  return -1;
}

const CODE_MARK = /::|->|\$[A-Za-z_]|\(|=|\[/;
/** Sentence case, unless the text opens with code ("register() binds…" stays as written). */
export const capitalize = text => /^[a-z]+(?:-[a-z]+)*(?=[\s.,;:!?]|$)/.test(text) ? text.charAt(0).toUpperCase() + text.slice(1) : text;

/**
 * An example written on the label's line: code becomes a fence, code
 * followed by an explanation becomes code then text, and prose stays prose.
 */
export function inlineExample(text, language = 'php') {
  const value = oneLine(text);
  if (!value) return '';
  const span = /^`([^`]+)`\s*[;,.:]?\s*(.*)$/.exec(value);
  if (span && !span[2].includes('`')) return fence(span[1], inferLanguage(span[1], language)) + (span[2] ? '\n\n' + capitalize(span[2]) : '');
  if (value.includes('`')) return value;
  const body = value.replace(/\.$/, '');
  const at = proseStart(body);
  if (at < 0 && CODE_MARK.test(body)) return fence(body, inferLanguage(body, language));
  if (at > 0 && CODE_MARK.test(body.slice(0, at))) return '`' + body.slice(0, at).trim() + '` ' + body.slice(at).trim() + '.';
  return capitalize(value);
}

/** The Markdown of an "Example:" section (its lines without the label). */
export function exampleMarkdown(lines, options = {}) {
  const blank = lines.findIndex(l => !l.trim());
  const head = (blank < 0 ? lines : lines.slice(0, blank));
  const inline = head.length && !/^\s{4}/.test(head[0]) && !FENCE.test(head[0]) ? head : [];
  const rest = lines.slice(inline.length);
  const parts = [];
  if (inline.length) parts.push(inlineExample(inline.join(' '), options.language));
  if (rest.some(l => l.trim())) parts.push(rewriteDescription(rest.join('\n'), options));
  return parts.filter(Boolean).join('\n\n');
}

/** Inline code for a type or a name, on one line. */
export function code(value) {
  const text = oneLine(value);
  if (!text) return '';
  const ticks = '`'.repeat(Math.max(1, ...Array.from(text.matchAll(/`+/g), m => m[0].length + 1)));
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return ticks + pad + text + pad + ticks;
}
