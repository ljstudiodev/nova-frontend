import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/logger', () => ({ default: { error: vi.fn() } }))
import logger from '@/lib/logger'
import {
  SERVER_ERROR_ROUTE_NAME,
  isFatalComponentError,
  safeInternalPath,
  createServerErrorRedirect,
  installErrorHandling,
} from '@/lib/errorHandling'

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

function makeRouter({ name = 'course-details', fullPath = '/courses/7?tab=2' } = {}) {
  let onErrorHandler = null
  return {
    currentRoute: { value: { name, fullPath } },
    replace: vi.fn(() => Promise.resolve()),
    onError: vi.fn((handler) => {
      onErrorHandler = handler
    }),
    triggerNavigationError: (error, to) => onErrorHandler(error, to),
  }
}

beforeEach(() => vi.clearAllMocks())

// ─── isFatalComponentError ────────────────────────────────────────────────────

describe('isFatalComponentError', () => {
  it.each(['setup function', 'render function', 'created hook', 'beforeMount hook', 'mounted hook'])(
    'erro em "%s" derruba a tela',
    (info) => {
      expect(isFatalComponentError(info)).toBe(true)
    },
  )

  it.each(['component event handler', 'native event handler', 'watcher callback', 'updated hook', 'async component loader', '', undefined])(
    'erro em "%s" não derruba a tela (a página segue de pé)',
    (info) => {
      expect(isFatalComponentError(info)).toBe(false)
    },
  )
})

// ─── safeInternalPath ─────────────────────────────────────────────────────────

describe('safeInternalPath', () => {
  it.each(['/', '/courses/7', '/courses?tab=2&x=1', '/admin/users#top'])('aceita o caminho interno %s', (path) => {
    expect(safeInternalPath(path)).toBe(path)
  })

  it.each([
    'https://evil.com',
    'http://evil.com/x',
    '//evil.com',
    '/\\evil.com',
    'javascript:alert(1)',
    'courses/7',
    '',
  ])('descarta %s (open redirect / caminho relativo)', (value) => {
    expect(safeInternalPath(value)).toBe('')
  })

  it.each([null, undefined, 42, {}, ['/a']])('descarta valor que não é string: %s', (value) => {
    expect(safeInternalPath(value)).toBe('')
  })
})

// ─── createServerErrorRedirect ────────────────────────────────────────────────

describe('createServerErrorRedirect', () => {
  it('sem argumento, usa a rota atual como "from"', () => {
    const router = makeRouter()
    const redirected = createServerErrorRedirect(router)()

    expect(redirected).toBe(true)
    expect(router.replace).toHaveBeenCalledWith({
      name: SERVER_ERROR_ROUTE_NAME,
      query: { from: '/courses/7?tab=2' },
    })
  })

  it('com argumento, usa o caminho informado (a rota que falhou ao abrir)', () => {
    const router = makeRouter()
    createServerErrorRedirect(router)('/trails/3')
    expect(router.replace).toHaveBeenCalledWith({ name: SERVER_ERROR_ROUTE_NAME, query: { from: '/trails/3' } })
  })

  it('usa replace (não empilha a rota quebrada no histórico)', () => {
    const router = makeRouter()
    createServerErrorRedirect(router)()
    expect(router.replace).toHaveBeenCalledTimes(1)
  })

  it('não redireciona se o usuário já está na tela de erro (evita loop)', () => {
    const router = makeRouter({ name: SERVER_ERROR_ROUTE_NAME, fullPath: '/error' })
    const redirected = createServerErrorRedirect(router)('/courses/7')

    expect(redirected).toBe(false)
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('omite o "from" quando o caminho não é interno', () => {
    const router = makeRouter()
    createServerErrorRedirect(router)('https://evil.com')
    expect(router.replace).toHaveBeenCalledWith({ name: SERVER_ERROR_ROUTE_NAME, query: {} })
  })

  it('loga (e não lança) se o próprio redirecionamento falhar', async () => {
    const router = makeRouter()
    const failure = new Error('replace falhou')
    router.replace.mockRejectedValue(failure)

    expect(() => createServerErrorRedirect(router)()).not.toThrow()
    await flushPromises()

    expect(logger.error).toHaveBeenCalledWith('❌ Não foi possível abrir a tela de erro:', failure)
  })

  it('funciona mesmo se router.replace não devolver uma promise', () => {
    const router = makeRouter()
    router.replace.mockReturnValue(undefined)
    expect(() => createServerErrorRedirect(router)()).not.toThrow()
  })
})

// ─── installErrorHandling ─────────────────────────────────────────────────────

describe('installErrorHandling', () => {
  function install(routerOptions) {
    const app = { config: {} }
    const router = makeRouter(routerOptions)
    const log = { error: vi.fn() }
    installErrorHandling({ app, router, log })
    return { app, router, log }
  }

  it('registra o errorHandler do app e o onError do router', () => {
    const { app, router } = install()
    expect(typeof app.config.errorHandler).toBe('function')
    expect(router.onError).toHaveBeenCalledTimes(1)
  })

  it('usa o logger padrão quando nenhum é informado', () => {
    const app = { config: {} }
    const router = makeRouter()
    installErrorHandling({ app, router })

    app.config.errorHandler(new Error('x'), null, 'watcher callback')
    expect(logger.error).toHaveBeenCalled()
  })

  describe('app.config.errorHandler', () => {
    it('erro na renderização: loga e leva pra tela de erro com a rota atual', () => {
      const { app, router, log } = install()
      const error = new Error('render quebrou')

      app.config.errorHandler(error, {}, 'render function')

      expect(log.error).toHaveBeenCalledWith('❌ Erro não tratado na aplicação:', 'render function', error)
      expect(router.replace).toHaveBeenCalledWith({
        name: SERVER_ERROR_ROUTE_NAME,
        query: { from: '/courses/7?tab=2' },
      })
    })

    it('erro em handler de evento: só loga, o usuário continua na página', () => {
      const { app, router, log } = install()

      app.config.errorHandler(new Error('clique falhou'), {}, 'component event handler')

      expect(log.error).toHaveBeenCalledTimes(1)
      expect(router.replace).not.toHaveBeenCalled()
    })

    it('erro já na tela de erro: loga mas não redireciona de novo', () => {
      const { app, router, log } = install({ name: SERVER_ERROR_ROUTE_NAME, fullPath: '/error' })

      app.config.errorHandler(new Error('falhou de novo'), {}, 'render function')

      expect(log.error).toHaveBeenCalledTimes(1)
      expect(router.replace).not.toHaveBeenCalled()
    })
  })

  describe('router.onError', () => {
    it('falha ao navegar (ex.: chunk não baixou): leva pra tela de erro com a rota de destino', () => {
      const { router, log } = install()
      const error = new TypeError('Failed to fetch dynamically imported module')

      router.triggerNavigationError(error, { fullPath: '/trails/3' })

      expect(log.error).toHaveBeenCalledWith('❌ Falha ao navegar:', error)
      expect(router.replace).toHaveBeenCalledWith({ name: SERVER_ERROR_ROUTE_NAME, query: { from: '/trails/3' } })
    })

    it('sem rota de destino, cai na rota atual', () => {
      const { router } = install()
      router.triggerNavigationError(new Error('guard falhou'), undefined)
      expect(router.replace).toHaveBeenCalledWith({
        name: SERVER_ERROR_ROUTE_NAME,
        query: { from: '/courses/7?tab=2' },
      })
    })

    it('já na tela de erro: não redireciona de novo', () => {
      const { router } = install({ name: SERVER_ERROR_ROUTE_NAME, fullPath: '/error' })
      router.triggerNavigationError(new Error('x'), { fullPath: '/courses/1' })
      expect(router.replace).not.toHaveBeenCalled()
    })
  })
})
