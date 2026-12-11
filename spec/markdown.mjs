// Renders the specification's Markdown (spec/*.md of the pinned repository) to HTML for
// spec.kariricode.org. The parser is CommonMark with GFM tables
// (mdast-util-from-markdown); the renderer is ours, so the output follows the
// site's rules:
//
// - every character of the source is escaped: raw HTML in the source is shown
//   as text (the spec writes generics such as Result<T, E> and <State>);
// - headings get stable ids: "1. Philosophy" is #s1, "1.1 ..." is #s1-1,
//   "E-023 ..." is #e-023, anything else a slug of its text;
// - outside headings and code, §N and §N.M link to where the section is
//   defined, E-NNN to its erratum, and a code span naming a module file links
//   to that module's page;
// - tables are named regions that scroll on their own and become cards on
//   phones, with row headers and a caption read by assistive technology;
// - the text after the last thematic break (the module's colophon) is kept,
//   apart from the sections.

import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTable } from 'micromark-extension-gfm-table';

const ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escape = value => String(value ?? '').replace(/[&<>"]/g, c => ESCAPE[c]);

export const parse = source => fromMarkdown(source, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });

/** The text of a node, without markup. */
export function plain(node) {
  if (node == null) return '';
  if (typeof node.value === 'string' && node.type !== 'code') return node.value;
  if (node.type === 'code') return node.value;
  return (node.children ?? []).map(plain).join('');
}

/** A short URL fragment from a text: ASCII words joined by hyphens, cut at a word under 60 characters. */
export function slug(text) {
  let s = String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (s.length > 60) s = s.slice(0, 60).replace(/-[^-]*$/, '');
  return s || 'section';
}

/** The id of a heading from its text: sections and errata get short stable ids. */
export function headingId(text) {
  const t = String(text).trim();
  let m = t.match(/^(\d+)\.\s/);
  if (m) return 's' + m[1];
  m = t.match(/^(\d+)\.(\d+)\s/);
  if (m) return `s${m[1]}-${m[2]}`;
  m = t.match(/^E-(\d{3})\b/);
  if (m) return 'e-' + m[1];
  return slug(t);
}

/** The global anchors of a module: § numbers and errata defined by its headings. */
export function anchorsOf(tree, path) {
  const sections = new Map();
  const errata = new Map();
  for (const node of tree.children) {
    if (node.type !== 'heading' || node.depth < 2) continue;
    const text = plain(node).trim();
    const id = headingId(text);
    let m = text.match(/^(\d+)\.(?:(\d+)\s|\s)/);
    if (m) sections.set(m[2] ? `${m[1]}.${m[2]}` : m[1], path + '#' + id);
    m = text.match(/^E-(\d{3})\b/);
    if (m) errata.set('E-' + m[1], path + '#' + id);
  }
  return { sections, errata };
}

/**
 * Text with references made links. `refs` holds the site-wide maps: sections
 * ("8" and "8.2" to URLs), errata ("E-040" to a URL), the carried-forward
 * summary URL for errata without a heading, and module files to page paths.
 */
export function linkRefs(text, refs, attrs = '') {
  if (!refs) return escape(text);
  let out = '';
  let last = 0;
  for (const m of String(text).matchAll(/§(\d+)(?:\.(\d+))?|\bE-(\d{3})\b/g)) {
    let href = null;
    if (m[1] !== undefined) href = (m[2] !== undefined && refs.sections.get(`${m[1]}.${m[2]}`)) || refs.sections.get(m[1]) || null;
    else {
      const id = 'E-' + m[3];
      href = refs.errata.get(id) ?? (refs.carried && Number(m[3]) <= refs.carriedUpTo ? refs.carried : null);
    }
    out += escape(text.slice(last, m.index));
    out += href ? `<a href="${escape(href)}"${attrs}>${escape(m[0])}</a>` : escape(m[0]);
    last = m.index + m[0].length;
  }
  return out + escape(String(text).slice(last));
}

// The verdict symbols of the proof checklist, named for assistive technology inside tables.
const SYMBOLS = [
  ['✅', 'proven'],
  ['🔎', 'verified against an authoritative source'],
  ['🧩', 'grounded in the KaririCode code'],
  ['⚖️', 'judgment'],
  ['⚖', 'judgment'],
  ['⚠️', 'open'],
  ['⚠', 'open'],
];
const SYMBOL_SOURCE = SYMBOLS.map(([s]) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const SYMBOL_PATTERN = new RegExp(SYMBOL_SOURCE, 'gu');
const HAS_SYMBOL = new RegExp(SYMBOL_SOURCE, 'u');
const symbolName = new Map(SYMBOLS);

function textHtml(value, ctx) {
  if (!ctx.inTable || !HAS_SYMBOL.test(value)) return ctx.inHeading ? escape(value) : linkRefs(value, ctx.refs);
  let out = '';
  let last = 0;
  for (const m of value.matchAll(SYMBOL_PATTERN)) {
    out += linkRefs(value.slice(last, m.index), ctx.refs);
    out += `<span class="kc-symbol" role="img" aria-label="${escape(symbolName.get(m[0]))}">${escape(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + linkRefs(value.slice(last), ctx.refs);
}

/** Inline nodes to HTML. */
export function inline(nodes, ctx) {
  return (nodes ?? []).map(node => {
    switch (node.type) {
      case 'text':
        return textHtml(node.value, ctx);
      case 'emphasis':
        return `<em>${inline(node.children, ctx)}</em>`;
      case 'strong':
        return `<strong>${inline(node.children, ctx)}</strong>`;
      case 'delete':
        return `<del>${inline(node.children, ctx)}</del>`;
      case 'inlineCode': {
        const code = `<code>${escape(node.value)}</code>`;
        const target = !ctx.inHeading && ctx.refs?.files.get(node.value);
        return target ? `<a href="${escape(target)}">${code}</a>` : code;
      }
      case 'break':
        return '<br>';
      case 'html':
        // Raw HTML is shown as text: in this source it is always a generic type (Result<T, E>).
        return escape(node.value);
      case 'link':
        return /^https:\/\/[^\s"<>]+$/.test(node.url) ? `<a href="${escape(node.url)}">${inline(node.children, ctx)}</a>` : inline(node.children, ctx);
      case 'image':
        return escape(node.alt ?? '');
      default:
        return escape(plain(node));
    }
  }).join('');
}

function table(node, ctx) {
  const [head, ...rows] = node.children;
  const headers = head.children.map(cell => plain(cell).trim());
  const inner = { ...ctx, inTable: true };
  const caption = ctx.caption();
  const th = head.children.map(cell => `<th scope="col" role="columnheader">${inline(cell.children, inner)}</th>`).join('');
  const body = rows.map(row => {
    const [first, ...rest] = row.children;
    // The value sits in one wrapper: on phones the cell is a two-column grid (label, value),
    // and mixed inline content (text, code, links) must not become several grid items.
    return `<tr role="row"><th scope="row" role="rowheader">${inline(first?.children, inner)}</th>${rest.map((cell, i) => `<td role="cell" data-label="${escape(headers[i + 1] ?? '')}"><span class="kc-cell">${inline(cell.children, inner)}</span></td>`).join('')}</tr>`;
  }).join('\n');
  return `<div class="kc-scroll" role="region" aria-label="${escape(`${ctx.ui.tableRegion}: ${caption}`)}" tabindex="0">
<table role="table"><caption class="kc-sr-only">${escape(caption)}</caption>
<thead role="rowgroup"><tr role="row">${th}</tr></thead>
<tbody role="rowgroup">
${body}
</tbody></table>
</div>`;
}

function listItem(item, ctx) {
  if (!item.spread && item.children.length === 1 && item.children[0].type === 'paragraph') return `<li>${inline(item.children[0].children, ctx)}</li>`;
  return `<li>${item.children.map(child => block(child, ctx)).join('\n')}</li>`;
}

/** One block node to HTML (headings are handled by renderModule). */
export function block(node, ctx) {
  switch (node.type) {
    case 'paragraph':
      return `<p>${inline(node.children, ctx)}</p>`;
    case 'heading': {
      const level = Math.min(node.depth, 4);
      const text = plain(node).trim();
      return `<h${level} id="${escape(ctx.id(text))}">${inline(node.children, { ...ctx, inHeading: true })}</h${level}>`;
    }
    case 'list': {
      const tag = node.ordered ? 'ol' : 'ul';
      const start = node.ordered && node.start != null && node.start !== 1 ? ` start="${node.start}"` : '';
      return `<${tag}${start}>${node.children.map(item => listItem(item, ctx)).join('\n')}</${tag}>`;
    }
    case 'table':
      return table(node, ctx);
    case 'code':
      return `<pre><code${node.lang ? ` class="language-${escape(node.lang)}"` : ''}>${escape(node.value)}</code></pre>`;
    case 'blockquote': {
      const first = plain(node.children[0] ?? {}).trim();
      const id = /^Carried-forward summary\./.test(first) ? ' id="carried-forward"' : '';
      return `<blockquote class="kc-quote"${id}>${node.children.map(child => block(child, ctx)).join('\n')}</blockquote>`;
    }
    case 'thematicBreak':
      return '';
    case 'html':
      return `<p>${escape(node.value)}</p>`;
    default:
      return `<p>${escape(plain(node))}</p>`;
  }
}

/**
 * A module as sections: the intro before the first level-2 heading, one section
 * per level-2 heading (its level-3 headings listed for the contents), and the
 * colophon after the last thematic break. The level-1 heading is the page's H1.
 */
export function renderModule(source, { refs, ui }) {
  const tree = parse(source);
  const nodes = tree.children.filter(n => !(n.type === 'heading' && n.depth === 1));
  const lastBreak = nodes.map(n => n.type).lastIndexOf('thematicBreak');
  const body = lastBreak >= 0 ? nodes.slice(0, lastBreak) : nodes;
  const colophon = lastBreak >= 0 ? nodes.slice(lastBreak + 1).filter(n => n.type !== 'thematicBreak') : [];

  const used = new Set();
  const id = text => {
    let base = headingId(text);
    let candidate = base;
    for (let k = 2; used.has(candidate); k++) candidate = `${base}-${k}`;
    used.add(candidate);
    return candidate;
  };
  let heading = 'Specification';
  let tables = 0;
  const perHeading = new Map();
  // Each table is named after the heading above it; a second table under the same heading gets "(2)".
  const caption = () => {
    tables++;
    const n = (perHeading.get(heading) ?? 0) + 1;
    perHeading.set(heading, n);
    return n === 1 ? heading : `${heading} (${n})`;
  };
  const ctx = { refs, ui, id, caption, inTable: false, inHeading: false };

  const intro = [];
  const sections = [];
  let current = null;
  for (const node of body) {
    if (node.type === 'heading' && node.depth === 2) {
      const text = plain(node).trim();
      heading = text;
      current = { id: id(text), heading: text, html: inline(node.children, { ...ctx, inHeading: true }), children: [], blocks: [] };
      sections.push(current);
      continue;
    }
    if (node.type === 'heading' && node.depth >= 3) {
      heading = plain(node).trim();
      const html = block(node, ctx);
      const hid = html.match(/ id="([^"]+)"/)[1];
      (current?.children ?? []).push({ id: hid, heading });
      (current ? current.blocks : intro).push(html);
      continue;
    }
    const html = block(node, ctx);
    if (html) (current ? current.blocks : intro).push(html);
  }
  return {
    h1: plain(tree.children.find(n => n.type === 'heading' && n.depth === 1) ?? {}).trim(),
    intro: intro.join('\n'),
    sections,
    colophon: colophon.map(n => block(n, ctx)).join('\n'),
    tables,
  };
}
