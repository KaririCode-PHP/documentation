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
      episodeId: id,
      order: manifest.episodes.indexOf(episode) + 1,
      planned: manifest.episodes.length,
      evidence: episode.evidenceRef,
      symptoms,
    },
  }
}

export function admitJournalCatalog(catalog, checkout, fieldGuide, revision) {
  if (fieldGuide.schemaVersion !== '0.1' || !/^[0-9a-f]{40}$/.test(revision)) {
    throw Error('Invalid Field Guide journey manifest or revision')
  }
  const guide = 'https://github.com/KaririCode-PHP/examples/blob/' + revision + '/field-guide/'
  const allowed = new Map()
  const admit = (manifest) => {
    if (!manifest.journey.businessGoal || !manifest.journey.invariants.length || !manifest.episodes.length) {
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
      const relativeFile = path => /^(?:src|tests)\/[A-Za-z0-9/_-]+\.php$/.test(path)
      if (!relativeFile(e.codePath) || !relativeFile(e.evidencePath) ||
        !e.entryState || !e.decision || !e.evidenceCases.length || !e.limits) {
        throw Error('Missing Field Guide evidence: ' + e.id)
      }
      return { ...e, evidenceRef: guide + e.evidencePath }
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
