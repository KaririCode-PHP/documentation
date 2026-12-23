export function journalHighlights(articles) {
  return [
    ...articles.filter(article => article.featured === true),
    ...articles.filter(article => article.featured !== true),
  ].slice(0, 3);
}

/** The journeys in catalog order, each with its episodes in reading order. */
export function journalJourneys(articles) {
  const journeys = new Map();
  for (const article of articles) {
    const { id, title } = article.journey;
    if (!journeys.has(id)) journeys.set(id, { title, episodes: [] });
    journeys.get(id).episodes.push(article);
  }
  for (const { episodes } of journeys.values()) episodes.sort((a, b) => a.journey.order - b.journey.order);
  return [...journeys.values()];
}

export function journalIntroduction(pt) {
  return pt
    ? 'Construa uma livraria em PHP a partir de uma pasta vazia, rode aplicações prontas e estude problemas de produção com resultados registrados.'
    : 'Build a PHP bookshop from an empty folder, run finished applications on your machine, and study production problems with recorded results.';
}
