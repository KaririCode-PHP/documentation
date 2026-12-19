// The reviewed examples commit supplies executable renderer code and trusted markup.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { git, gitBlob } from './git.mjs';
import { admitJournalCatalog, verifyJourneyEvidence, verifyJourneyManifest } from '../journal-journey.mjs';

const journey = JSON.parse(readFileSync('docs/journal/checkout-journey.json', 'utf8'));
const fieldGuide = JSON.parse(readFileSync('docs/journal/field-guide-journeys.json', 'utf8'));
const additional = ['stock-last-unit', 'settlement-reconciliation', 'catalog-stale-price'].map(name =>
  JSON.parse(readFileSync('docs/journal/' + name + '-journey.json', 'utf8')));
for (const manifest of [journey, ...additional]) verifyJourneyManifest(manifest);

const { revision } = JSON.parse(readFileSync('registry/journal.json'));
if (!/^[0-9a-f]{40}$/.test(revision)) throw Error('Expected an examples commit SHA');
mkdirSync('.cache', { recursive: true });
const root = mkdtempSync('.cache/journal-');
try {
  git(root, ['init', '-q']);
  git(root, ['fetch', '--depth=1', 'https://github.com/KaririCode-PHP/examples.git', revision]);
  if (git(root, ['rev-parse', 'FETCH_HEAD']) !== revision) throw Error('Unexpected examples revision');
  git(root, ['checkout', '-q', '--detach', revision]);
  // KC-JRN-SPEC-001 X03: the journey cites evidence at its own pinned commit.
  for (const manifest of [journey, ...additional]) {
    const evidenceRevision = manifest.sourceRevision;
    if (evidenceRevision !== revision) {
      git(root, ['fetch', '--depth=1', 'https://github.com/KaririCode-PHP/examples.git', evidenceRevision]);
      if (git(root, ['rev-parse', 'FETCH_HEAD']) !== evidenceRevision) throw Error('Unexpected journey evidence revision');
    }
    const evidence = verifyJourneyEvidence(manifest, path => gitBlob(root, evidenceRevision, path));
    console.log('Journey evidence verified at ' + evidenceRevision.slice(0, 7) + ': ' + evidence.files + ' files, ' + evidence.cases + ' cases.');
  }
  const cwd = join(root, 'journal');
  const env = {};
  for (const key of ['PATH','HOME','HTTPS_PROXY','HTTP_PROXY','NO_PROXY','https_proxy','http_proxy','no_proxy','npm_config_cache','NODE_EXTRA_CA_CERTS']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const options = { cwd, stdio: 'inherit', env };
  execFileSync('npm', ['ci', '--ignore-scripts', '--omit=dev', '--no-audit', '--no-fund'], options);
  execFileSync(process.execPath, ['build.mjs'], options);
  const dist = join(cwd, 'dist');
  const catalog = JSON.parse(readFileSync(join(dist, 'catalog.json')));
  const assets = 'public/journal-assets';
  mkdirSync(assets, {recursive:true});
  for (const file of ['svg.min.js','player.js','licenses.txt','mono.woff2','sans.woff2','serif.woff2']) {
    copyFileSync(join(dist,file),join(assets,file));
  }
  const copyControls = existsSync(join(dist, 'copy.js'));
  if (copyControls) copyFileSync(join(dist, 'copy.js'), join(assets, 'copy.js'));
  else rmSync(join(assets, 'copy.js'), {force:true});
  const css = readFileSync(join(dist,'style.css'),'utf8');
  const start = css.indexOf('* {');
  if (start < 0) throw Error('Unexpected Journal stylesheet');
  writeFileSync(join(assets,'style.css'),css.slice(0,start)+'@scope (.journal-reader) {\n'+css.slice(start)+'\n}');
  if (!catalog.length) throw Error('Empty Journal');
  for (const entry of catalog) {
    const pair = catalog.filter(item => item.key === entry.key);
    if (pair.length !== 2 || !['en','pt-BR'].every(lang=>pair.some(item=>item.locale===lang))) {
      throw Error('Missing Journal translation for '+entry.key);
    }
    const prefix = entry.locale === 'en' ? '/journal/' : '/pt-br/journal/';
    entry.copyControls = copyControls;
    entry.url = prefix + entry.key + '/';
    // Starlight owns the page heading and the portal uses directory URLs.
    entry.body = entry.body.replace(/<h1>.*?<\/h1>/,'').replaceAll('<h3>', '<h2>').replaceAll('</h3>', '</h2>')
      .replace(/href="([a-z0-9-]+)\.html(#[^"]*)?"/g, (_,file,fragment) => {
        const target = catalog.find(x => x.locale === entry.locale && x.file === file+'.html');
        if (!target) throw Error('Unresolved article '+file);
        return 'href="'+prefix+target.key+'/'+(fragment ?? '')+'"';
      });
  }
  writeFileSync('generated-journal.json',JSON.stringify(admitJournalCatalog(catalog, journey, fieldGuide, revision, additional)));
} finally {
  rmSync(root, {recursive:true,force:true});
}
