import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { admitJournalCatalog, attachJourneyEpisode, verifyJourneyEvidence, verifyJourneyManifest } from './journal-journey.mjs'

const manifest = JSON.parse(
  readFileSync(new URL('./docs/journal/checkout-journey.json', import.meta.url), 'utf8'),
)
const CASES = ['normal', 'lost_response', 'before_commit', 'different_intent', 'overlap']
const JSONL = 'field-guide/labs/checkout-recovery/results/journal-journey-002/jornada.jsonl'

// A synthetic Examples commit with every file the manifest cites. No network.
function fixture(mutate = () => {}) {
  const journey = structuredClone(manifest)
  const prefix = 'https://github.com/KaririCode-PHP/examples/blob/' + journey.sourceRevision + '/'
  const protocol = JSON.stringify({ cases: CASES })
  const sha = createHash('sha256').update(protocol).digest('hex')
  const rows = CASES.flatMap(name => ['A', 'B', 'C'].map(variant =>
    JSON.stringify({ variant, case: name, status: 'observed_as_expected' })))
  const files = new Map([[journey.protocol.path, protocol], [journey.protocol.record, sha + '\n']])
  for (const episode of journey.episodes) {
    for (const ref of [episode.codeRef, episode.evidenceRef]) {
      const path = ref.slice(prefix.length)
      files.set(path, path.endsWith('.jsonl') ? rows.join('\n') + '\n' : '<?php\n')
    }
  }
  journey.protocol.sha256 = sha
  mutate(journey, files)
  return { journey, read: path => files.get(path) ?? null }
}

test('the checkout journey has standalone context and pinned evidence', () => {
  const { revision, files } = verifyJourneyManifest(manifest)
  assert.equal(revision, manifest.sourceRevision)
  assert.ok(files.includes(manifest.protocol.path) && files.includes(manifest.protocol.record))
  for (const episode of manifest.episodes) {
    assert.ok(episode.evidenceRef.endsWith('/results/journal-journey-002/jornada.jsonl'))
  }
})

test('rejects routes that depend on a missing, cyclic or later episode', () => {
  const candidate = structuredClone(manifest)
  candidate.episodes[0].requires = ['not-here']
  assert.throws(() => verifyJourneyManifest(candidate), /Unknown episode/)
  candidate.episodes[0].requires = ['conflito']
  assert.throws(() => verifyJourneyManifest(candidate), /Episode cycle/)
  const reordered = structuredClone(manifest)
  reordered.episodes.reverse()
  assert.throws(() => verifyJourneyManifest(reordered), /order must follow requires/)
  const silent = structuredClone(manifest)
  delete silent.episodes[0].requires
  assert.throws(() => verifyJourneyManifest(silent), /must list requires/)
  const twin = structuredClone(manifest)
  twin.episodes[1].localeSlugs.en = twin.episodes[0].localeSlugs.en
  assert.throws(() => verifyJourneyManifest(twin), /Duplicate episode or slug/)
})

test('rejects evidence that trails a branch or leaves the pinned tree', () => {
  const branch = structuredClone(manifest)
  branch.episodes[0].evidenceRef = branch.episodes[0].evidenceRef.replace(branch.sourceRevision, 'main')
  assert.throws(() => verifyJourneyManifest(branch), /Evidence must be pinned/)
  const escape = structuredClone(manifest)
  escape.episodes[0].codeRef = escape.episodes[0].codeRef.replace('src/Checkout.php', '../../../README.md')
  assert.throws(() => verifyJourneyManifest(escape), /Invalid evidence path/)
})

test('every journey invariant is exercised by a declared episode', () => {
  const orphan = structuredClone(manifest)
  orphan.journey.invariants.push('invariante-orfa')
  assert.throws(() => verifyJourneyManifest(orphan), /Invariant without episode/)
  const unknown = structuredClone(manifest)
  unknown.episodes[0].invariants.push('nao-declarada')
  assert.throws(() => verifyJourneyManifest(unknown), /Unknown invariant/)
})

test('accepts evidence that matches the files of the pinned commit', () => {
  const { journey, read } = fixture()
  const files = verifyJourneyManifest(journey).files.length
  assert.deepEqual(verifyJourneyEvidence(journey, read), { revision: journey.sourceRevision, files, cases: 5 })
})

test('rejects cases, files and protocols the evidence does not support', () => {
  const controls = [
    [journey => { journey.episodes[0].cases.push('not_in_protocol') }, /not preregistered/],
    [(_, files) => { files.set(JSONL, files.get(JSONL).split('\n').filter(line => !line.includes('"overlap"')).join('\n')) }, /Case without evidence: overlap/],
    [(_, files) => { files.set(JSONL, files.get(JSONL).replace('"observed_as_expected"', '"failed"')) }, /not observed as expected: normal/],
    [journey => { journey.episodes[0].codeRef = journey.episodes[0].codeRef.replace('Checkout.php', 'Missing.php') }, /Missing evidence file/],
    [journey => { journey.protocol.sha256 = '0'.repeat(64) }, /Protocol checksum/],
    [(journey, files) => { files.set(journey.protocol.record, 'f'.repeat(64) + '\n') }, /Protocol record/],
  ]
  for (const [mutate, error] of controls) {
    const { journey, read } = fixture(mutate)
    assert.throws(() => verifyJourneyEvidence(journey, read), error)
  }
})

test('only a matching rendered episode joins the checkout journey', () => {
  const usual = { interactive: true, story: {}, body: '' }
  assert.equal(attachJourneyEpisode(usual, manifest), usual)
  const entry = { key: 'checkout-recovery', locale: 'pt-BR', interactive: true, story: { episodeId: 'resposta-perdida' }, body: '<p data-journal-episode="resposta-perdida">…</p>' }
  assert.deepEqual(attachJourneyEpisode(entry, manifest).journey, {
    id: 'pedido-confirmado', episodeId: 'resposta-perdida', order: 2, planned: 3,
    evidence: manifest.episodes[1].evidenceRef, symptoms: manifest.episodes[1].symptoms['pt-BR'],
  })
  assert.throws(() => attachJourneyEpisode({ ...entry, body: '' }, manifest), /match/)
  assert.throws(() => attachJourneyEpisode({ ...entry, interactive: false }, manifest), /Invalid/)
})

test('the full Journal catalog is classified once in each locale', () => {
  const guide = JSON.parse(readFileSync(new URL('./docs/journal/field-guide-journeys.json', import.meta.url), 'utf8'))
  const items = [...manifest.episodes, ...guide.journeys.flatMap(j => j.episodes)]
    .flatMap(e => ['en', 'pt-BR'].map(locale => ({
      key: e.localeSlugs[locale], locale, interactive: true, story: { episodeId: e.id },
      body: '<p data-journal-episode="' + e.id + '">Decision</p>',
    })))
  const all = admitJournalCatalog(items, manifest, guide, manifest.sourceRevision)
  assert.equal(all.length, 12)
  assert.equal(new Set(all.map(e => e.journey.id)).size, 4)
  assert.throws(() => admitJournalCatalog(items.slice(1), manifest, guide, manifest.sourceRevision), /Unrendered/)
  const invalid = [...items, { ...items[0], story: {} }]
  assert.throws(() => admitJournalCatalog(invalid, manifest, guide, manifest.sourceRevision), /Unclassified/)
  const unordered = structuredClone(manifest)
  unordered.episodes.reverse()
  assert.throws(() => admitJournalCatalog(items, unordered, guide, manifest.sourceRevision), /order must follow requires/)
})

test('a second verified journey cannot bypass classification or bilingual admission', () => {
  const stock = JSON.parse(readFileSync(new URL('./docs/journal/stock-last-unit-journey.json', import.meta.url), 'utf8'))
  const guide = JSON.parse(readFileSync(new URL('./docs/journal/field-guide-journeys.json', import.meta.url), 'utf8'))
  const items = [...manifest.episodes, ...guide.journeys.flatMap(j => j.episodes), ...stock.episodes]
    .flatMap(e => ['en', 'pt-BR'].map(locale => ({
      key: e.localeSlugs[locale], locale, interactive: true, story: { episodeId: e.id },
      body: '<p data-journal-episode="' + e.id + '">Decision</p>',
    })))
  const all = admitJournalCatalog(items, manifest, guide, stock.sourceRevision, [stock])
  assert.equal(all.length, 14)
  assert.equal(all.find(e => e.key === 'stock-last-unit').journey.evidence, stock.episodes[0].evidenceRef)
  assert.throws(() => admitJournalCatalog(items.slice(0, -1), manifest, guide, stock.sourceRevision, [stock]), /Unrendered/)
  assert.throws(() => admitJournalCatalog(items, manifest, guide, stock.sourceRevision, [stock, stock]), /Duplicate/)
  const invalid = structuredClone(stock)
  invalid.episodes[0].evidenceRef = invalid.episodes[0].evidenceRef.replace(stock.sourceRevision, 'main')
  assert.throws(() => admitJournalCatalog(items, manifest, guide, stock.sourceRevision, [invalid]), /Evidence must be pinned/)
})

test('the reconciliation journey keeps its own evidence and follows the same admission rules', () => {
  const stock = JSON.parse(readFileSync(new URL('./docs/journal/stock-last-unit-journey.json', import.meta.url), 'utf8'))
  const settlement = JSON.parse(readFileSync(new URL('./docs/journal/settlement-reconciliation-journey.json', import.meta.url), 'utf8'))
  const guide = JSON.parse(readFileSync(new URL('./docs/journal/field-guide-journeys.json', import.meta.url), 'utf8'))
  const items = [...manifest.episodes, ...guide.journeys.flatMap(j => j.episodes), ...stock.episodes, ...settlement.episodes]
    .flatMap(e => ['en', 'pt-BR'].map(locale => ({
      key: e.localeSlugs[locale], locale, interactive: true, story: { episodeId: e.id },
      body: '<p data-journal-episode="' + e.id + '">Decision</p>',
    })))
  const all = admitJournalCatalog(items, manifest, guide, settlement.sourceRevision, [stock, settlement])
  assert.equal(all.length, 16)
  const chapter = all.find(e => e.key === 'settlement-reconciliation')
  assert.equal(chapter.journey.evidence, settlement.episodes[0].evidenceRef)
  assert.notEqual(chapter.journey.evidence, stock.episodes[0].evidenceRef)
  assert.throws(() => admitJournalCatalog(items, manifest, guide, settlement.sourceRevision, [stock]), /Unclassified/)
})

test('catalog admission pairs the reviewed evidence with both locales', () => {
  const read = name => JSON.parse(readFileSync(new URL('./docs/journal/' + name + '.json', import.meta.url), 'utf8'))
  const stock = read('stock-last-unit-journey')
  const settlement = read('settlement-reconciliation-journey')
  const catalog = read('catalog-stale-price-journey')
  const fieldGuide = read('field-guide-journeys')
  const items = [...manifest.episodes, ...fieldGuide.journeys.flatMap(j => j.episodes),
    ...stock.episodes, ...settlement.episodes, ...catalog.episodes]
    .flatMap(e => ['en', 'pt-BR'].map(locale => ({
      key: e.localeSlugs[locale], locale, story: { episodeId: e.id }, interactive: true,
      body: '<p data-journal-episode="' + e.id + '"></p>',
    })))
  const additional = [stock, settlement, catalog]
  const admitted = admitJournalCatalog(items, manifest, fieldGuide, catalog.sourceRevision, additional)
  const chapter = admitted.filter(e => e.key === 'catalog-stale-price')
  assert.equal(chapter.length, 2)
  assert.ok(chapter.every(e => e.journey.evidence === catalog.episodes[0].evidenceRef))
  assert.ok(chapter.find(e => e.locale === 'pt-BR').journey.symptoms.includes('alteração de preço sobrescrita'))
  assert.throws(() => admitJournalCatalog(items.filter(e => !(e.key === 'catalog-stale-price' && e.locale === 'en')),
    manifest, fieldGuide, catalog.sourceRevision, additional), /Unrendered/)
})
