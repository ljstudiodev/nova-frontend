import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Guarda contra a paginação silenciosa: o backend devolve só 10 itens quando a chamada não traz
 * `perPage`. Todo `api.get('/…/list')` dos services precisa, de propósito, ou pedir tudo
 * (`perPage`/`withAllItemsByDefault`) ou estar na lista abaixo (lista paginada, em que quem chama
 * controla `page`/`perPage`). Service novo que esquecer isso falha aqui.
 *
 * Ao adicionar uma exceção, diga POR QUE ela pode ficar paginada.
 */
const PAGINATED_BY_CALLER = {
  'activity.service.js': 'log de atividades paginado na tela',
  'certificate.service.js': 'quem chama passa os params',
  'course.service.js': 'catálogo/gestão paginados; quem chama escolhe perPage',
  'customer.service.js': 'listPaginated da tela de gestão',
  'entity.service.js': 'listPaginated da tela de gestão',
  'group.service.js': 'listPaginated da tela de gestão',
  'subscription.service.js': 'quem chama passa os params',
  'trail.service.js': 'quem chama passa perPage',
  'user.service.js': 'list(params): quem chama passa os filtros',
  'userCourse.service.js': 'quem chama passa perPage',
  'userProgress.service.js': 'quem chama passa os params',
  'wishlist.service.js': 'quem chama passa os params',
  'examAttempt.service.js': 'listByUser(params) da tela de tentativas',
  'cart.service.js': 'consulta de voucher, não é lista',
}

const dir = join(dirname(fileURLToPath(import.meta.url)), '..')
const files = readdirSync(dir).filter((f) => f.endsWith('.service.js'))

/** Pega cada chamada `api.get('<rota>…', <opções>)` com a rota terminando em `list`. */
function listCalls(source) {
  const calls = []
  const re = /api\.get\(\s*(['`])([^'`]*\/list)\1\s*(?:,\s*([\s\S]*?))?\)\s*(?:\.catch|\n|;|$)/g
  let m
  while ((m = re.exec(source))) calls.push({ route: m[2], options: m[3] ?? '' })
  return calls
}

describe('services — listas sempre decidem a paginação', () => {
  it('encontra os services (a guarda não pode ficar vazia)', () => {
    expect(files.length).toBeGreaterThan(20)
  })

  for (const file of files) {
    const source = readFileSync(join(dir, file), 'utf8')
    const calls = listCalls(source)
    if (calls.length === 0) continue

    it(`${file}: toda chamada /list pede todos os itens ou é paginada de propósito`, () => {
      const loose = calls.filter(
        (call) => !/perPage|withAllItemsByDefault/.test(call.options) && !PAGINATED_BY_CALLER[file],
      )
      expect(
        loose.map((c) => c.route),
        `${file} chama ${loose.map((c) => c.route).join(', ')} sem perPage: o backend devolve só 10 itens. ` +
          `Passe perPage: 'all' (ou withAllItemsByDefault de @/lib/pagination) ou liste o service como paginado.`,
      ).toEqual([])
    })
  }

  it('nenhum service envia per_page (o backend só lê perPage)', () => {
    const offenders = files.filter((f) => /params\.per_page\s*=/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })
})
