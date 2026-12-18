import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useServerErrorPage } from '@/composables/useServerErrorPage'

function make(query = {}) {
  const router = { push: vi.fn() }
  const location = { assign: vi.fn() }
  const page = useServerErrorPage({ route: { query }, router, location })
  return { ...page, router, location }
}

beforeEach(() => vi.clearAllMocks())

describe('useServerErrorPage — canRetry', () => {
  it('pode tentar de novo quando há um "from" interno válido', () => {
    expect(make({ from: '/courses/7' }).canRetry.value).toBe(true)
  })

  it('não pode sem "from"', () => {
    expect(make({}).canRetry.value).toBe(false)
  })

  it.each(['https://evil.com', '//evil.com', '/\\evil.com', 'courses/7', ''])(
    'não pode com "from" inseguro (%s)',
    (from) => {
      expect(make({ from }).canRetry.value).toBe(false)
    },
  )

  it.each(['/error', '/error?from=/courses/7', '/error#x'])(
    'não pode tentar de novo a própria tela de erro (%s)',
    (from) => {
      expect(make({ from }).canRetry.value).toBe(false)
    },
  )

  it('um caminho que só começa com "/error" (ex.: /errors-report) é válido', () => {
    expect(make({ from: '/errors-report' }).canRetry.value).toBe(true)
  })
})

describe('useServerErrorPage — retry', () => {
  it('recarrega a rota original por inteiro (carga completa, com query)', () => {
    const { retry, location } = make({ from: '/courses/7?tab=2' })
    retry()
    expect(location.assign).toHaveBeenCalledWith('/courses/7?tab=2')
  })

  it('não faz nada quando não há como tentar de novo', () => {
    const { retry, location } = make({ from: 'https://evil.com' })
    retry()
    expect(location.assign).not.toHaveBeenCalled()
  })

  it('usa window.location por padrão', () => {
    const router = { push: vi.fn() }
    const page = useServerErrorPage({ route: { query: {} }, router })
    expect(page.canRetry.value).toBe(false)
  })
})

describe('useServerErrorPage — goHome', () => {
  it('leva pra home', () => {
    const { goHome, router } = make({ from: '/courses/7' })
    goHome()
    expect(router.push).toHaveBeenCalledWith({ name: 'home' })
  })
})
