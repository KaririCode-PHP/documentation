#!/usr/bin/env node
// IndexNow: tells Bing, Yandex, Naver, Seznam, Yep and Amazon which URLs CHANGED
// after a publication (Google does not take part). Protocol:
// https://www.indexnow.org/documentation. Ported from the Cifra & Braço site
// generator (scripts/indexnow.mjs).
//
// A change is a different SHA-256 of what matters to search: <title>, meta
// description, canonical, hreflang and, inside <main>, only the content (visible
// text, link targets, image sources and alternatives). Template, styles, scripts,
// the CSP and asset hashes are left out, so a template change does not notify
// every URL of the site.
//
// The manifest (.indexnow/kariricode.org.json, outside git) keeps those hashes and
// is rewritten only after the publication is live. Without a previous manifest
// (first run, another machine) it records and sends nothing: the protocol asks not
// to resubmit what changed before adoption, and the sitemap already lists every URL.
// A URL that left the sitemap is notified only when the server no longer serves it.
//
// Usage:
//   node scripts/indexnow.mjs notify [dist] [--dry-run]   what changed since the last manifest
//   node scripts/indexnow.mjs submit URL...                one-off submission (manifest untouched)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY, SITE_HOST, SITE_URL } from '../site-identity.mjs';

export const ENDPOINT = 'https://api.indexnow.org/indexnow';
export const SIGNATURE_VERSION = 1;
const MAX_URLS_PER_POST = 10000;
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MANIFEST = join(ROOT, '.indexnow', SITE_HOST + '.json');

const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attributes = tag => Object.fromEntries([...tag.matchAll(/([a-zA-Z][\w:-]*)\s*=\s*"([^"]*)"/g)].map(m => [m[1].toLowerCase(), m[2]]));
const unhash = s => s.replace(/([\w-]+)\.[0-9a-f]{8,}\.([a-z0-9]+)\b/gi, '$1.$2');

/** What the hash covers: search-relevant head fields and the content of <main>. */
export function pageSignature(html) {
  const head = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? '';
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1]?.trim() ?? '';
  let description = '';
  let canonical = '';
  const hreflang = [];
  for (const m of head.matchAll(/<(meta|link)\b[^>]*>/gi)) {
    const a = attributes(m[0]);
    if (m[1].toLowerCase() === 'meta' && a.name === 'description') description = a.content ?? '';
    if (m[1].toLowerCase() === 'link' && a.rel === 'canonical') canonical = a.href ?? '';
    if (m[1].toLowerCase() === 'link' && a.rel === 'alternate' && a.hreflang) hreflang.push(`${a.hreflang}=${a.href ?? ''}`);
  }
  const main = (/<main\b[^>]*>([\s\S]*)<\/main>/i.exec(html)?.[1] ?? '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const links = [...main.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map(m => unhash(m[1]));
  const images = [...main.matchAll(/<img\b[^>]*>/gi)].map(m => { const a = attributes(m[0]); return unhash(a.src ?? '') + '|' + (a.alt ?? ''); });
  const text = decode(main.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const payload = [title, description, canonical, hreflang.sort().join(','), text, links.join(','), images.join(',')].join('\n');
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

/** URL → signature for every URL of the sitemap that the tree serves. */
export function snapshot(dist) {
  const index = readFileSync(join(dist, 'sitemap-index.xml'), 'utf8');
  const urls = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].flatMap(m => [...readFileSync(join(dist, new URL(m[1]).pathname), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(n => n[1]));
  const pages = {};
  for (const url of urls) {
    const path = new URL(url).pathname;
    const file = join(dist, path.endsWith('/') ? path + 'index.html' : path);
    if (existsSync(file)) pages[url] = pageSignature(readFileSync(file, 'utf8'));
  }
  return { version: SIGNATURE_VERSION, host: SITE_HOST, pages };
}

/** Added, changed and removed URLs between two snapshots. */
export function diff(previous, current) {
  const added = Object.keys(current.pages).filter(u => !(u in previous.pages)).sort();
  const changed = Object.keys(current.pages).filter(u => u in previous.pages && previous.pages[u] !== current.pages[u]).sort();
  const removed = Object.keys(previous.pages).filter(u => !(u in current.pages)).sort();
  return { added, changed, removed };
}

/** One POST per batch. 200 and 202 succeed (202: key under validation); 429 waits once. */
export async function post(urls, { fetchImpl = fetch, log = console.log, sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  let ok = true;
  for (let i = 0; i < urls.length; i += MAX_URLS_PER_POST) {
    const urlList = urls.slice(i, i + MAX_URLS_PER_POST);
    const body = JSON.stringify({ host: SITE_HOST, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList });
    const send = () => fetchImpl(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body }).then(async r => ({ status: r.status, text: await r.text().catch(() => '') }), e => ({ status: null, text: String(e.message ?? e) }));
    let r = await send();
    if (r.status === 429) { log('  IndexNow: 429, waiting 60 s and retrying once'); await sleep(60000); r = await send(); }
    if (r.status === 200 || r.status === 202) log(`  IndexNow: ${urlList.length} URL(s) notified (HTTP ${r.status}${r.status === 202 ? ', key under validation' : ''})`);
    else { ok = false; log(`  IndexNow: ${r.status === null ? 'network error' : 'HTTP ' + r.status}: ${r.text.slice(0, 200)}`); }
  }
  return ok;
}

async function notify(dist, dryRun) {
  const current = snapshot(dist);
  const keyFile = await fetch(`${SITE_URL}/${INDEXNOW_KEY}.txt`).then(r => (r.ok ? r.text() : ''), () => '');
  if (keyFile.trim() !== INDEXNOW_KEY) throw new Error(`the key file ${SITE_URL}/${INDEXNOW_KEY}.txt is not live with the key; publish first`);
  if (!existsSync(MANIFEST)) {
    mkdirSync(dirname(MANIFEST), { recursive: true });
    writeFileSync(MANIFEST, JSON.stringify(current, null, 1) + '\n');
    console.log(`IndexNow: no previous manifest; recorded ${Object.keys(current.pages).length} URLs and sent nothing (adoption).`);
    return;
  }
  const previous = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  if (previous.version !== SIGNATURE_VERSION) {
    writeFileSync(MANIFEST, JSON.stringify(current, null, 1) + '\n');
    console.log(`IndexNow: signature version changed (${previous.version} → ${SIGNATURE_VERSION}); manifest rewritten, nothing sent.`);
    return;
  }
  const { added, changed, removed } = diff(previous, current);
  const gone = [];
  for (const url of removed) {
    const status = await fetch(url, { method: 'HEAD', redirect: 'manual' }).then(r => r.status, () => null);
    if ([301, 404, 410].includes(status)) gone.push(url);
  }
  const urls = [...added, ...changed, ...gone];
  console.log(`IndexNow: ${added.length} added, ${changed.length} changed, ${gone.length} removed → ${urls.length} to notify`);
  for (const url of urls.slice(0, 10)) console.log('  ' + url);
  if (dryRun || !urls.length) return;
  if (await post(urls)) writeFileSync(MANIFEST, JSON.stringify(current, null, 1) + '\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'notify') await notify(rest.find(a => !a.startsWith('--')) ?? 'dist', rest.includes('--dry-run'));
  else if (command === 'submit' && rest.length) process.exitCode = (await post(rest.filter(u => u.startsWith(SITE_URL + '/')))) ? 0 : 1;
  else { console.error('Usage: node scripts/indexnow.mjs notify [dist] [--dry-run] | submit URL...'); process.exitCode = 2; }
}
