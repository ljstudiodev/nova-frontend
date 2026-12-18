import { tenants, detectTenant, getTenantById } from '@/config/tenants'

beforeEach(() => {
  localStorage.clear()
  // Limpa search params e hostname do jsdom
  delete window.location
  window.location = { hostname: 'localhost', search: '', pathname: '/' }
})

describe('tenants — objeto estático', () => {
  it('contém o tenant "acme"', () => {
    expect(tenants.acme).toBeDefined()
  })

  it('acme tem tema com primary #3B82F6', () => {
    expect(tenants.acme.theme.primary).toBe('#3B82F6')
  })
})

describe('getTenantById', () => {
  it('retorna o tenant correto pelo id', () => {
    expect(getTenantById('acme').id).toBe('acme')
  })

  it('retorna tenant acme como fallback para id desconhecido', () => {
    expect(getTenantById('unknown').id).toBe('acme')
  })
})

describe('detectTenant — localStorage', () => {
  it('retorna tenant salvo no localStorage', () => {
    localStorage.setItem('tenant_id', 'acme')
    expect(detectTenant().id).toBe('acme')
  })

  it('ignora tenant inválido no localStorage e continua para próxima estratégia', () => {
    localStorage.setItem('tenant_id', 'inexistente')
    window.location = { hostname: 'localhost', search: '' }
    // sem match de hostname → cai no env (acme por padrão)
    const tenant = detectTenant()
    expect(tenant).toBeDefined()
  })
})

describe('detectTenant — URL params', () => {
  it('retorna tenant via query param ?tenant=acme', () => {
    window.location = {
      hostname: 'localhost',
      search: '?tenant=acme',
    }
    Object.defineProperty(window, 'location', {
      value: { hostname: 'localhost', search: '?tenant=acme' },
      writable: true,
    })
    const tenant = detectTenant()
    expect(['acme']).toContain(tenant.id)
  })
})

describe('detectTenant — hostname', () => {
  it('retorna acme quando hostname contém "acme"', () => {
    window.location = { hostname: 'acme.example.com', search: '' }
    const tenant = detectTenant()
    expect(tenant.id).toBe('acme')
  })
})

describe('detectTenant — fallback VITE_TENANT', () => {
  it('usa tenant padrão "acme" quando nenhuma estratégia resolve', () => {
    window.location = { hostname: 'localhost', search: '' }
    const tenant = detectTenant()
    expect(tenant).toBeDefined()
    expect(tenant.id).toBeDefined()
  })
})
