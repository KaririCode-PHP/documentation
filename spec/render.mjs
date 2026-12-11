// Page templates of spec.kariricode.org: the English overview around the master
// index, one page per module, the Portuguese landing page and the 404, plus the
// Markdown twin of each page. Same header, footer, help links and Stitch classes
// as arfa.kariricode.org; no script and no inline style anywhere.

import { escape, linkRefs } from './markdown.mjs';
import { MODULES, SHORT_COMMIT, SOURCE, UI, VERSION } from './content.mjs';

/** Inline syntax of the site's own strings: `code`, [label](url) and **strong**; §N and E-NNN become links. */
export function inline(text, refs, attrs = '') {
  let out = '';
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  const source = String(text);
  for (const m of source.matchAll(pattern)) {
    out += linkRefs(source.slice(last, m.index), refs, attrs);
    if (m[1] !== undefined) out += `<code>${escape(m[1])}</code>`;
    else if (m[2] !== undefined) out += `<a href="${escape(m[3])}">${inline(m[2], null)}</a>`;
    else out += `<strong>${inline(m[4], refs, attrs)}</strong>`;
    last = m.index + m[0].length;
  }
  return out + linkRefs(source.slice(last), refs, attrs);
}

/** The same text without inline syntax. */
export const plainText = text => String(text).replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');

export const moduleLabel = m => (m.part.startsWith('Part') ? `${m.part}: ${m.h1}` : m.h1);

// ---------- shared pieces ----------

function header(ui, { assets, home }) {
  return `<a class="kc-skip" href="#content">${escape(ui.skip)}</a>
<header class="kc-top">
<div class="kc-wrap kc-top__row">
<a class="kc-brand" href="${ui.home}"><picture><source srcset="${assets.logoLight}" media="(prefers-color-scheme: light)"><img src="${assets.logoDark}" alt="${escape(ui.logoAlt)}" width="440" height="160"></picture></a>
<a class="kc-site" href="${home}">${escape(ui.site)}</a>
<nav class="kc-nav" aria-label="${escape(ui.mainNav)}"><ul>
${ui.nav.map(([href, label]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('\n')}
<li><a href="${ui.otherLanguage.href}" hreflang="${ui.otherLanguage.lang}" lang="${ui.otherLanguage.lang}">${escape(ui.otherLanguage.label)}</a></li>
</ul></nav>
</div>
</header>`;
}

function footer(ui) {
  return `<footer class="kc-foot">
<div class="kc-wrap">
<p>${inline(ui.footer, null)}</p>
<nav aria-label="${escape(ui.helpNav)}"><ul>
${ui.help.map(([href, label]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('\n')}
</ul></nav>
</div>
</footer>`;
}

function crumbs(ui, items) {
  return `<nav class="kc-crumbs" aria-label="${escape(ui.breadcrumb)}"><ol>
${items.map(([href, name], i) => `<li><a href="${href}"${i === items.length - 1 ? ' aria-current="page"' : ''}>${escape(name)}</a></li>`).join('\n')}
</ol></nav>`;
}

/** Every module, as the card beside the title; the current one is marked. */
function modulesCard(ui, current, { english = false } = {}) {
  const lang = english ? ' hreflang="en" lang="en"' : '';
  return `<nav class="kc-hero__card" aria-labelledby="kc-modules-title">
<p class="kc-hero__card-title" id="kc-modules-title">${escape(ui.modules)}</p>
<ol>
${MODULES.map(m => `<li><a href="${m.path}"${m.path === current ? ' aria-current="page"' : ''}${lang}><span class="kc-chip">${m.code}</span><span>${escape(moduleLabel(m))}</span></a></li>`).join('\n')}
</ol>
</nav>`;
}

function facts(list, refs) {
  return `<dl class="kc-facts">
${list.map(([k, v]) => `<div><dt>${escape(k)}</dt><dd>${inline(v, refs)}</dd></div>`).join('\n')}
</dl>`;
}

function toc(ui, sections, { nested = false } = {}) {
  const item = s => `<li><a href="#${s.id}">${escape(s.heading)}</a>${nested && s.children?.length ? `<ol>${s.children.map(c => `<li><a href="#${c.id}">${escape(c.heading)}</a></li>`).join('')}</ol>` : ''}</li>`;
  return `<nav class="kc-toc" aria-labelledby="kc-toc-title"><p class="kc-toc__title" id="kc-toc-title">${escape(ui.toc)}</p><ol>
${sections.map(item).join('\n')}
</ol></nav>`;
}

function document(lang, head, body) {
  return `<!doctype html>
<html lang="${lang}" dir="ltr">
<head>
${head.join('\n')}
</head>
<body>
${body}
</body>
</html>
`;
}

const section = s => `<section aria-labelledby="${s.id}">
<h2 id="${s.id}">${s.html}</h2>
${s.blocks.join('\n')}
</section>`;

// ---------- pages ----------

/** A module page: its text, sections and colophon from the source, the site's summary above. */
export function modulePage(module, rendered, { head, assets, refs, prev, next }) {
  const ui = UI.en;
  const nested = rendered.sections.length < 3;
  const pager = `<nav class="kc-pager" aria-label="${escape(ui.pager)}"><ul>
${prev ? `<li><a href="${prev.path}" rel="prev"><small>${escape(ui.previous)}</small><span>${escape(prev.label)}</span></a></li>` : ''}
${next ? `<li class="kc-pager__next"><a href="${next.path}" rel="next"><small>${escape(ui.next)}</small><span>${escape(next.label)}</span></a></li>` : ''}
</ul></nav>`;
  return document('en', head, `${header(ui, { assets, home: '/' })}
<main id="content" tabindex="-1">
<div class="kc-hero">
<div class="kc-wrap">
${crumbs(ui, [...ui.crumbs, [module.path, module.h1]])}
<div class="kc-hero__grid">
<div>
<p class="kc-eyebrow">KaririCode Specification ${VERSION} · ${escape(module.part)} · ${escape(module.sections)}</p>
<h1>${escape(module.h1)}</h1>
<p class="kc-lede">${inline(module.lede, null)}</p>
</div>
${modulesCard(ui, module.path)}
</div>
${facts([
    [ui.facts.sections, module.sections],
    [ui.facts.version, `${VERSION} (ARFA ${SOURCE.arfa})`],
    [ui.facts.source, `\`spec/${module.file}\` at \`${SHORT_COMMIT}\``],
    [ui.facts.markdown, `[index.html.md](${module.path}index.html.md)`],
  ], null)}
</div>
</div>
<div class="kc-wrap kc-layout">
${toc(ui, rendered.sections, { nested })}
<article class="kc-article">
${rendered.intro ? `<div class="kc-intro">\n${rendered.intro}\n</div>` : ''}
${rendered.sections.map(section).join('\n')}
${rendered.colophon ? `<div class="kc-colophon">\n${rendered.colophon}\n</div>` : ''}
${pager}
</article>
</div>
</main>
${footer(ui)}`);
}

/** The English overview: the master index (00-README.md) with the site's summary above it. */
export function overviewPage(page, rendered, { head, assets, refs }) {
  const ui = UI.en;
  const about = {
    id: page.about.id,
    heading: page.about.heading,
    html: escape(page.about.heading),
    blocks: page.about.blocks.map(b => `<p>${inline(b.p, refs)}</p>`),
  };
  const sections = [...rendered.sections, about];
  return document('en', head, `${header(ui, { assets, home: '/' })}
<main id="content" tabindex="-1">
<div class="kc-hero">
<div class="kc-wrap">
${crumbs(ui, ui.crumbs)}
<div class="kc-hero__grid">
<div>
<p class="kc-eyebrow">${escape(page.eyebrow)}</p>
<h1>${escape(page.h1)}</h1>
<p class="kc-lede">${inline(page.lede, null)}</p>
<p class="kc-cta">${page.cta.map(([href, label], i) => `<a class="kc-button${i ? ' kc-button--ghost' : ''}" href="${href}">${escape(label)}</a>`).join(' ')}</p>
</div>
${modulesCard(ui, page.path)}
</div>
${facts(page.facts, null)}
</div>
</div>
<div class="kc-wrap kc-layout">
${toc(ui, sections)}
<article class="kc-article">
${rendered.intro ? `<div class="kc-intro">\n${rendered.intro}\n</div>` : ''}
${sections.map(section).join('\n')}
${rendered.colophon ? `<div class="kc-colophon">\n${rendered.colophon}\n</div>` : ''}
</article>
</div>
</main>
${footer(ui)}`);
}

function ptBlock(b, refs) {
  const en = ' hreflang="en"';
  if (b.p) return `<p>${inline(b.p, refs, en)}</p>`;
  if (b.code) return `<figure class="kc-code"><figcaption>${inline(b.code.label, null)}</figcaption><pre><code class="language-${escape(b.code.lang)}">${escape(b.code.text)}</code></pre></figure>`;
  if (b.modules) {
    const ui = UI['pt-BR'];
    const head = ['Módulo (em inglês)', 'O que cobre', 'Seções'];
    const rows = MODULES.map(m => `<tr role="row"><th scope="row" role="rowheader"><a href="${m.path}" hreflang="en" lang="en">${escape(moduleLabel(m))}</a></th><td role="cell" data-label="${head[1]}"><span class="kc-cell">${escape(m.pt.covers)}</span></td><td role="cell" data-label="${head[2]}"><span class="kc-cell">${inline(m.sections.replace(' to ', ' a '), refs, en)}</span></td></tr>`).join('\n');
    return `<div class="kc-scroll" role="region" aria-label="${escape(ui.tableRegion)}: Os módulos" tabindex="0">
<table role="table"><caption class="kc-sr-only">Os módulos</caption>
<thead role="rowgroup"><tr role="row">${head.map(h => `<th scope="col" role="columnheader">${escape(h)}</th>`).join('')}</tr></thead>
<tbody role="rowgroup">
${rows}
</tbody></table>
</div>`;
  }
  throw new Error('unknown block ' + JSON.stringify(Object.keys(b)));
}

/** The Portuguese landing page. */
export function overviewPtPage(page, { head, assets, refs }) {
  const ui = UI['pt-BR'];
  const sections = page.sections.map(s => ({ id: s.id, heading: s.heading, html: escape(s.heading), blocks: s.blocks.map(b => ptBlock(b, refs)) }));
  return document('pt-BR', head, `${header(ui, { assets, home: '/pt-br/' })}
<main id="content" tabindex="-1">
<div class="kc-hero">
<div class="kc-wrap">
${crumbs(ui, ui.crumbs)}
<div class="kc-hero__grid">
<div>
<p class="kc-eyebrow">${escape(page.eyebrow)}</p>
<h1>${escape(page.h1)}</h1>
<p class="kc-lede">${inline(page.lede, null)}</p>
<p class="kc-cta">${page.cta.map(([href, label], i) => `<a class="kc-button${i ? ' kc-button--ghost' : ''}" href="${href}"${href.startsWith('/') && !href.startsWith('/pt-br/') ? ' hreflang="en"' : ''}>${escape(label)}</a>`).join(' ')}</p>
</div>
${modulesCard(ui, page.path, { english: true })}
</div>
${facts(page.facts, null)}
</div>
</div>
<div class="kc-wrap kc-layout">
${toc(ui, sections)}
<article class="kc-article">
${sections.map(section).join('\n')}
</article>
</div>
</main>
${footer(ui)}`);
}

/** The page for any missing address (noindex). */
export function notFoundPage({ head, assets }) {
  const ui = UI.en;
  const links = [
    ['/', 'The KaririCode Specification, overview in English'],
    ['/pt-br/', 'A KaririCode Specification, apresentação em português', 'pt-BR'],
    ...MODULES.map(m => [m.path, moduleLabel(m)]),
    ['https://kariricode.org/', 'KaririCode documentation'],
  ];
  return document('en', head, `${header(ui, { assets, home: '/' })}
<main id="content" tabindex="-1">
<div class="kc-wrap kc-missing">
<h1>Page not found</h1>
<p>This address is not part of the KaririCode Specification site. The specification is split into the modules below; section numbers (§N) are global across all of them.</p>
<ul>${links.map(([href, label, lang]) => `<li><a href="${href}"${lang ? ` hreflang="${lang}" lang="${lang}"` : ''}>${escape(label)}</a></li>`).join('')}</ul>
</div>
</main>
${footer(ui)}`);
}

// ---------- Markdown twins ----------

/** The module as published: its source without the first heading, under the page's H1. */
export function moduleMarkdown(module, source, canonical) {
  const body = source.replace(/^# .*\n+/, '').trim();
  return [
    `# ${module.h1}`,
    `KaririCode Specification ${VERSION}, ${module.part} (${module.sections}). ${module.lede}`,
    `Canonical page: <${canonical}>. Source: \`spec/${module.file}\` at commit \`${SOURCE.commit}\`; the text below is that file without its first heading.`,
    body,
  ].join('\n\n') + '\n';
}

export function overviewMarkdown(page, source, { canonical, other, absolute }) {
  const body = source.replace(/^# .*\n+/, '').trim();
  return [
    `# ${page.h1}`,
    `${page.eyebrow}. ${page.lede}`,
    page.facts.map(([k, v]) => `- **${k}**: ${v}`).join('\n'),
    `Canonical page: <${canonical}>. Also in Portuguese: <${other}>.`,
    '## Module pages',
    MODULES.map(m => `- [${moduleLabel(m)}](${absolute(m.path)}): ${m.description}`).join('\n'),
    body,
    `## ${page.about.heading}`,
    ...page.about.blocks.map(b => b.p),
  ].join('\n\n') + '\n';
}

export function overviewPtMarkdown(page, { canonical, other, absolute }) {
  const out = [
    `# ${page.h1}`,
    `${page.eyebrow}. ${page.lede}`,
    page.facts.map(([k, v]) => `- **${k}**: ${v}`).join('\n'),
    `Página canônica: <${canonical}>. Também em inglês: <${other}>.`,
  ];
  for (const s of page.sections) {
    out.push(`## ${s.heading}`);
    for (const b of s.blocks) {
      if (b.p) out.push(b.p);
      else if (b.code) out.push(`${b.code.label}:\n\n\`\`\`${b.code.lang}\n${b.code.text}\n\`\`\``);
      else if (b.modules) out.push(MODULES.map(m => `- [${moduleLabel(m)}](${absolute(m.path)}) (em inglês, ${m.sections.replace(' to ', ' a ')}): ${m.pt.covers}.`).join('\n'));
    }
  }
  return out.join('\n\n') + '\n';
}
