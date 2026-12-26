import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inventory } from './site-integrity.mjs';

const auditor = fileURLToPath(new URL('./a11y-browser.mjs', import.meta.url));
const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Example</title>'
  + '</head><body><main><h1>Example</h1><p>Accessible text.</p></main></body></html>';

async function fixture(run) {
  const workspace = await mkdtemp(join(tmpdir(), 'portal-a11y-proof-'));
  try {
    const site = join(workspace, 'site');
    await mkdir(site);
    const report = join(workspace, 'report.json');
    await run(site, report);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

function audit(site, report, ...options) {
  const result = spawnSync(process.execPath, [auditor, site, '--report', report, ...options], {
    encoding: 'utf8', timeout: 60_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.signal, null);
  return result;
}

test('rejects empty artifacts and empty, duplicate or absent explicitly selected routes', async () => {
  await fixture(async (site, report) => {
    assert.notEqual(audit(site, report).status, 0);
    await assert.rejects(readFile(report));
    await writeFile(join(site, 'index.html'), html);
    for (const routes of [',', '/,/', '/missing/']) {
      assert.notEqual(audit(site, report, '--only', routes).status, 0);
      await assert.rejects(readFile(report));
    }
    assert.notEqual(audit(site, join(site, 'report.json')).status, 0);
    await assert.rejects(readFile(join(site, 'report.json')));
  });
});

test('runs Chromium and binds full and diagnostic scopes to the exact artifact', async () => {
  await fixture(async (site, report) => {
    await writeFile(join(site, 'index.html'), html);
    const expected = await inventory(site, { portal: false });
    const full = audit(site, report);
    assert.equal(full.status, 0, full.stderr + full.stdout);
    const evidence = JSON.parse(await readFile(report, 'utf8'));
    assert.equal(evidence.scope, 'sample');
    assert.equal(evidence.siteSha256, expected.sha256);
    assert.equal(evidence.htmlFiles, 1);
    assert.deepEqual(evidence.routes, ['/']);
    assert.match(evidence.browserVersion, /^\d+\.\d+/);
    assert.equal(evidence.stats.pages, 1);
    assert.equal(evidence.stats.axeRuns, 3);
    assert.equal(evidence.violations, 0);
    // An invocation cannot overwrite an existing record.
    assert.notEqual(audit(site, report, '--only', '/').status, 0);
    assert.deepEqual(JSON.parse(await readFile(report, 'utf8')), evidence);
    const diagnostic = report + '.diagnostic';
    const selected = audit(site, diagnostic, '--only', '/');
    assert.equal(selected.status, 0, selected.stderr + selected.stdout);
    const partial = JSON.parse(await readFile(diagnostic, 'utf8'));
    assert.equal(partial.scope, 'diagnostic');
    assert.equal(partial.siteSha256, expected.sha256);
    assert.deepEqual(partial.routes, ['/']);
  });
});
