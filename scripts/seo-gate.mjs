#!/usr/bin/env node
// SEARCH GATE: SEO, sharing, structured data (GEO/LLMO), direct answers (AEO),
// llms.txt, Markdown twins, robots and sitemap, over the built site.
//
// Ported from the Cifra & Braço site generator gate (scripts/seo-gate.mjs) and
// adapted to one domain with English and Brazilian Portuguese pages:
//
//   seo      title 25-60, no em dash, brand once; description 120-155, complete sentence,
//            no em dash or ellipsis; H1 at most 70 (warning); title and description unique;
//            html lang of the path; canonical https without query or fragment; nothing
//            noindex in the sitemap and every indexable page in it; hreflang reciprocal.
//   share    og:title = title, og:description = description, og:url = canonical,
//            og:site_name = brand, og:locale of the language, og:type; og:image on the
//            domain, present, 1200x630, type as declared, with alt; summary_large_image card.
//   schema   JSON-LD parses, @context schema.org; Organization with logo (PNG >= 112 px on
//            the domain) and https sameAs; WebSite on the home; BreadcrumbList 1..n ending
//            at the page; inLanguage of the page; FAQPage only with visible answers; no
//            rating or review; SoftwareSourceCode with name and language.
//   aeo      first paragraph of 20-70 words, visible (outside <details>), without em dash,
//            "not X, but Y" or "this page"; long pages have H2; title and H1 agree.
//   claims   no superlative, absolute guarantee or hype in the portal's own copy.
//   markdown every generated page has index.html.md opening with its H1.
//   llms     /llms.txt: one H1 with the brand, summary quote about PHP, Markdown links only,
//            links that resolve, each line repeating the page's description; llms-full.txt.
//   robots   the sitemap, search bots never blocked; training bots reported.
//
// Generated component pages (README, guides, decisions) are written upstream: their
// visible text rules warn there; the portal's own pages and every structural rule fail.
//
// Usage: node scripts/seo-gate.mjs [dist] [--report file.json] [--quiet]
//        KC_SITE=arfa node scripts/seo-gate.mjs dist-arfa   (the ARFA specification site)
//        KC_SITE=spec node scripts/seo-gate.mjs dist-spec   (the KaririCode Specification site)
// Exit 1 on any error, 2 when the tree is missing. Warnings and notes do not fail.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { BRAND, FORBIDDEN_CLAIMS, LANGUAGES, LIMITS, LLMS_TITLE, ORGANIZATION, SEARCH_BOTS, SITE_HOST, SITE_URL, TRAINING_BOTS, langOf } from '../site-identity.mjs';

const args = process.argv.slice(2);
const opt = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const quiet = args.includes('--quiet');
const reportFile = opt('--report');
const tree = (args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--report') ?? 'dist').replace(/\/$/, '');
if (!existsSync(tree)) {
  console.error(`seo-gate: missing tree ${tree} (run the build first)`);
  process.exit(2);
}

const OG_SIZE = [1200, 630];
const SITEMAP_MAX_URLS = 50000;
const findings = [];
const add = (sev, cat, rule, page, msg) => findings.push({ sev, cat, rule, page, msg });

// ---------- HTML ----------
const decode = s => String(s ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = s => decode(String(s ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
function attributes(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) out[m[1].toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? '');
  return out;
}
const words = s => String(s).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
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
const insideDetails = (html, index) => {
  const before = html.slice(0, index);
  return (before.match(/<details\b/gi) ?? []).length > (before.match(/<\/details>/gi) ?? []).length;
};
/** The lead: an element marked as such (class with "lede"), else the first real paragraph of <main>. */
function findLead(main) {
  const lede = main.match(/<(p|div)\b[^>]*class="[^"]*\b(?:[\w-]*lede[\w-]*)\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/i);
  if (lede) return { text: strip(lede[2]), hidden: insideDetails(main, lede.index) };
  for (const m of main.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)) {
    if (/class="[^"]*\b(?:kc-status-line|kc-eyebrow|kc-note)\b/.test(m[1])) continue;
    const text = strip(m[2]);
    const linkText = strip((m[2].match(/<a\b[\s\S]*?<\/a>/gi) ?? []).join(' '));
    if (text.length > 40 && linkText.length < text.length * 0.6) return { text, hidden: insideDetails(main, m.index) };
  }
  return { text: '', hidden: false };
}

function readPage(file) {
  const raw = readFileSync(file, 'utf8');
  if (!/<title>/i.test(raw) || /http-equiv="refresh"/i.test(raw)) return null;
  const head = raw.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const metas = new Map();
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attributes(m[0]);
    const key = (a.property ?? a.name ?? '').toLowerCase();
    if (key) metas.set(key, [...(metas.get(key) ?? []), a.content ?? '']);
  }
  const meta = key => metas.get(key)?.[0];
  const links = [...head.matchAll(/<link\b[^>]*>/gi)].map(m => attributes(m[0]));
  const main = raw.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ?? '';
  const visible = main.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
  const jsonld = [...raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map(m => {
    try { return { data: JSON.parse(m[1]) }; } catch (error) { return { error: String(error.message ?? error) }; }
  });
  const path = pagePath(file);
  const lead = findLead(visible);
  const kc = /<link\b[^>]*rel="alternate"[^>]*type="text\/markdown"/i.test(head);
  return {
    file, path, url: SITE_URL + path, kc,
    expectedLang: langOf(path),
    htmlLang: raw.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1] ?? '',
    // The content language: <main lang> when the page sets it (Starlight does), else <html lang>.
    contentLang: raw.match(/<main\b[^>]*\blang="([^"]+)"/i)?.[1] ?? raw.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1] ?? '',
    title: strip(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? ''),
    description: meta('description') ?? '',
    robots: meta('robots') ?? '',
    canonical: links.find(l => l.rel === 'canonical')?.href ?? '',
    alternates: links.filter(l => l.rel === 'alternate' && l.hreflang).map(l => ({ hreflang: l.hreflang, href: l.href ?? '' })),
    meta,
    h1: strip(raw.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ''),
    h2: [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => strip(m[1])).filter(Boolean),
    text: strip(visible),
    inlineText: strip(visible.replace(/<\/?(?:a|span|b|i|em|strong|code|abbr|small|sup|sub|mark|time)\b[^>]*>/gi, '')),
    lead: lead.text,
    leadHidden: lead.hidden,
    jsonld,
  };
}

// ---------- images (header only) ----------
function imageInfo(file) {
  try {
    const b = readFileSync(file);
    if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return { type: 'image/png', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length - 9) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) return { type: 'image/jpeg', height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
        i += 2 + len;
      }
    }
  } catch { /* unreadable */ }
  return null;
}
function fileFor(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  if (u.host !== SITE_HOST || u.protocol !== 'https:') return null;
  const path = decodeURIComponent(u.pathname);
  return path.endsWith('/') ? join(tree, path, 'index.html') : join(tree, path);
}

// ---------- JSON-LD ----------
const typesOf = node => (Array.isArray(node?.['@type']) ? node['@type'] : node?.['@type'] ? [node['@type']] : []);
const nodesOf = data => (Array.isArray(data) ? data : data?.['@graph'] ? data['@graph'] : [data]).filter(n => n && typeof n === 'object');
function* deep(value) {
  if (Array.isArray(value)) for (const v of value) yield* deep(v);
  else if (value && typeof value === 'object') { yield value; for (const v of Object.values(value)) yield* deep(v); }
}

// ---------- per page ----------
function checkPage(p, ctx) {
  const at = (sev, cat, rule, msg) => add(sev, cat, rule, p.path, msg);
  // Text written upstream (README, guides, decisions) warns; the portal's own text fails.
  const own = !p.kc || !/\/documents\//.test(p.path);
  const sev = own ? 'error' : 'warn';
  const indexed = !/noindex/i.test(p.robots);

  // seo
  if (p.title.length < LIMITS.title[0] || p.title.length > LIMITS.title[1]) at('error', 'seo', 'title-length', `${p.title.length} characters (${LIMITS.title.join('-')}): "${p.title}"`);
  if (/—/.test(p.title)) at('error', 'seo', 'title-dash', `em dash in the title: "${p.title}"`);
  if (p.title.split(BRAND).length > 2) at('error', 'seo', 'title-brand-repeat', `the brand twice: "${p.title}"`);
  const d = p.description;
  if (d.length < LIMITS.description[0] || d.length > LIMITS.description[1]) at('error', 'seo', 'description-length', `${d.length} characters (${LIMITS.description.join('-')}): "${d}"`);
  if (/…$|\.\.\.$/.test(d)) at('error', 'seo', 'description-truncated', `ends with an ellipsis: "${d}"`);
  else if (d && !/[.!?)"”]$/.test(d)) at('error', 'seo', 'description-sentence', `not a complete sentence: "${d}"`);
  if (/—/.test(d)) at('error', 'seo', 'description-dash', `em dash in the description: "${d}"`);
  if (p.h1.length > LIMITS.h1[1]) at('warn', 'seo', 'h1-length', `${p.h1.length} characters: "${p.h1}"`);
  if (!p.h1) at('error', 'seo', 'h1-missing', 'no H1');
  if (!/\.md$|\.txt$/.test(p.path)) {
    const expected = LANGUAGES[p.expectedLang].lang;
    if (p.path.startsWith('/pt-br/') ? p.htmlLang !== expected : !['en', 'pt-BR'].includes(p.htmlLang)) at('error', 'seo', 'html-lang', `<html lang="${p.htmlLang}"> on ${p.path}`);
  }
  if (indexed && !ctx.sitemap.has(p.url) && p.path !== '/404.html') at('error', 'seo', 'missing-from-sitemap', 'indexable page missing from the sitemap');
  if (!indexed && ctx.sitemap.has(p.url)) at('error', 'seo', 'noindex-in-sitemap', 'noindex page listed in the sitemap');
  if (indexed && p.canonical !== p.url) at('error', 'seo', 'canonical', `canonical "${p.canonical}" is not the page URL ${p.url}`);
  if (p.canonical && (/[?#]/.test(p.canonical) || !p.canonical.startsWith('https://'))) at('error', 'seo', 'canonical-form', `canonical with query, fragment or without https: ${p.canonical}`);

  // share
  const og = key => p.meta(key);
  const lang = p.contentLang === 'pt-BR' ? 'pt-BR' : 'en';
  const eq = (rule, got, want, what) => { if ((got ?? '') !== want) at('error', 'share', rule, `${what}: "${got ?? '(missing)'}" vs "${want}"`); };
  eq('og-title', og('og:title'), p.title, 'og:title differs from the title');
  eq('og-description', og('og:description'), p.description, 'og:description differs from the description');
  if (indexed) eq('og-url', og('og:url'), p.canonical, 'og:url differs from the canonical');
  eq('og-site-name', og('og:site_name'), BRAND, 'og:site_name differs from the brand');
  eq('og-locale', og('og:locale'), LANGUAGES[lang].ogLocale, 'og:locale of the page language');
  if (!og('og:type')) at('error', 'share', 'og-type', 'no og:type');
  const img = og('og:image');
  if (!img) at('error', 'share', 'og-image', 'no og:image');
  else {
    const file = fileFor(img);
    if (!file) at('error', 'share', 'og-image-domain', `og:image off the domain or without https: ${img}`);
    else if (!existsSync(file)) at('error', 'share', 'og-image-missing', `og:image not in the tree: ${img}`);
    else {
      const info = imageInfo(file);
      if (!info) at('error', 'share', 'og-image-format', `og:image unreadable: ${img}`);
      else {
        if (info.width < OG_SIZE[0] || Math.abs(info.width / info.height - OG_SIZE[0] / OG_SIZE[1]) > 0.1) at('error', 'share', 'og-image-size', `${info.width}x${info.height}: ${img}`);
        if (og('og:image:width') && Number(og('og:image:width')) !== info.width) at('error', 'share', 'og-image-size', `og:image:width ${og('og:image:width')} vs ${info.width}`);
        if (og('og:image:height') && Number(og('og:image:height')) !== info.height) at('error', 'share', 'og-image-size', `og:image:height ${og('og:image:height')} vs ${info.height}`);
        if (og('og:image:type') && og('og:image:type') !== info.type) at('error', 'share', 'og-image-type', `og:image:type ${og('og:image:type')} vs ${info.type}`);
      }
    }
    if (!(og('og:image:alt') ?? '').trim()) at('error', 'share', 'og-image-alt', 'og:image without og:image:alt');
    if (og('twitter:card') !== 'summary_large_image') at('error', 'share', 'twitter-card', `twitter:card "${og('twitter:card') ?? '(missing)'}"`);
    if (og('twitter:image') && og('twitter:image') !== img) at('error', 'share', 'twitter-image', 'twitter:image differs from og:image');
  }

  // schema
  const graph = [];
  for (const block of p.jsonld) {
    if (block.error) { at('error', 'schema', 'json-invalid', `JSON-LD does not parse: ${block.error}`); continue; }
    const tops = Array.isArray(block.data) ? block.data : [block.data];
    for (const top of tops) if (top?.['@context'] && !/^https?:\/\/schema\.org\/?$/.test(top['@context'])) at('error', 'schema', 'context', `@context "${top['@context']}"`);
    if (!tops.some(t => t?.['@context'])) at('error', 'schema', 'context', 'JSON-LD without @context');
    graph.push(...nodesOf(block.data));
  }
  if (indexed && !graph.length) at('error', 'schema', 'missing', 'indexable page without JSON-LD');
  for (const node of graph) {
    const types = typesOf(node);
    const langs = Array.isArray(node.inLanguage) ? node.inLanguage : node.inLanguage ? [node.inLanguage] : [];
    if (langs.length && !langs.includes(p.contentLang)) at('error', 'schema', 'in-language', `${types.join('/')} inLanguage ${JSON.stringify(node.inLanguage)} on a ${p.contentLang} page`);
    if (types.includes('Organization')) {
      if (node.name !== BRAND) at('error', 'schema', 'organization', `Organization.name "${node.name}"`);
      if (node.url !== ORGANIZATION.url) at('error', 'schema', 'organization', `Organization.url "${node.url}"`);
      const logo = typeof node.logo === 'string' ? node.logo : node.logo?.url;
      const logoFile = logo ? fileFor(logo) : null;
      if (!logo) at('error', 'schema', 'organization-logo', 'Organization without logo');
      else if (!logoFile || !existsSync(logoFile)) at('error', 'schema', 'organization-logo', `logo off the domain or missing: ${logo}`);
      else {
        const info = imageInfo(logoFile);
        if (!info || info.width < 112 || info.height < 112) at('error', 'schema', 'organization-logo', `logo unreadable or under 112x112: ${logo}`);
        else if (node.logo?.width && (node.logo.width !== info.width || node.logo.height !== info.height)) at('error', 'schema', 'organization-logo', `logo declared ${node.logo.width}x${node.logo.height}, file ${info.width}x${info.height}`);
      }
      const same = Array.isArray(node.sameAs) ? node.sameAs : node.sameAs ? [node.sameAs] : [];
      if (!same.length || same.some(u => typeof u !== 'string' || !u.startsWith('https://'))) at('error', 'schema', 'organization-same-as', 'Organization without https sameAs');
    }
    if (types.includes('WebSite') && node.name !== BRAND) at('error', 'schema', 'website', `WebSite.name "${node.name}"`);
    if (types.includes('WebPage')) {
      if (node.url !== p.canonical) at('error', 'schema', 'webpage', `WebPage.url ${node.url} is not the canonical`);
      if (fold(node.name ?? '') !== fold(p.h1)) at('warn', 'schema', 'webpage', `WebPage.name "${node.name}" differs from the H1 "${p.h1}"`);
    }
    if (types.includes('BreadcrumbList')) {
      const items = Array.isArray(node.itemListElement) ? node.itemListElement : [];
      const urls = items.map(i => (typeof i.item === 'string' ? i.item : i.item?.['@id'] ?? i.item?.url ?? ''));
      if (!items.length) at('error', 'schema', 'breadcrumb', 'empty BreadcrumbList');
      items.forEach((item, k) => {
        if (item.position !== k + 1) at('error', 'schema', 'breadcrumb', `position ${item.position} at item ${k + 1}`);
        if (!(item.name ?? '').trim()) at('error', 'schema', 'breadcrumb', `item ${k + 1} without a name`);
        if (!urls[k].startsWith(SITE_URL + '/')) at('error', 'schema', 'breadcrumb', `item ${k + 1} off the domain: ${urls[k]}`);
        else if (!existsSync(fileFor(urls[k]) ?? '')) at('error', 'schema', 'breadcrumb', `item ${k + 1} does not resolve: ${urls[k]}`);
      });
      if (items.length && urls[urls.length - 1] !== p.canonical) at('error', 'schema', 'breadcrumb', `the last item (${urls[urls.length - 1]}) is not the page`);
      const visible = p.inlineText;
      for (const item of items.slice(0, -1)) if (!fold(visible).includes(fold(item.name ?? ''))) at('warn', 'schema', 'breadcrumb-visible', `crumb "${item.name}" not visible on the page`);
    }
    if (types.includes('FAQPage')) {
      const text = fold(p.inlineText);
      const hidden = (Array.isArray(node.mainEntity) ? node.mainEntity : []).filter(q => !text.includes(fold(strip(q?.name ?? ''))) || !text.includes(fold(strip(q?.acceptedAnswer?.text ?? '')).slice(0, 60)));
      if (hidden.length) at('error', 'schema', 'faq-visible', `${hidden.length} FAQ question(s) not on the page`);
    }
    if (types.includes('SoftwareSourceCode')) {
      if (!node.name) at('error', 'schema', 'software', 'SoftwareSourceCode without name');
      if (!node.programmingLanguage) at('error', 'schema', 'software', 'SoftwareSourceCode without programmingLanguage');
      if (node.codeRepository && !String(node.codeRepository).startsWith('https://')) at('error', 'schema', 'software', 'codeRepository without https');
    }
  }
  for (const node of graph) for (const inner of deep(node)) if ('aggregateRating' in inner || typesOf(inner).some(t => ['AggregateRating', 'Review'].includes(t))) at('error', 'schema', 'no-unverified-rating', 'rating or review in the JSON-LD');
  if (p.path === '/' || p.path === '/pt-br/') {
    if (!graph.some(n => typesOf(n).includes('Organization'))) at('error', 'schema', 'organization', 'home without Organization');
    if (!graph.some(n => typesOf(n).includes('WebSite'))) at('error', 'schema', 'website', 'home without WebSite');
  }

  // aeo
  if (indexed && p.path !== '/' && p.path !== '/pt-br/') {
    const n = words(p.lead);
    if (!p.lead) at(sev, 'aeo', 'lead-missing', 'no first paragraph in <main>');
    else {
      if (n < LIMITS.leadWords[0] || n > LIMITS.leadWords[1]) at(sev, 'aeo', 'lead-words', `${n} words (${LIMITS.leadWords.join('-')}): "${p.lead.slice(0, 120)}"`);
      if (/—/.test(p.lead)) at(sev, 'aeo', 'lead-dash', `em dash in the first paragraph: "${p.lead.slice(0, 120)}"`);
      // The contrast sits in the very next clause: "X is not A, it is B". A list of
      // conditions ("it is not A, its B is C, it is D") is not that pattern, so the
      // negated part ends at the first clause mark.
      if (/(?:isn't|is not|not just)(?=[\s,])[^.,;:]{0,60}[.,;:]\s*(?:it's|it is)(?=[\s,.:;])|(?:não é)(?=[\s,])[^.,;:]{0,60}[.,;:]\s*é(?=[\s,.:;])/i.test(p.lead)) at(sev, 'aeo', 'lead-not-x-but-y', `"not X, it is Y" in the first paragraph: "${p.lead.slice(0, 120)}"`);
      if (/^(?:in|on) this (?:page|article|section|guide)|^(?:nesta|neste) (?:página|artigo|seção|guia)|^this (?:page|document) (?:describes|explains|lists)/i.test(p.lead)) at(sev, 'aeo', 'lead-meta-text', `the first paragraph announces the page: "${p.lead.slice(0, 80)}"`);
      if (p.leadHidden) at('error', 'aeo', 'lead-hidden', 'the first paragraph is inside <details>');
    }
  }
  if (words(p.text) > 300 && p.h2.length === 0) at('warn', 'aeo', 'h2-missing', `${words(p.text)} words without an H2`);
  const sig = s => new Set(fold(s.split(' | ')[0]).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4));
  const t = sig(p.title.replace(BRAND, ''));
  const h = sig(p.h1);
  if (t.size && h.size && ![...h].some(w => t.has(w))) at('warn', 'aeo', 'title-h1-mismatch', `title and H1 share no word: "${p.title}" / "${p.h1}"`);

  // claims (the portal's own copy)
  if (own) {
    const jsonText = graph.flatMap(n => [...deep(n)]).flatMap(o => ['name', 'description', 'headline'].map(k => (typeof o[k] === 'string' ? o[k] : ''))).join(' · ');
    const fields = { title: p.title, description: p.description, h1: p.h1, lead: p.lead, og: [og('og:title'), og('og:description'), og('og:image:alt')].filter(Boolean).join(' · '), jsonld: jsonText };
    for (const [rule, re] of FORBIDDEN_CLAIMS) {
      const field = Object.keys(fields).find(f => re.test(fields[f]));
      if (field) at('error', 'claims', rule, `${field}: "${fields[field].match(re)?.[0]}"`);
    }
  }

  // markdown twin
  if (p.kc) {
    const md = join(dirname(p.file), 'index.html.md');
    if (!existsSync(md)) at('error', 'markdown', 'missing', 'generated page without index.html.md');
    else {
      const first = readFileSync(md, 'utf8').split('\n').find(l => l.trim());
      if (!first?.startsWith('# ')) at('error', 'markdown', 'h1', 'index.html.md does not open with "# "');
      else if (fold(first.slice(2)) !== fold(p.h1)) at('warn', 'markdown', 'h1', `index.html.md opens with "${first.slice(2)}", the page with "${p.h1}"`);
    }
  }
}

// ---------- llms.txt ----------
function checkLlms(ctx) {
  const at = (sev, rule, msg) => add(sev, 'llms', rule, '/llms.txt', msg);
  const file = join(tree, 'llms.txt');
  if (!existsSync(file)) return at('error', 'missing', 'no /llms.txt');
  if (!existsSync(join(tree, 'llms-full.txt'))) at('warn', 'full-missing', 'no /llms-full.txt');
  const txt = readFileSync(file, 'utf8');
  const lines = txt.split('\n');
  const nonEmpty = lines.filter(l => l.trim());
  if (nonEmpty[0] !== `# ${LLMS_TITLE}`) at('error', 'h1', `the first line must be "# ${LLMS_TITLE}" (is "${nonEmpty[0] ?? ''}")`);
  if (lines.filter(l => /^# /.test(l)).length !== 1) at('error', 'h1', 'llms.txt must have exactly one "# " heading');
  if (!nonEmpty[1]?.startsWith('> ')) at('error', 'summary', 'the summary quote ("> ") must follow the heading');
  const summary = lines.filter(l => l.startsWith('> ')).map(l => l.slice(2)).join(' ');
  if (!/\bPHP\b/.test(summary)) at('error', 'summary', 'the summary does not say what the product is (PHP)');
  const intro = lines.slice(0, Math.max(0, lines.findIndex(l => l.startsWith('## ')))).join('\n');
  for (const [rule, re] of FORBIDDEN_CLAIMS) if (re.test(intro)) at('error', 'claims', `${rule} in the introduction`);
  if (/—/.test(intro)) at('error', 'dash', 'em dash in the introduction');
  if (txt.length > 100_000) at('warn', 'size', `${txt.length} bytes; the map should fit a short context`);
  let sitemapLink = false;
  for (const line of lines) {
    if (!line.startsWith('- ')) continue;
    const withoutLinks = line.replace(/\[[^\]]*\]\([^)]*\)/g, '');
    if (/https?:\/\//.test(withoutLinks)) at('error', 'bare-url', `URL outside a Markdown link: ${line.slice(0, 120)}`);
    for (const m of line.matchAll(/\[([^\]]*)\]\((https?:\/\/[^)]+)\)(?::\s*(.*))?$/g)) {
      const [, label, href, desc] = m;
      const target = fileFor(href);
      if (!target || !existsSync(target)) { at('error', 'link', `link that does not resolve in the tree: ${href}`); continue; }
      if (/\/sitemap-index\.xml$/.test(href)) sitemapLink = true;
      const page = ctx.pages.get(href);
      if (page && desc !== undefined) {
        if (desc.trim() !== page.description) at('error', 'description-drift', `${new URL(href).pathname}: the line says "${desc.trim().slice(0, 80)}", the page "${page.description.slice(0, 80)}"`);
        if (label !== page.h1) at('warn', 'label-drift', `${new URL(href).pathname}: label "${label}" vs H1 "${page.h1}"`);
      }
    }
  }
  if (!sitemapLink) at('warn', 'sitemap-link', 'the map does not list the sitemap');
}

// ---------- robots.txt and sitemap ----------
function robotsGroups(txt) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of txt.split('\n')) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (current && (key === 'allow' || key === 'disallow')) current.rules.push({ key, value });
    }
  }
  return groups;
}
function checkRobotsAndSitemap(ctx) {
  const at = (sev, rule, msg) => add(sev, 'robots', rule, '/robots.txt', msg);
  const file = join(tree, 'robots.txt');
  if (!existsSync(file)) at('error', 'missing', 'no /robots.txt');
  else {
    const txt = readFileSync(file, 'utf8');
    if (!new RegExp(`^Sitemap:\\s*${(SITE_URL + '/sitemap-index.xml').replace(/[.]/g, '\\.')}\\s*$`, 'mi').test(txt)) at('error', 'sitemap', `no "Sitemap: ${SITE_URL}/sitemap-index.xml"`);
    const groups = robotsGroups(txt);
    const groupFor = ua => groups.find(g => g.agents.includes(ua.toLowerCase())) ?? groups.find(g => g.agents.includes('*'));
    const blocked = ua => { const g = groupFor(ua); return !!g && g.rules.some(r => r.key === 'disallow' && r.value === '/') && !g.rules.some(r => r.key === 'allow' && r.value === '/'); };
    for (const bot of SEARCH_BOTS) if (blocked(bot)) at('error', 'search-bot-blocked', `${bot} has "Disallow: /"`);
    at('info', 'training-bots', `training crawlers (owner decision): ${TRAINING_BOTS.map(b => `${b}: ${blocked(b) ? 'blocked' : 'allowed'}`).join(', ')}`);
  }
  const index = join(tree, 'sitemap-index.xml');
  if (!existsSync(index)) return add('error', 'seo', 'sitemap-missing', '/sitemap-index.xml', 'no sitemap index');
  const children = [...readFileSync(index, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  const tomorrow = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
  for (const child of children) {
    const f = fileFor(child);
    if (!f || !existsSync(f)) { add('error', 'seo', 'sitemap-missing', '/sitemap-index.xml', `child sitemap missing: ${child}`); continue; }
    const xml = readFileSync(f, 'utf8');
    const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)];
    if (entries.length > SITEMAP_MAX_URLS) add('error', 'seo', 'sitemap-size', new URL(child).pathname, `${entries.length} URLs`);
    for (const [, loc, lastmod] of entries) {
      ctx.sitemap.set(loc, lastmod ?? '');
      if (lastmod && (!/^\d{4}-\d{2}-\d{2}/.test(lastmod) || lastmod.slice(0, 10) > tomorrow)) add('error', 'seo', 'sitemap-lastmod', new URL(loc).pathname, `lastmod "${lastmod}"`);
    }
  }
}

// ---------- run ----------
const ctx = { sitemap: new Map(), pages: new Map() };
checkRobotsAndSitemap(ctx);
const pages = [...walk(tree)].map(readPage).filter(Boolean);
for (const p of pages) ctx.pages.set(p.url, p);
for (const loc of ctx.sitemap.keys()) if (!ctx.pages.has(loc)) add('error', 'seo', 'sitemap-orphan', new URL(loc).pathname, 'sitemap URL without a built page');
for (const field of ['title', 'description']) {
  const seen = new Map();
  for (const p of pages) if (p[field] && !/noindex/i.test(p.robots)) seen.set(p[field], [...(seen.get(p[field]) ?? []), p]);
  for (const [value, list] of seen) if (list.length > 1) for (const p of list) add('error', 'seo', `duplicate-${field}`, p.path, `${field} on ${list.length} pages: "${value.slice(0, 90)}"`);
}
for (const p of pages) checkPage(p, ctx);
for (const p of pages)
  for (const alt of p.alternates) {
    if (alt.hreflang === 'x-default' || alt.href === p.canonical) continue;
    const other = ctx.pages.get(alt.href);
    if (!other) add('error', 'seo', 'hreflang-target', p.path, `hreflang ${alt.hreflang} points to a missing page: ${alt.href}`);
    else if (!other.alternates.some(a => a.href === p.canonical)) add('error', 'seo', 'hreflang-reciprocal', p.path, `${alt.href} does not link back`);
    else if (other.contentLang !== alt.hreflang) add('error', 'seo', 'hreflang-lang', p.path, `${alt.href} declares ${alt.hreflang} but its content is lang="${other.contentLang}"`);
  }
checkLlms(ctx);

const errors = findings.filter(f => f.sev === 'error');
const warns = findings.filter(f => f.sev === 'warn');
const notes = findings.filter(f => f.sev === 'info');
const out = [`SEARCH GATE · ${tree} · ${pages.length} pages`];
for (const cat of ['seo', 'share', 'schema', 'aeo', 'claims', 'markdown', 'llms', 'robots']) {
  const list = findings.filter(f => f.cat === cat && f.sev !== 'info');
  const e = list.filter(f => f.sev === 'error').length;
  out.push(`\n## ${cat} · ${e ? `${e} error(s)` : 'no errors'}${list.length - e ? ` · ${list.length - e} warning(s)` : ''}`);
  const byRule = new Map();
  for (const f of list) { const key = `${f.sev === 'error' ? 'ERROR' : 'warn'} ${cat}/${f.rule}`; byRule.set(key, [...(byRule.get(key) ?? []), f]); }
  for (const [rule, l] of [...byRule].sort((a, b) => (a[0] < b[0] ? -1 : 1))) out.push(`- ${rule}: ${l.length} · e.g. ${l[0].page} · ${l[0].msg.slice(0, 220)}`);
}
if (notes.length) out.push('\n## notes', ...notes.map(n => `- ${n.msg}`));
out.push(`\n${errors.length ? `${errors.length} error(s)` : 'no errors'} · ${warns.length} warning(s) · warnings do not fail`);
console.log(quiet ? out[out.length - 1] : out.join('\n'));
if (reportFile) {
  mkdirSync(dirname(reportFile), { recursive: true });
  writeFileSync(reportFile, JSON.stringify({ tree, pages: pages.length, errors: errors.length, warnings: warns.length, findings }, null, 2));
}
process.exitCode = errors.length ? 1 : 0;
