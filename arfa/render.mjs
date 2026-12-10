// Renders a page of arfa.kariricode.org from its content module, twice: as HTML
// and as the Markdown twin (index.html.md). Both come from the same blocks, so
// the version read by people and the one read by language models cannot drift.

const ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escape = value => String(value ?? '').replace(/[&<>"]/g, c => ESCAPE[c]);

/** Inline syntax: `code`, [label](url) and **strong**, everything else escaped. */
export function inline(text) {
  let out = '';
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (const m of String(text).matchAll(pattern)) {
    out += escape(text.slice(last, m.index));
    if (m[1] !== undefined) out += `<code>${escape(m[1])}</code>`;
    else if (m[2] !== undefined) out += `<a href="${escape(m[3])}">${inline(m[2])}</a>`;
    else out += `<strong>${inline(m[4])}</strong>`;
    last = m.index + m[0].length;
  }
  return out + escape(String(text).slice(last));
}

/** The same text without inline syntax (titles, alt text, captions read as plain text). */
export const plain = text => String(text).replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');

const slug = text => plain(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- HTML blocks ----------

function table(t, ui) {
  // Explicit roles keep the table a table for assistive technology when a narrow
  // screen lays the rows out as cards (CSS display changes drop it in some browsers).
  const head = t.head.map(h => `<th scope="col" role="columnheader">${inline(h)}</th>`).join('');
  const rows = t.rows.map(r => `<tr role="row"><th scope="row" role="rowheader">${inline(r[0])}</th>${r.slice(1).map((c, i) => `<td role="cell" data-label="${escape(plain(t.head[i + 1]))}">${inline(c)}</td>`).join('')}</tr>`).join('\n');
  // A region with a name and a tab stop: when the table is wider than the screen it scrolls on its own, never the page.
  return `<div class="kc-scroll" role="region" aria-label="${escape(ui.tableRegion + ': ' + plain(t.caption))}" tabindex="0">
<table role="table"><caption>${inline(t.caption)}</caption>
<thead role="rowgroup"><tr role="row">${head}</tr></thead>
<tbody role="rowgroup">
${rows}
</tbody></table>
</div>`;
}

const list = (tag, items) => `<${tag}>${items.map(i => `<li>${inline(i)}</li>`).join('\n')}</${tag}>`;

function block(b, ui) {
  if (b.p) return `<p>${inline(b.p)}</p>`;
  if (b.h3) return `<h3 id="${slug(b.h3)}">${inline(b.h3)}</h3>`;
  if (b.ul) return list('ul', b.ul);
  if (b.ol) return list('ol', b.ol);
  if (b.table) return table(b.table, ui);
  if (b.code) return `<figure class="kc-code"><figcaption>${inline(b.code.label)}</figcaption><pre><code>${escape(b.code.text)}</code></pre></figure>`;
  if (b.columns) return `<div class="kc-columns">${b.columns.map(c => `<div class="kc-column"><h3>${inline(c.heading)}</h3>${list('ul', c.ul)}</div>`).join('\n')}</div>`;
  if (b.principles) return `<ol class="kc-principles">${b.principles.map(p => `<li class="kc-principle" id="${p.code.toLowerCase()}">
<h3><span class="kc-chip">${p.code}</span> ${escape(p.name)}</h3>
<pre><code>${escape(p.formal)}</code></pre>
<p>${inline(p.text)}</p>
</li>`).join('\n')}</ol>`;
  if (b.flow) return `<figure class="kc-flow" aria-label="${escape(b.flow.label)}">
<ol>${b.flow.layers.map(l => `<li><strong class="kc-flow__name">${escape(l.name)}</strong><span class="kc-flow__detail">${escape(l.detail)}</span><span class="kc-flow__role">${inline(l.role)}</span></li>`).join('\n')}</ol>
<p class="kc-flow__feedback">${inline(b.flow.feedback)}</p>
</figure>`;
  // A plain box: an <aside> with a name would become a complementary landmark inside the article.
  if (b.note) return `<div class="kc-note"><p class="kc-note__title">${inline(b.note.title)}</p>${b.note.ul ? list('ul', b.note.ul) : `<p>${inline(b.note.text)}</p>`}</div>`;
  if (b.faq) return `<div class="kc-faq">${b.faq.map(f => `<h3>${inline(f.q)}</h3>\n<p>${inline(f.a)}</p>`).join('\n')}</div>`;
  throw new Error('unknown block ' + JSON.stringify(Object.keys(b)));
}

// ---------- Markdown blocks ----------

const mdCell = text => String(text).replace(/\|/g, '\\|');
function mdBlock(b) {
  if (b.p) return b.p;
  if (b.h3) return `### ${b.h3}`;
  if (b.ul) return b.ul.map(i => `- ${i}`).join('\n');
  if (b.ol) return b.ol.map((i, k) => `${k + 1}. ${i}`).join('\n');
  if (b.table) return `**${b.table.caption}**\n\n| ${b.table.head.map(mdCell).join(' | ')} |\n|${b.table.head.map(() => '---').join('|')}|\n${b.table.rows.map(r => `| ${r.map(mdCell).join(' | ')} |`).join('\n')}`;
  if (b.code) return `${b.code.label}:\n\n\`\`\`${b.code.lang}\n${b.code.text}\n\`\`\``;
  if (b.columns) return b.columns.map(c => `### ${c.heading}\n\n${c.ul.map(i => `- ${i}`).join('\n')}`).join('\n\n');
  if (b.principles) return b.principles.map(p => `### ${p.code}: ${p.name}\n\n\`\`\`text\n${p.formal}\n\`\`\`\n\n${p.text}`).join('\n\n');
  if (b.flow) return `${b.flow.layers.map((l, k) => `${k + 1}. **${l.name}** (${l.detail}): ${l.role}`).join('\n')}\n\n${b.flow.feedback}`;
  if (b.note) return `> **${b.note.title}**\n>\n${b.note.ul ? b.note.ul.map(i => `> - ${i}`).join('\n') : `> ${b.note.text}`}`;
  if (b.faq) return b.faq.map(f => `### ${f.q}\n\n${f.a}`).join('\n\n');
  throw new Error('unknown block ' + JSON.stringify(Object.keys(b)));
}

// ---------- Pages ----------

/** The Markdown twin: opens with the H1, then the lead, the facts and every section. */
export function markdown(page, { canonical, other }) {
  const out = [
    `# ${page.h1}`,
    `${page.eyebrow}. ${page.lede}`,
    page.facts.map(([k, v]) => `- **${k}**: ${v}`).join('\n'),
    `${page.lang === 'en' ? 'Canonical page' : 'Página canônica'}: <${canonical}>. ${page.lang === 'en' ? 'Also in Portuguese' : 'Também em inglês'}: <${other}>.`,
  ];
  for (const s of page.sections) out.push(`## ${s.heading}`, ...s.blocks.map(mdBlock));
  return out.join('\n\n') + '\n';
}

/** The five principles at a glance, beside the title: their names, linked to their cards. */
function principlesCard(page) {
  const section = page.sections.find(s => s.blocks.some(b => b.principles));
  const { principles } = section.blocks.find(b => b.principles);
  return `<div class="kc-hero__card">
<p class="kc-hero__card-title" id="kc-principles-title">${escape(section.heading)}</p>
<ol aria-labelledby="kc-principles-title">
${principles.map(p => `<li><a href="#${p.code.toLowerCase()}"><span class="kc-chip">${p.code}</span><span>${escape(p.name)}</span></a></li>`).join('\n')}
</ol>
</div>`;
}

function header(page) {
  const { ui } = page;
  return `<a class="kc-skip" href="#content">${escape(ui.skip)}</a>
<header class="kc-top">
<div class="kc-wrap kc-top__row">
<a class="kc-brand" href="${page.lang === 'en' ? 'https://kariricode.org/' : 'https://kariricode.org/pt-br/'}"><picture><source srcset="${page.assets.logoLight}" media="(prefers-color-scheme: light)"><img src="${page.assets.logoDark}" alt="${escape(ui.logoAlt)}" width="440" height="160"></picture></a>
<a class="kc-site" href="${page.path}">ARFA</a>
<nav class="kc-nav" aria-label="${escape(ui.mainNav)}"><ul>
${ui.nav.map(([href, label]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('\n')}
<li><a href="${ui.otherLanguage.href}" hreflang="${ui.otherLanguage.lang}" lang="${ui.otherLanguage.lang}">${escape(ui.otherLanguage.label)}</a></li>
</ul></nav>
</div>
</header>`;
}

function footer(page) {
  const { ui } = page;
  return `<footer class="kc-foot">
<div class="kc-wrap">
<p>${inline(ui.footer)}</p>
<nav aria-label="${escape(ui.helpNav)}"><ul>
${ui.help.map(([href, label]) => `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('\n')}
</ul></nav>
</div>
</footer>`;
}

/** A full HTML document. `head` is the list of extra head lines (SEO, sharing, JSON-LD). */
export function htmlPage(page, { head }) {
  const { ui } = page;
  const toc = page.sections.map(s => `<li><a href="#${s.id}">${escape(s.heading)}</a></li>`).join('\n');
  const sections = page.sections.map(s => `<section aria-labelledby="${s.id}">
<h2 id="${s.id}">${inline(s.heading)}</h2>
${s.blocks.map(b => block(b, ui)).join('\n')}
</section>`).join('\n');
  return `<!doctype html>
<html lang="${page.lang}" dir="ltr">
<head>
${head.join('\n')}
</head>
<body>
${header(page)}
<main id="content" tabindex="-1">
<div class="kc-hero">
<div class="kc-wrap">
<nav class="kc-crumbs" aria-label="${escape(ui.breadcrumb)}"><ol>
${ui.crumbs.map(([href, name], i) => `<li><a href="${href}"${i === ui.crumbs.length - 1 ? ' aria-current="page"' : ''}>${escape(name)}</a></li>`).join('\n')}
</ol></nav>
<div class="kc-hero__grid">
<div>
<p class="kc-eyebrow">${escape(page.eyebrow)}</p>
<h1>${escape(page.h1)}</h1>
<p class="kc-lede">${inline(page.lede)}</p>
<p class="kc-cta">${page.cta.map(([href, label], i) => `<a class="kc-button${i ? ' kc-button--ghost' : ''}" href="${href}">${escape(label)}</a>`).join(' ')}</p>
</div>
${principlesCard(page)}
</div>
<dl class="kc-facts">
${page.facts.map(([k, v]) => `<div><dt>${escape(k)}</dt><dd>${inline(v)}</dd></div>`).join('\n')}
</dl>
</div>
</div>
<div class="kc-wrap kc-layout">
<nav class="kc-toc" aria-labelledby="kc-toc-title"><p class="kc-toc__title" id="kc-toc-title">${escape(ui.toc)}</p><ol>
${toc}
</ol></nav>
<article class="kc-article">
${sections}
</article>
</div>
</main>
${footer(page)}
</body>
</html>
`;
}

/** The page served for any missing address (noindex), with the same header and help links. */
export function notFoundPage(page, { head, text }) {
  return `<!doctype html>
<html lang="${page.lang}" dir="ltr">
<head>
${head.join('\n')}
</head>
<body>
${header(page)}
<main id="content" tabindex="-1">
<div class="kc-wrap kc-missing">
<h1>${escape(text.h1)}</h1>
<p>${inline(text.p)}</p>
<ul>${text.links.map(([href, label, lang]) => `<li><a href="${href}"${lang ? ` hreflang="${lang}" lang="${lang}"` : ''}>${escape(label)}</a></li>`).join('')}</ul>
</div>
</main>
${footer(page)}
</body>
</html>
`;
}
