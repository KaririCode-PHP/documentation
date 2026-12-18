import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { admitJournalCatalog, attachJourneyEpisode } from './journal-journey.mjs'

const manifest = JSON.parse(
  readFileSync(new URL('./docs/journal/checkout-journey.json', import.meta.url), 'utf8'),
)

function verify(journey) {
  assert.equal(journey.schemaVersion, '0.1')
  assert.match(journey.sourceRevision, /^[0-9a-f]{40}$/)
  const source = 'https://github.com/KaririCode-PHP/examples/blob/' + journey.sourceRevision
    + '/field-guide/labs/checkout-recovery/'
  assert.ok(journey.journey.businessGoal.trim())
  assert.ok(journey.journey.invariants.length > 0)
  const episodes = new Map()
  const slugs = new Set()
  for (const episode of journey.episodes) {
    assert.match(episode.id, /^[a-z][a-z0-9-]*$/)
    const slug = episode.localeSlugs['pt-BR']
    assert.match(slug, /^[a-z][a-z0-9-]*$/)
    assert.ok(!slugs.has(slug) && !episodes.has(episode.id), 'Duplicate episode or slug')
    assert.ok(episode.symptoms['pt-BR'].length > 0 && episode.symptoms.en.length > 0 && episode.entryState.trim() && episode.episodeDecision.trim())
    assert.ok(episode.cases.length > 0 && episode.limitations.length > 0)
    for (const ref of [episode.codeRef, episode.evidenceRef]) {
      assert.ok(ref.startsWith(source), 'Evidence must be pinned to the Examples revision')
    }
    assert.ok(episode.evidenceRef.endsWith('/results/journal-journey/jornada.jsonl'))
    slugs.add(slug)
    episodes.set(episode.id, episode)
  }
  const done = new Set()
  const active = new Set()
  function visit(id) {
    assert.ok(episodes.has(id), 'Unknown episode')
    assert.ok(!active.has(id), 'Episode cycle')
    if (done.has(id)) return
    active.add(id)
    for (const parent of episodes.get(id).requires) visit(parent)
    active.delete(id)
    done.add(id)
  }
  assert.ok(episodes.size > 0)
  for (const id of episodes.keys()) visit(id)
}

test('the checkout journey has standalone context and pinned evidence', () => {
  verify(manifest)
})

test('rejects routes that depend on a missing or cyclic episode', () => {
  const candidate = structuredClone(manifest)
  candidate.episodes[0].requires = ['not-here']
  assert.throws(() => verify(candidate), /Unknown episode/)
  candidate.episodes[0].requires = ['conflito']
  assert.throws(() => verify(candidate), /Episode cycle/)
})

test('rejects evidence that trails a moving branch', () => {
  const candidate = structuredClone(manifest)
  candidate.episodes[0].evidenceRef = candidate.episodes[0].evidenceRef.replace(candidate.sourceRevision, 'main')
  assert.throws(() => verify(candidate), /Evidence must be pinned/)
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
})
