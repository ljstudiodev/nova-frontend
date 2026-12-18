/**
 * Roles para as quais a aba "Cursos" do menu de navegação fica escondida.
 *
 * Para o Trainer o catálogo sai vazio: `GET /courses/list` só devolve os cursos dele (escopo de
 * autoria). Quando o catálogo sem esse escopo existir, esvazie esta lista. As rotas
 * /courses continuam acessíveis pela URL.
 */
export const COURSES_MENU_HIDDEN_ROLES = ['trainer']

/** A aba "Cursos" do menu deve aparecer para esta role? (case-insensitive; sem role aparece.) */
export const isCoursesMenuVisible = (role) =>
  !COURSES_MENU_HIDDEN_ROLES.includes(String(role ?? '').toLowerCase())

/**
 * Voucher no carrinho.
 *
 * Desligado: o desconto era validado em `GET /users/list?voucher=`, que só confere se algum usuário
 * tem aquele código — não existe desconto no backend. Religue quando o backend entregar o desconto
 * e trocar `cartService.validateVoucher`
 * pela rota nova.
 */
export const VOUCHER_ENABLED = false
