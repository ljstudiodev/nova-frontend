/**
 * Paginação das listas do backend.
 *
 * O backend pagina de 10 em 10 quando a chamada não traz `perPage` (e só entende `perPage`, não
 * `per_page`). Uma lista "plana" (módulos, aulas, dropdowns, telas sem paginador) que esquece
 * disso mostra só os 10 primeiros itens, sem nenhum erro. Use estas funções em todo service que
 * alimenta uma lista plana; o teste `src/services/__tests__/listPagination.guard.test.js` impede
 * que um service novo chame `/…/list` sem decidir isso.
 */

/** Valor de `perPage` que pede todos os itens de uma vez. */
export const ALL_ITEMS = 'all'

/**
 * Para listas planas: sem `page` e sem `perPage`, pede todos os itens. Quem informa `page` ou
 * `perPage` continua com a paginação que escolheu. Aceita `per_page` como apelido de `perPage`.
 */
export function withAllItemsByDefault(params = {}) {
  const { per_page: legacyPerPage, ...rest } = params ?? {}
  const result = { ...rest }
  if (result.perPage === undefined && legacyPerPage !== undefined) result.perPage = legacyPerPage
  if (result.perPage === undefined && result.page === undefined) result.perPage = ALL_ITEMS
  return result
}

/** Troca o apelido `per_page` por `perPage` (o backend só lê `perPage`), sem mexer no resto. */
export function normalizePerPage(params = {}) {
  const { per_page: legacyPerPage, ...rest } = params ?? {}
  if (rest.perPage === undefined && legacyPerPage !== undefined) rest.perPage = legacyPerPage
  return rest
}
