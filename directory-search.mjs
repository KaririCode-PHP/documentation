export const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export const matchesDirectoryQuery = (query, content) =>
  fold(query).split(/\s+/).every(term => fold(content).includes(term));

export function rankCommand(query, tool, name) {
  const exact = fold(query);
  return exact === name || exact === tool + ' ' + name ? 0 : 1;
}

export const reservationTerms = {
  orm: ['stock reservation inventory overselling insufficient stock rollback transaction',
    'reserva de estoque saldo insuficiente venda acima do estoque transação rollback'],
  idempotency: ['duplicate reservation retry repeated request duplicate order lost response',
    'reserva duplicada pedido duplicado tentativa repetida requisição repetida resposta perdida retentativa'],
};

export function librarySearchTerms(repo, pt) {
  return reservationTerms[repo]?.[pt ? 1 : 0] ?? '';
}
