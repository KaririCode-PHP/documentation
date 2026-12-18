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
  return {
    ...entry,
    journey: {
      id: manifest.journey.id,
      episodeId: id,
      order: manifest.episodes.indexOf(episode) + 1,
      planned: manifest.episodes.length,
      evidence: episode.evidenceRef,
    },
  }
}
