#!/usr/bin/env node
// ACCESSIBILITY GATE, static layer: WCAG 2.2 levels A and AA (the regular
// conformance of ABNT NBR 17225:2025) on EVERY built page, without a browser.
// Ported from the Cifra & Braço site generator gate (scripts/a11y-full.mjs).
//
//   3.1.1  html lang present and one of the portal languages
//   2.4.2  a non-empty <title>
//   1.3.1  exactly one <h1>; heading levels never skip downward (h2 -> h4)
//   1.1.1  every <img> has alt; every visible <svg> is named (role=img + label or <title>) or hidden
//   2.4.4  links have an accessible name; 4.1.2 buttons and form fields too
//   4.1.2  unique ids, ARIA references that resolve, nothing focusable inside aria-hidden
//   2.4.1  one <main>; a skip link to it when focusable content comes first
//   2.4.3  no positive tabindex
//   2.5.3  the visible text of a control is part of its aria-label
//   3.2.3  header links in the same relative order on every page
//   3.2.6  help links (source, accessibility statement, issues) on every page, same order
//
// Usage: node scripts/a11y-static.mjs [dist] [--report file.json]
//        KC_SITE=arfa node scripts/a11y-static.mjs dist-arfa
//        KC_SITE=spec node scripts/a11y-static.mjs dist-spec
// Exit 1 on any violation.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { parse } from 'parse5';
import { HELP_LINKS } from '../site-identity.mjs';

const args = process.argv.slice(2);
const reportFile = args.includes('--report') ? args[args.indexOf('--report') + 1] : null;
const tree = (args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--report') ?? 'dist').replace(/\/$/, '');
if (!existsSync(tree)) { console.error('a11y-static: missing tree ' + tree); process.exit(2); }

const LANGS = new Set(['en', 'pt-BR']);
// The help links of the site being checked (KC_SITE): the ARFA and spec sites point to the portal's statement.
const HELP = [
  { name: 'source', test: href => href === HELP_LINKS.source },
  { name: 'accessibility statement', test: href => HELP_LINKS.accessibility.includes(href) },
  { name: 'issue tracker', test: href => href === HELP_LINKS.issues },
];
const failures = [];
const fail = (rule, page, detail) => failures.push({ rule, page, detail });

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (name.endsWith('.html')) yield p;
  }
}
const pagePath = file => {
  const rel = relative(tree, file).split(sep).join('/');
  return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel;
};

// ---------- tree helpers ----------
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const has = (node, name) => node.attrs?.some(a => a.name === name) ?? false;
const children = node => node.childNodes ?? (node.content?.childNodes ?? []);
function* elements(node, ancestors = []) {
  for (const child of children(node)) {
    if (child.nodeName === '#text' || child.nodeName === '#comment' || !child.tagName) continue;
    yield { node: child, ancestors };
    if (child.tagName !== 'script' && child.tagName !== 'style' && child.tagName !== 'template') yield* elements(child, [...ancestors, child]);
  }
}
const hidden = (node, ancestors) => [node, ...ancestors].some(n => attr(n, 'aria-hidden') === 'true' || has(n, 'hidden') || /display\s*:\s*none/.test(attr(n, 'style') ?? ''));
function text(node, skipHidden = true) {
  if (node.nodeName === '#text') return node.value;
  if (!node.tagName || ['script', 'style', 'template'].includes(node.tagName)) return '';
  if (has(node, 'hidden') || /display\s*:\s*none/.test(attr(node, 'style') ?? '')) return '';
  if (skipHidden && attr(node, 'aria-hidden') === 'true') return '';
  if (node.tagName === 'img') return attr(node, 'alt') ?? '';
  if (node.tagName === 'svg') {
    const title = children(node).find(c => c.tagName === 'title');
    return attr(node, 'aria-label') ?? (title ? text(title) : '');
  }
  return children(node).map(c => text(c, skipHidden)).join(' ');
}
const squash = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const FOCUSABLE = node =>
  (node.tagName === 'a' && has(node, 'href')) ||
  ['button', 'select', 'textarea', 'summary'].includes(node.tagName) ||
  (node.tagName === 'input' && attr(node, 'type') !== 'hidden') ||
  (has(node, 'tabindex') && Number(attr(node, 'tabindex')) >= 0);

function accessibleName(node, ids) {
  const labelledby = attr(node, 'aria-labelledby');
  if (labelledby) return squash(labelledby.split(/\s+/).map(id => (ids.get(id) ? text(ids.get(id), false) : '')).join(' '));
  return squash(attr(node, 'aria-label') ?? '') || squash(text(node)) || squash(attr(node, 'title') ?? '');
}

const headerOrder = new Map(); // lang -> list of [page, hrefs]

for (const file of walk(tree)) {
  const html = readFileSync(file, 'utf8');
  if (/http-equiv="refresh"/i.test(html)) continue;
  const page = pagePath(file);
  const doc = parse(html);
  const all = [...elements(doc)];
  const ids = new Map();
  for (const { node } of all) {
    const id = attr(node, 'id');
    if (id === undefined) continue;
    if (ids.has(id)) fail('duplicate-id', page, `id="${id}"`);
    else ids.set(id, node);
  }
  const htmlNode = all.find(e => e.node.tagName === 'html')?.node;
  const lang = htmlNode ? attr(htmlNode, 'lang') : undefined;
  if (!lang || !LANGS.has(lang)) fail('html-lang', page, `lang="${lang ?? ''}"`);
  const title = all.find(e => e.node.tagName === 'title');
  if (!title || !squash(text(title.node))) fail('title', page, 'empty or missing <title>');

  const headings = all.filter(e => /^h[1-6]$/.test(e.node.tagName) && !hidden(e.node, e.ancestors));
  const h1s = headings.filter(e => e.node.tagName === 'h1');
  if (h1s.length !== 1) fail('one-h1', page, `${h1s.length} <h1>`);
  let previous = 0;
  for (const { node } of headings) {
    const level = Number(node.tagName[1]);
    if (previous && level > previous + 1) fail('heading-order', page, `<${node.tagName}> "${squash(text(node)).slice(0, 60)}" after <h${previous}>`);
    previous = level;
    if (!squash(text(node))) fail('heading-empty', page, `empty <${node.tagName}>`);
  }

  const mains = all.filter(e => e.node.tagName === 'main');
  if (mains.length !== 1) fail('one-main', page, `${mains.length} <main>`);
  const mainIndex = all.findIndex(e => e.node.tagName === 'main');
  const focusableBefore = all.slice(0, Math.max(0, mainIndex)).filter(e => FOCUSABLE(e.node) && !hidden(e.node, e.ancestors));
  if (focusableBefore.length) {
    const first = focusableBefore[0].node;
    const target = (attr(first, 'href') ?? '').slice(1);
    const main = mains[0]?.node;
    const lands = target && ids.has(target) && (ids.get(target) === main || all.some(e => e.node === ids.get(target) && e.ancestors.includes(main)));
    if (first.tagName !== 'a' || !(attr(first, 'href') ?? '').startsWith('#') || !lands) fail('skip-link', page, 'the first focusable element is not a skip link into <main>');
  }

  for (const { node, ancestors } of all) {
    const isHidden = hidden(node, ancestors);
    if (has(node, 'tabindex') && Number(attr(node, 'tabindex')) > 0) fail('tabindex-positive', page, `<${node.tagName} tabindex="${attr(node, 'tabindex')}">`);
    if (FOCUSABLE(node) && isHidden && attr(node, 'tabindex') !== '-1' && ancestors.some(a => attr(a, 'aria-hidden') === 'true') ) fail('focusable-hidden', page, `<${node.tagName}> focusable inside aria-hidden`);
    for (const name of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) {
      const value = attr(node, name);
      if (!value) continue;
      for (const id of value.split(/\s+/)) if (!ids.has(id)) fail('aria-reference', page, `${name}="${id}" on <${node.tagName}> does not resolve`);
    }
    if (isHidden) continue;
    if (node.tagName === 'img' && !has(node, 'alt')) fail('img-alt', page, `<img src="${attr(node, 'src')}"> without alt`);
    if (node.tagName === 'svg') {
      const inNamedControl = ancestors.some(a => (a.tagName === 'a' || a.tagName === 'button') && accessibleName(a, ids));
      const named = (attr(node, 'role') === 'img' && (attr(node, 'aria-label') || attr(node, 'aria-labelledby') || children(node).some(c => c.tagName === 'title')));
      if (!named && !inNamedControl && attr(node, 'role') !== 'presentation' && attr(node, 'role') !== 'none' && attr(node, 'focusable') !== 'false') fail('svg-name', page, `<svg class="${attr(node, 'class') ?? ''}"> neither named nor hidden`);
    }
    if (node.tagName === 'a' && has(node, 'href') && !accessibleName(node, ids)) fail('link-name', page, `<a href="${attr(node, 'href')}"> without a name`);
    if (node.tagName === 'button' && !accessibleName(node, ids)) fail('button-name', page, `<button class="${attr(node, 'class') ?? ''}"> without a name`);
    if (['input', 'select', 'textarea'].includes(node.tagName) && !['hidden', 'submit', 'button', 'reset', 'image'].includes(attr(node, 'type') ?? '')) {
      const id = attr(node, 'id');
      const labelled = attr(node, 'aria-label') || attr(node, 'aria-labelledby') || attr(node, 'title') || ancestors.some(a => a.tagName === 'label') || (id && all.some(e => e.node.tagName === 'label' && attr(e.node, 'for') === id));
      if (!labelled) fail('form-label', page, `<${node.tagName} id="${id ?? ''}"> without a label`);
    }
    // 2.5.3: what a control shows must be inside what it is called. Controls only
    // (links, buttons, widget roles), not regions; text in aria-hidden counts because
    // it is seen; a <kbd> hint of a declared aria-keyshortcuts is the shortcut, not the label.
    const label = attr(node, 'aria-label');
    const widget = ['a', 'button', 'summary'].includes(node.tagName) || /^(?:button|link|checkbox|switch|tab|menuitem|option|radio)$/.test(attr(node, 'role') ?? '');
    if (label && widget) {
      const shown = { ...node, childNodes: children(node).filter(c => !(c.tagName === 'kbd' && attr(node, 'aria-keyshortcuts'))) };
      const visible = squash(text(shown, false)).toLowerCase();
      if (visible && /[\p{L}\p{N}]/u.test(visible) && !label.toLowerCase().includes(visible)) fail('label-in-name', page, `aria-label "${label}" does not contain the visible text "${visible.slice(0, 50)}"`);
    }
  }

  // 3.2.6: the help links, present and in the same relative order, on every page.
  const hrefs = all.filter(e => e.node.tagName === 'a' && !hidden(e.node, e.ancestors)).map(e => attr(e.node, 'href') ?? '');
  const positions = HELP.map(h => hrefs.findLastIndex(h.test));
  HELP.forEach((h, i) => { if (positions[i] < 0) fail('consistent-help', page, `no link to the ${h.name}`); });
  if (positions.every(p => p >= 0) && !(positions[0] < positions[1] && positions[1] < positions[2])) fail('consistent-help', page, 'help links out of order (source, accessibility statement, issues)');

  // 3.2.3: header links, collected per language for the cross-page comparison.
  const header = all.find(e => e.node.tagName === 'header')?.node;
  if (header) headerOrder.set(page, { lang, hrefs: [...elements(header)].filter(e => e.node.tagName === 'a').map(e => attr(e.node, 'href')) });
}

// 3.2.3: two links never appear in opposite orders on two pages of the same language.
const seenOrder = new Map();
for (const [page, { lang, hrefs }] of headerOrder) {
  const unique = [...new Set(hrefs)];
  for (let i = 0; i < unique.length; i++)
    for (let j = i + 1; j < unique.length; j++) {
      const key = `${lang} ${unique[j]} ${unique[i]}`;
      if (seenOrder.has(key)) { fail('consistent-navigation', page, `"${unique[i]}" before "${unique[j]}" here, the opposite on ${seenOrder.get(key)}`); }
      seenOrder.set(`${lang} ${unique[i]} ${unique[j]}`, page);
    }
}

const byRule = new Map();
for (const f of failures) byRule.set(f.rule, [...(byRule.get(f.rule) ?? []), f]);
const pages = headerOrder.size;
console.log(`ACCESSIBILITY (static) · ${tree} · ${[...walk(tree)].length} pages`);
for (const [rule, list] of [...byRule].sort()) console.log(`- ${rule}: ${list.length} · e.g. ${list[0].page} · ${list[0].detail}`);
console.log(failures.length ? `${failures.length} violation(s)` : 'no violations');
if (reportFile) {
  mkdirSync(dirname(reportFile), { recursive: true });
  writeFileSync(reportFile, JSON.stringify({ tree, pages, violations: failures.length, failures }, null, 2));
}
process.exitCode = failures.length ? 1 : 0;
