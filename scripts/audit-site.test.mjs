import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const auditor = fileURLToPath(new URL('./audit-site.mjs', import.meta.url));

async function audit(body) {
  const workspace = await mkdtemp(join(tmpdir(), 'portal-link-audit-'));
  const site = join(workspace, 'site');
  const report = join(workspace, 'report.json');
  try {
    await mkdir(join(site, 'architecture-explorer'), { recursive: true });
    await mkdir(join(site, 'commands'));
    await writeFile(join(site, 'architecture-explorer/index.html'), '<h1>Graph</h1>');
    await writeFile(join(site, 'commands/index.html'), '<h1 id="intro">Commands</h1>');
    await writeFile(join(site, 'index.html'), body);
    const result = spawnSync(process.execPath, [auditor, site, report], { encoding: 'utf8' });
    assert.equal(result.error, undefined);
    assert.equal(result.signal, null);
    return { status: result.status, report: JSON.parse(await readFile(report, 'utf8')) };
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

test('the real site auditor rejects a missing canonical absolute route and records a missing anchor', async () => {
  const result = await audit('<a href="https://kariricode.org/not-present/">missing</a>'
    + '<a href="//kariricode.org/commands/#absent">bad anchor</a>'
    + '<a href="https://example.invalid/outside">external</a>');
  assert.equal(result.status, 1);
  assert.equal(result.report.passed, false);
  assert.equal(result.report.checkedLinks, 2);
  assert.deepEqual(result.report.missing, [{ file: 'index.html', href: 'https://kariricode.org/not-present/' }]);
  assert.deepEqual(result.report.unresolvedAnchors, [{ file: 'index.html', href: '//kariricode.org/commands/#absent' }]);
});

test('canonical absolute routes and anchors pass without requesting external sites', async () => {
  const result = await audit('<a href="https://kariricode.org/commands/#intro">valid</a>'
    + '<a href="//kariricode.org/commands/">valid</a>'
    + '<a href="https://spec.kariricode.org/not-local/">other KaririCode site</a>');
  assert.equal(result.status, 0);
  assert.equal(result.report.passed, true);
  assert.equal(result.report.checkedLinks, 2);
  assert.deepEqual(result.report.missing, []);
  assert.deepEqual(result.report.unresolvedAnchors, []);
});
