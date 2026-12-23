import { createHash } from 'node:crypto'

const SLUG = /^[a-z][a-z0-9-]*$/
const CASE = /^[a-z][a-z0-9_]*$/
const LOCALES = ['en', 'pt-BR']
const EXAMPLES = 'https://github.com/KaririCode-PHP/examples/blob/'

const filled = value => typeof value === 'string' && value.trim() !== ''
const titled = journey => LOCALES.every(locale => filled(journey.title?.[locale]))
const texts = value => Array.isArray(value) && value.length > 0 && value.every(filled)

// A repository-relative file path without empty, "." or ".." segments.
function cleanPath(path) {
  return typeof path === 'string' && /^[A-Za-z0-9_][A-Za-z0-9._/-]*$/.test(path) &&
    path.split('/').every(part => part !== '' && part !== '.' && part !== '..')
}

// The file a blob URL names inside the pinned Examples commit.
function pinnedPath(url, revision) {
  const prefix = EXAMPLES + revision + '/'
  if (typeof url !== 'string' || !url.startsWith(prefix)) {
    throw Error('Evidence must be pinned to the Examples revision: ' + url)
  }
  const path = url.slice(prefix.length)
  if (!cleanPath(path)) throw Error('Invalid evidence path: ' + url)
  return path
}

// KC-JRN-SPEC-001 §4: structure of the checkout journey manifest. No network.
// The array order is the reading order, so an episode only requires earlier ones.
export function verifyJourneyManifest(manifest) {
  if (manifest?.schemaVersion !== '0.1') throw Error('Unsupported journey manifest schema')
  const revision = manifest.sourceRevision
  if (!/^[0-9a-f]{40}$/.test(revision ?? '')) throw Error('Journey evidence must name an Examples commit')
  const { journey, episodes, protocol } = manifest
  if (!SLUG.test(journey?.id ?? '') || !filled(journey.businessGoal) || !titled(journey)) {
    throw Error('Missing journey identity, title or business goal')
  }
  const invariants = journey.invariants
  if (!Array.isArray(invariants) || !invariants.length || invariants.some(name => !SLUG.test(name)) ||
    new Set(invariants).size !== invariants.length) {
    throw Error('Invalid journey invariants')
  }
  if (!cleanPath(protocol?.path) || !cleanPath(protocol?.record) || !/^[0-9a-f]{64}$/.test(protocol?.sha256 ?? '')) {
    throw Error('Missing preregistered protocol')
  }
  if (!Array.isArray(episodes) || !episodes.length) throw Error('Journey without episodes')
  const position = new Map()
  const slugs = Object.fromEntries(LOCALES.map(locale => [locale, new Set()]))
  const files = new Set([protocol.path, protocol.record])
  const covered = new Set()
  episodes.forEach((episode, index) => {
    const id = episode?.id
    if (!SLUG.test(id ?? '')) throw Error('Invalid episode id: ' + id)
    if (position.has(id)) throw Error('Duplicate episode or slug: ' + id)
    position.set(id, index)
    for (const locale of LOCALES) {
      const slug = episode.localeSlugs?.[locale]
      if (!SLUG.test(slug ?? '') || slugs[locale].has(slug)) {
        throw Error('Duplicate episode or slug: ' + id + ' (' + locale + ')')
      }
      slugs[locale].add(slug)
      if (!texts(episode.symptoms?.[locale])) throw Error('Missing symptoms: ' + id + ' (' + locale + ')')
    }
    if (!filled(episode.entryState) || !filled(episode.episodeDecision)) {
      throw Error('Missing entry state or decision: ' + id)
    }
    const cases = episode.cases
    if (!Array.isArray(cases) || !cases.length || cases.some(name => !CASE.test(name)) ||
      new Set(cases).size !== cases.length) {
      throw Error('Invalid evidence cases: ' + id)
    }
    if (!texts(episode.limitations)) throw Error('Missing limitations: ' + id)
    if (!Array.isArray(episode.invariants) || !episode.invariants.length) throw Error('Episode without invariants: ' + id)
    for (const name of episode.invariants) {
      if (!invariants.includes(name)) throw Error('Unknown invariant in ' + id + ': ' + name)
      covered.add(name)
    }
    if (!Array.isArray(episode.requires)) throw Error('Episode must list requires, even if empty: ' + id)
    files.add(pinnedPath(episode.codeRef, revision))
    files.add(pinnedPath(episode.evidenceRef, revision))
  })
  const state = new Map()
  const visit = (id) => {
    if (!position.has(id)) throw Error('Unknown episode: ' + id)
    if (state.get(id) === 'active') throw Error('Episode cycle at ' + id)
    if (state.get(id) === 'done') return
    state.set(id, 'active')
    for (const parent of episodes[position.get(id)].requires) visit(parent)
    state.set(id, 'done')
  }
  for (const id of position.keys()) visit(id)
  for (const episode of episodes) {
    for (const parent of episode.requires) {
      if (position.get(parent) >= position.get(episode.id)) {
        throw Error('Episode order must follow requires: ' + parent + ' before ' + episode.id)
      }
    }
  }
  for (const name of invariants) {
    if (!covered.has(name)) throw Error('Invariant without episode: ' + name)
  }
  return { revision, files: [...files] }
}

// KC-JRN-SPEC-001 X03: the manifest against the files of its pinned Examples commit.
// read(path) returns the file bytes (Buffer or string), or null when the path is absent.
export function verifyJourneyEvidence(manifest, read) {
  const { revision, files } = verifyJourneyManifest(manifest)
  const bytes = new Map()
  for (const path of files) {
    const body = read(path)
    if (body == null) throw Error('Missing evidence file at ' + revision.slice(0, 7) + ': ' + path)
    bytes.set(path, Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8'))
  }
  const protocol = bytes.get(manifest.protocol.path)
  if (createHash('sha256').update(protocol).digest('hex') !== manifest.protocol.sha256) {
    throw Error('Protocol checksum differs from the manifest')
  }
  if (bytes.get(manifest.protocol.record).toString('utf8').trim() !== manifest.protocol.sha256) {
    throw Error('Protocol record differs from the manifest')
  }
  let preregistered
  try {
    preregistered = new Set(JSON.parse(protocol.toString('utf8')).cases ?? [])
  } catch {
    throw Error('Unreadable protocol: ' + manifest.protocol.path)
  }
  const checked = new Set()
  for (const episode of manifest.episodes) {
    const path = pinnedPath(episode.evidenceRef, revision)
    const rows = bytes.get(path).toString('utf8').split('\n').filter(line => line.trim()).map(line => {
      try { return JSON.parse(line) } catch { throw Error('Invalid evidence row in ' + path) }
    })
    for (const name of episode.cases) {
      if (!preregistered.has(name)) throw Error('Case not preregistered in the protocol: ' + name)
      const observed = rows.filter(row => row?.case === name)
      if (!observed.length) throw Error('Case without evidence: ' + name)
      if (observed.some(row => row.status !== 'observed_as_expected')) {
        throw Error('Case not observed as expected: ' + name)
      }
      checked.add(name)
    }
  }
  return { revision, files: files.length, cases: checked.size }
}

// Attach only episodes that actually render. The other spec entries are not public links.
export function attachJourneyEpisode(entry, manifest) {
  const id = entry.story?.episodeId
  if (!id) return entry
  if (manifest.schemaVersion !== '0.1' || entry.interactive !== true) {
    throw Error('Invalid interactive journey episode: ' + id)
  }
  const matches = manifest.episodes.filter(episode => episode.id === id)
  if (matches.length !== 1 || !entry.body.includes('data-journal-episode="' + id + '"')) {
    throw Error('Journal episode does not match the reviewed manifest: ' + id)
  }
  const episode = matches[0]
  const symptoms = episode.symptoms?.[entry.locale]
  if (episode.localeSlugs?.[entry.locale] !== entry.key || !Array.isArray(symptoms) ||
    !symptoms.length || symptoms.some(text => typeof text !== 'string' || !text.trim())) {
    throw Error('Journal slug or symptoms do not match the selected locale: ' + id)
  }
  return {
    ...entry,
    journey: {
      id: manifest.journey.id,
      title: manifest.journey.title[entry.locale],
      episodeId: id,
      order: manifest.episodes.indexOf(episode) + 1,
      planned: manifest.episodes.length,
      evidence: episode.evidenceRef,
      symptoms,
    },
  }
}

// Where a decision case has its code and its evidence. A path under src/ or tests/ is in the Field Guide,
// and any other one is written from the root of Examples.
export function decisionCasePath(path) {
  if (!cleanPath(path)) return null
  if (/^(?:src|tests)\/.+\.php$/.test(path)) return 'field-guide/' + path
  return /^(?:labs|field-guide\/labs|journal\/evidence|\d\d-[a-z-]+)\/.+\.(?:php|jsonl)$/.test(path) ? path : null
}

// The files of the decision cases at the pinned Examples commit. A record of observations names every case,
// as a field or as the value of one. read(path) returns the bytes, or null when the path is absent.
export function verifyDecisionCases(fieldGuide, read) {
  const files = new Set()
  let records = 0
  for (const { id, codePath, evidencePath, evidenceCases } of fieldGuide.journeys.flatMap(journey => journey.episodes)) {
    const [, evidence] = [codePath, evidencePath].map(path => {
      const file = decisionCasePath(path)
      const body = file && read(file)
      if (!body) throw Error('Missing file of ' + id + ': ' + path)
      files.add(file)
      return String(body)
    })
    if (!evidencePath.endsWith('.jsonl')) continue
    const observed = new Set(evidence.split('\n').filter(line => line.trim())
      .flatMap(line => Object.entries(JSON.parse(line)).flat()).filter(value => typeof value === 'string'))
    for (const name of evidenceCases) {
      if (!observed.has(name)) throw Error('Case without evidence in ' + id + ': ' + name)
    }
    records++
  }
  return { files: files.size, records }
}

export function admitJournalCatalog(catalog, checkout, fieldGuide, revision) {
  if (fieldGuide.schemaVersion !== '0.1' || !/^[0-9a-f]{40}$/.test(revision)) {
    throw Error('Invalid Field Guide journey manifest or revision')
  }
  verifyJourneyManifest(checkout)
  const allowed = new Map()
  const admit = (manifest) => {
    if (!manifest.journey.businessGoal || !titled(manifest.journey) || !manifest.journey.invariants.length || !manifest.episodes.length) {
      throw Error('Missing business rules for ' + manifest.journey.id)
    }
    for (const e of manifest.episodes) {
      if (!/^[a-z][a-z0-9-]*$/.test(e.id) || allowed.has(e.id)) throw Error('Duplicate or invalid episode: ' + e.id)
      allowed.set(e.id, manifest)
    }
  }
  admit(checkout)
  for (const { episodes, ...journey } of fieldGuide.journeys) {
    admit({ schemaVersion: fieldGuide.schemaVersion, journey, episodes: episodes.map(e => {
      if (!decisionCasePath(e.codePath) || !decisionCasePath(e.evidencePath) ||
        !e.entryState || !e.decision || !e.evidenceCases.length || !e.limits) {
        throw Error('Missing Field Guide evidence: ' + e.id)
      }
      return { ...e, evidenceRef: EXAMPLES + revision + '/' + decisionCasePath(e.evidencePath) }
    }) })
  }
  const seen = new Set()
  const admitted = catalog.map(entry => {
    const id = entry.story?.episodeId
    const identity = entry.locale + ':' + id
    if (!allowed.has(id) || !['en','pt-BR'].includes(entry.locale) || seen.has(identity)) {
      throw Error('Unclassified or duplicated Journal edition: ' + entry.key)
    }
    seen.add(identity)
    return attachJourneyEpisode(entry, allowed.get(id))
  })
  for (const id of allowed.keys()) {
    for (const locale of ['en','pt-BR']) {
      if (!seen.has(locale + ':' + id)) throw Error('Unrendered or untranslated Journal episode: ' + id)
    }
  }
  return admitted
}
