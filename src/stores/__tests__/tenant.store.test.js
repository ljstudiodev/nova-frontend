import { setActivePinia, createPinia } from 'pinia'
import { useTenantStore, pageTitleFor } from '@/stores/tenant.store'

vi.mock('@/services/tenant.service', () => ({
  default: {
    getMyTenant: vi.fn(),
    getDefault: vi.fn(),
  },
}))

vi.mock('@/services/auth.service', () => ({
  default: {
    isTokenExpired: vi.fn(() => false),
  },
}))

import tenantService from '@/services/tenant.service'

const makeTenant = (overrides = {}) => ({
  id: 1,
  name: 'Empresa X',
  logo: 'https://logo.png',
  icon: 'https://icon.png',
  dominant_color: '#ff0000',
  secondary_color: '#00ff00',
  theme: { primary: '#ff0000', secondary: '#00ff00' },
  ...overrides,
})

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  setActivePinia(createPinia())
  // Reseta CSS vars e title
  document.documentElement.style.removeProperty('--color-primary')
  document.documentElement.style.removeProperty('--color-secondary')
  document.title = ''
})

describe('tenant.store — estado inicial', () => {
  it('começa sem tenant', () => {
    const store = useTenantStore()
    expect(store.currentTenant).toBeNull()
    expect(store.isLoading).toBe(false)
    expect(store.error).toBeNull()
  })
})

describe('pageTitleFor', () => {
  it('junta o nome do tenant e o produto', () => {
    expect(pageTitleFor('Beta')).toBe('Beta - Nova Training')
  })

  it('sem nome devolve só o produto', () => {
    expect(pageTitleFor('')).toBe('Nova Training')
    expect(pageTitleFor(null)).toBe('Nova Training')
    expect(pageTitleFor(undefined)).toBe('Nova Training')
  })

  it('tira espaços das pontas do nome', () => {
    expect(pageTitleFor('  Beta  ')).toBe('Beta - Nova Training')
  })

  it('o nome do produto sozinho não é repetido', () => {
    expect(pageTitleFor('Nova Training')).toBe('Nova Training')
  })
})

describe('tenant.store — computed getters', () => {
  it('retorna undefined quando não há tenant', () => {
    const store = useTenantStore()
    expect(store.tenantId).toBeUndefined()
    expect(store.tenantName).toBeUndefined()
    expect(store.tenantLogo).toBeUndefined()
  })

  it('retorna os dados do tenant após setTenant', () => {
    const store = useTenantStore()
    store.setTenant(makeTenant())

    expect(store.tenantId).toBe(1)
    expect(store.tenantName).toBe('Empresa X')
    expect(store.tenantLogo).toBe('https://logo.png')
    expect(store.dominantColor).toBe('#ff0000')
    expect(store.secondaryColor).toBe('#00ff00')
  })

  it('isDefaultTenant é false sem tenant e para tenants que não são o padrão', () => {
    const store = useTenantStore()
    expect(store.isDefaultTenant).toBe(false)
    store.currentTenant = { id: 2, name: 'Beta', is_default: false }
    expect(store.isDefaultTenant).toBe(false)
    store.currentTenant = { id: 3, name: 'Sem campo' }
    expect(store.isDefaultTenant).toBe(false)
  })

  it('isDefaultTenant é true para o tenant padrão', () => {
    const store = useTenantStore()
    store.currentTenant = { id: 1, name: 'Nova Training', is_default: true }
    expect(store.isDefaultTenant).toBe(true)
  })

  it('tenantTheme retorna objeto vazio quando theme é undefined', () => {
    const store = useTenantStore()
    store.currentTenant = { id: 1, name: 'X' } // sem theme
    expect(store.tenantTheme).toEqual({})
  })
})

describe('tenant.store — setTenant', () => {
  it('define currentTenant e salva id no localStorage', () => {
    const store = useTenantStore()
    store.setTenant(makeTenant({ id: 42 }))

    expect(store.currentTenant.id).toBe(42)
    // localStorage sempre armazena como string
    expect(localStorage.getItem('tenant_id')).toBe('42')
  })

  it('chama applyTheme ao definir tenant', () => {
    const store = useTenantStore()
    store.setTenant(makeTenant())

    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#ff0000')
  })
})

describe('tenant.store — applyTheme', () => {
  it('define as variáveis CSS de cor', () => {
    const store = useTenantStore()
    store.currentTenant = makeTenant()
    store.applyTheme()

    expect(document.documentElement.style.getPropertyValue('--color-primary')).toBe('#ff0000')
    expect(document.documentElement.style.getPropertyValue('--color-secondary')).toBe('#00ff00')
  })

  it('define o título da página como "<tenant> - Nova Training"', () => {
    const store = useTenantStore()
    store.currentTenant = makeTenant({ name: 'Minha Empresa' })
    store.applyTheme()

    expect(document.title).toBe('Minha Empresa - Nova Training')
  })

  it('o tenant padrão (Nova Training) não repete o nome no título', () => {
    const store = useTenantStore()
    store.currentTenant = makeTenant({ name: 'Nova Training' })
    store.applyTheme()

    expect(document.title).toBe('Nova Training')
  })

  it('não repete o nome também com outra caixa ou espaços nas pontas', () => {
    const store = useTenantStore()
    store.currentTenant = makeTenant({ name: '  NOVA training ' })
    store.applyTheme()

    expect(document.title).toBe('Nova Training')
  })

  it('não mexe no título quando o tenant não tem nome', () => {
    const store = useTenantStore()
    document.title = 'Nova Training'
    store.currentTenant = makeTenant({ name: '' })
    store.applyTheme()

    expect(document.title).toBe('Nova Training')
  })

  it('não lança erro quando não há tenant (apenas warn)', () => {
    const store = useTenantStore()
    expect(() => store.applyTheme()).not.toThrow()
  })

  it('cria elemento link do favicon se não existir', () => {
    document.querySelector('link[rel="icon"]')?.remove()
    const store = useTenantStore()
    store.currentTenant = makeTenant({ icon: 'https://icon.png' })
    store.applyTheme()

    expect(document.querySelector('link[rel="icon"]').href).toContain('icon.png')
  })

  it('ícone gravado pelo webhook do Azure não vira favicon (não é URL carregável)', () => {
    document.querySelector('link[rel="icon"]')?.remove()
    const store = useTenantStore()
    store.currentTenant = makeTenant({
      icon: '/blobServices/default/containers/nova/blobs/tenants/1/icon_2026.png',
    })
    store.applyTheme()

    expect(document.querySelector('link[rel="icon"]')).toBeNull()
  })
})

describe('tenant.store — clearTenant', () => {
  it('limpa o estado e remove do localStorage', () => {
    const store = useTenantStore()
    store.setTenant(makeTenant())
    store.clearTenant()

    expect(store.currentTenant).toBeNull()
    expect(store.error).toBeNull()
    expect(localStorage.getItem('tenant_id')).toBeNull()
  })
})

describe('tenant.store — loadTenant', () => {
  it('carrega tenant do usuário autenticado quando há token e usuário no localStorage', async () => {
    localStorage.setItem('auth_token', 'abc123')
    localStorage.setItem('user', JSON.stringify({ id: 1 }))
    tenantService.getMyTenant.mockResolvedValue(makeTenant({ id: 7 }))

    const store = useTenantStore()
    await store.loadTenant()

    expect(tenantService.getMyTenant).toHaveBeenCalled()
    expect(store.currentTenant.id).toBe(7)
  })

  it('carrega o tenant padrão (endpoint público) quando não há autenticação', async () => {
    // Sem token/user no localStorage
    tenantService.getDefault.mockResolvedValue(makeTenant({ name: 'Tenant Padrão' }))

    const store = useTenantStore()
    await store.loadTenant()

    expect(tenantService.getDefault).toHaveBeenCalled()
    expect(tenantService.getMyTenant).not.toHaveBeenCalled()
    expect(store.currentTenant?.name).toBe('Tenant Padrão')
  })

  it('propaga o erro e mantém currentTenant nulo se o tenant padrão falhar ao carregar', async () => {
    // Sem token/user no localStorage
    tenantService.getDefault.mockRejectedValue(new Error('Server Error'))

    const store = useTenantStore()
    await expect(store.loadTenant()).rejects.toThrow('Server Error')

    expect(store.currentTenant).toBeNull()
  })

  it('propaga erro quando getMyTenant falha — sem fallback para tenant padrão', async () => {
    localStorage.setItem('auth_token', 'abc123')
    localStorage.setItem('user', JSON.stringify({ id: 1 }))
    tenantService.getMyTenant.mockRejectedValue(new Error('Forbidden'))

    const store = useTenantStore()
    await expect(store.loadTenant()).rejects.toThrow('Forbidden')

    expect(tenantService.getDefault).not.toHaveBeenCalled()
    expect(store.currentTenant).toBeNull()
  })

  it('define isLoading corretamente durante o carregamento', async () => {
    localStorage.setItem('auth_token', 'abc123')
    localStorage.setItem('user', JSON.stringify({ id: 1 }))
    tenantService.getMyTenant.mockResolvedValue(makeTenant())
    const store = useTenantStore()

    const promise = store.loadTenant()
    expect(store.isLoading).toBe(true)
    await promise
    expect(store.isLoading).toBe(false)
  })
})
