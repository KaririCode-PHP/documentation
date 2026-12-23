// Starlight route middleware: the search, sharing and structured-data head of
// every page, from one source of truth (site-identity.mjs; seo-pages.mjs via
// frontmatter; portal-pages.mjs). Runs once per page at build time.
//
// Per page it sets the language of <html> and <main>, the <title> by the
// title rule, the meta description, robots, Open Graph and the large X card,
// hreflang for translated pages, one JSON-LD @graph and, for generated
// documentation pages, the Markdown alternate (llmstxt.org convention).
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { absolute, fitTitle, jsonLdGraph, jsonLdText, langOf, socialTags, translationOf } from '../site-identity.mjs';
import { portalPage } from '../portal-pages.mjs';

// The interface of Starlight on the Portuguese pages, which its single locale leaves in English.
const INTERFACE: Record<string, string> = {
  'skipLink.label': 'Pular para o conteúdo',
  'menuButton.accessibleLabel': 'Menu',
  'sidebarNav.accessibleLabel': 'Principal',
  'tableOfContents.onThisPage': 'Nesta página',
  'tableOfContents.overview': 'Visão geral',
  'search.label': 'Buscar na documentação…',
  'search.ctrlKey': 'Ctrl',
  'search.cancelLabel': 'Cancelar',
};

type Tag = { tag: string; attrs?: Record<string, string | boolean | undefined>; content?: string };
type Lang = 'en' | 'pt-BR';
type SearchMetadata = { title: string; kind: string; format: string; package: string; version: string; lang: Lang; crumbs: { name: string; path: string }[] };

/** Starlight defaults replaced here: title, description, robots, Open Graph, the X card and hreflang. */
const REPLACED = new Set(['og:title', 'og:type', 'og:url', 'og:locale', 'og:description', 'og:site_name', 'twitter:card', 'description', 'robots']);
const replaced = (t: Tag) =>
  t.tag === 'title' ||
  REPLACED.has(String(t.attrs?.property ?? t.attrs?.name ?? '')) ||
  (t.tag === 'link' && t.attrs?.rel === 'alternate' && Boolean(t.attrs?.hreflang));

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const path = context.url.pathname.endsWith('/') ? context.url.pathname : context.url.pathname + '/';
  const data = route.entry.data as { title: string; description?: string; kc?: SearchMetadata };
  const kc = data.kc;
  const page = portalPage(path);
  // Two languages per page, as Starlight models them: the interface (the <html>
  // lang, decided by the path) and the content (the <main> lang). They differ only
  // for a translated document published under an English path.
  const ui: Lang = page?.lang ?? langOf(path);
  const lang: Lang = kc?.lang ?? ui;
  const noindex = Boolean(page?.noindex);
  const canonical = noindex ? undefined : absolute(path);

  route.lang = ui;
  if (ui === 'pt-BR') {
    const { t } = context.locals;
    context.locals.t = Object.assign((key: string, options?: object) => INTERFACE[key] ?? t(key as never, options as never), t) as typeof t;
    const top = route.toc?.items[0];
    if (top?.slug === '_top') top.text = INTERFACE['tableOfContents.overview'];
  }
  route.entryMeta = { ...route.entryMeta, lang };

  const title = kc?.title ?? page?.title ?? fitTitle([data.title]);
  const description = data.description ?? page?.description ?? '';
  const heading = page?.heading ?? data.title;

  const head = (route.head as Tag[]).filter((t) => !replaced(t) && !(noindex && t.tag === 'link' && t.attrs?.rel === 'canonical'));
  head.push({ tag: 'title', content: title.replace(/&/g, '&amp;').replace(/</g, '&lt;') });
  head.push({ tag: 'meta', attrs: { name: 'description', content: description } });
  head.push({ tag: 'meta', attrs: { name: 'robots', content: noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1' } });
  for (const [attr, key, content] of socialTags({ canonical, title, description, lang, type: page?.type ?? 'article' })) {
    head.push({ tag: 'meta', attrs: { [attr]: key, content } });
  }

  const translation = translationOf(path);
  if (translation && canonical) {
    const pair: Record<string, string> = { [lang]: canonical, [translation.lang]: absolute(translation.path) };
    head.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: 'en', href: pair.en } });
    head.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: 'pt-BR', href: pair['pt-BR'] } });
    head.push({ tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: pair.en } });
  }
  if (kc && canonical) head.push({ tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: path + 'index.html.md' } });

  if (!noindex) {
    const software = kc?.kind === 'overview' && kc.format === 'navigation' ? kc.package : null;
    const doc = jsonLdGraph({ path, lang, heading, description, crumbs: kc?.crumbs ?? page?.crumbs ?? null, software });
    head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: jsonLdText(doc) });
  }
  route.head = head as typeof route.head;
});
