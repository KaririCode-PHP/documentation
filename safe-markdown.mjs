import { resolveReference } from './content-experience.mjs';

// Resolve only against the generated, component/version-scoped source map.
export function safeMarkdown(options = {}) {
  return (tree,file={}) => {
    const path=String(file.path??'').replaceAll('\\','/');
    const marker='/src/content/docs/';
    const relative=path.includes(marker)?path.slice(path.lastIndexOf(marker)+marker.length):path.replace(/^src\/content\/docs\//,'');
    const context=Object.hasOwn(options.contexts??{},relative)?options.contexts[relative]:null;
    const imageUrls=new Set(Object.values(context?.assets??{}));
    const definitions=new Map();
    function collect(node){
      if(node.type==='definition')definitions.set(String(node.identifier).toLowerCase(),node.url);
      for(const child of node.children??[])collect(child);
    }
    collect(tree);
    function label(child){return {type:'text',value:child.alt??(child.children??[]).map(c=>c.value??'').join('')}}
    function walk(node) {
      if (!Array.isArray(node.children)) return;
      node.children = node.children.flatMap(child => {
        if (child.type === 'html') return [{ type: 'text', value: child.value }];
        if (child.type === 'definition') return [];
        if(child.type==='linkReference'||child.type==='imageReference'){
          const url=definitions.get(String(child.identifier).toLowerCase());
          if(!url)return [label(child)];
          child={...child,type:child.type==='linkReference'?'link':'image',url};
        }
        if(child.type==='image'){
          const url=resolveReference(child.url,context,true);
          return url&&imageUrls.has(url)&&/^\/portal-assets\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(url)?[{...child,url}]:[label(child)];
        }
        if (child.type === 'link') {
          const url=resolveReference(child.url,context)??String(child.url??'');
          const validComponent=/^\/components\/[a-z0-9_.\/-]+\/?(?:#[^\s\\]*)?$/i.test(url)&&!url.split('#')[0].split('/').some(s=>s==='.'||s==='..');
          if (!/^\/architecture-explorer\/(?:#[a-zA-Z0-9_.%:-]+)?$/.test(url)&&!url.startsWith('#')&&!/^https:\/\/[^\s\\]+$/i.test(url)&&!validComponent)return [label(child)];
          child={...child,url};
        }
        walk(child);
        return [child];
      });
    }
    walk(tree);
    normalizeHeadings(tree);
    markLinkRows(tree);
    markTasks(tree);
  };
}

// A task list ("- [x] done") renders as disabled checkboxes with no name
// (WCAG 4.1.2, 1.3.1). The state becomes text a screen reader reads: ☑ done,
// ☐ to do, and the item is an ordinary list item.
export function markTasks(tree) {
  const visit = node => {
    for (const child of node.children ?? []) {
      if (child.type === 'listItem' && typeof child.checked === 'boolean') {
        const mark = { type: 'text', value: child.checked ? '☑ ' : '☐ ' };
        const first = child.children?.[0];
        if (first?.type === 'paragraph') first.children = [mark, ...(first.children ?? [])];
        else child.children = [{ type: 'paragraph', children: [mark] }, ...(child.children ?? [])];
        child.checked = null;
      }
      visit(child);
    }
  };
  visit(tree);
}

// A paragraph made only of links (a README badge row: "CI · PHP 8.4 · License")
// is not text with links inside a sentence, so WCAG 2.5.8 asks 24 px targets or
// spacing there. The class lets the stylesheet give each link its own target.
export function markLinkRows(tree) {
  const visit = node => {
    for (const child of node.children ?? []) {
      if (child.type === 'paragraph') {
        const parts = (child.children ?? []).filter(c => !(c.type === 'text' && !String(c.value).replace(/[\s|·•,-]/g, '')));
        if (parts.length >= 2 && parts.every(c => c.type === 'link')) {
          child.data = { ...child.data, hProperties: { ...child.data?.hProperties, className: ['kc-link-row'] } };
        }
      } else visit(child);
    }
  };
  visit(tree);
}

// The page renders its own <h1> (the document title), so a heading in the body
// starts at level 2 and never skips a level going down (WCAG 1.3.1): "# A" then
// "### B" becomes h2 then h3. Order, text and anchors stay as written.
export function normalizeHeadings(tree) {
  let previous = 1;
  const visit = node => {
    for (const child of node.children ?? []) {
      if (child.type === 'heading') {
        child.depth = Math.max(2, Math.min(child.depth, previous + 1));
        previous = child.depth;
      } else visit(child);
    }
  };
  visit(tree);
}
