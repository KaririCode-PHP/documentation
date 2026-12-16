export function journalHighlights(articles) {
  return [
    ...articles.filter(article => article.featured === true),
    ...articles.filter(article => article.featured !== true),
  ].slice(0, 3);
}

export function journalGroups(articles) {
  const topics = new Map();
  for (const article of articles) {
    if (!topics.has(article.category)) topics.set(article.category, []);
    topics.get(article.category).push(article);
  }
  return Array.from(topics, ([category, articles]) => ({category, articles}));
}
