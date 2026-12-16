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

export function journalIntroduction(pt) {
  return pt
    ? 'Explore decisões de engenharia com exemplos em PHP. Escolha um tema, rode o código e confira os resultados e os limites de cada tutorial.'
    : 'Explore engineering decisions through PHP examples. Pick a topic, run the code, and check the results and limits of each tutorial yourself.';
}
