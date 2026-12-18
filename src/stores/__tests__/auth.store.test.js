import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth.store'

// Mocks para evitar chamadas reais e timers vazando entre testes
vi.mock('@/services/auth.service', () => ({
  default: {
    getUser: vi.fn(() => null),
    getToken: vi.fn(() => null),
    isTokenExpired: vi.fn(() => false),
    getTimeUntilExpiry: vi.fn(() => 600_000),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    refreshToken: vi.fn(),
    clearAuthData: vi.fn(),
    hasPreferences: vi.fn(() => false),
    setHasPreferences: vi.fn(),
  },
}))

vi.mock('@/services/tenant.service', () => ({
  default: {
    getMyTenant: vi.fn(),
    getDefault: vi.fn().mockResolvedValue({ id: 1, name: 'Default', theme: {} }),
  },
}))

// O refresh passa pelo single-flight de lib/axios (evita corrida com o interceptor de 401)
vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  performTokenRefresh: vi.fn(),
}))

import authService from '@/services/auth.service'
import { performTokenRefresh } from '@/lib/axios'

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  vi.clearAllMocks()

  // Valores padrão para a inicialização da store
  authService.getUser.mockReturnValue(null)
  authService.getToken.mockReturnValue(null)
  authService.isTokenExpired.mockReturnValue(false)
  authService.getTimeUntilExpiry.mockReturnValue(600_000)

  setActivePinia(createPinia())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('auth.store — estado inicial', () => {
  it('começa sem usuário e sem token', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
    expect(store.token).toBeNull()
  })
})

describe('auth.store — computed: role', () => {
  it('retorna null quando não há usuário', () => {
    const store = useAuthStore()
    expect(store.role).toBeNull()
  })

  it('retorna a role em lowercase', () => {
    authService.getUser.mockReturnValue({ id: 1, role: 'ADMIN' })
    setActivePinia(createPinia())
    const store = useAuthStore()
    expect(store.role).toBe('admin')
  })

  it('retorna null quando usuário não tem role', () => {
    authService.getUser.mockReturnValue({ id: 1 })
    setActivePinia(createPinia())
    const store = useAuthStore()
    expect(store.role).toBeNull()
  })
})

describe('auth.store — computed: isAuthenticated', () => {
  it('retorna false quando não há token', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })

  it('retorna true quando há token válido', () => {
    authService.getToken.mockReturnValue('valid-token')
    authService.isTokenExpired.mockReturnValue(false)
    setActivePinia(createPinia())
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(true)
  })

  it('retorna false quando token está expirado', () => {
    authService.getToken.mockReturnValue('expired-token')
    authService.isTokenExpired.mockReturnValue(true)
    setActivePinia(createPinia())
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
  })
})

describe('auth.store — hasRole / hasAnyRole', () => {
  beforeEach(() => {
    authService.getUser.mockReturnValue({ id: 1, role: 'manager' })
    setActivePinia(createPinia())
  })

  it('hasRole retorna true para a role correta', () => {
    const store = useAuthStore()
    expect(store.hasRole('manager')).toBe(true)
  })

  it('hasRole retorna false para role diferente', () => {
    const store = useAuthStore()
    expect(store.hasRole('admin')).toBe(false)
  })

  it('hasRole é case-insensitive', () => {
    const store = useAuthStore()
    expect(store.hasRole('MANAGER')).toBe(true)
  })

  it('hasAnyRole retorna true se a role está na lista', () => {
    const store = useAuthStore()
    expect(store.hasAnyRole(['admin', 'manager', 'user'])).toBe(true)
  })

  it('hasAnyRole retorna false se a role não está na lista', () => {
    const store = useAuthStore()
    expect(store.hasAnyRole(['admin', 'superuser'])).toBe(false)
  })
})

describe('auth.store — updateUser', () => {
  it('atualiza user e persiste no localStorage', () => {
    const store = useAuthStore()
    store.updateUser({ id: 1, name: 'João', role: 'admin' })

    expect(store.user.name).toBe('João')
    const saved = JSON.parse(localStorage.getItem('user'))
    expect(saved.name).toBe('João')
    expect(localStorage.getItem('role')).toBe('admin')
  })
})

describe('auth.store — checkAuth', () => {
  it('retorna false e limpa dados quando token está expirado', () => {
    authService.isTokenExpired.mockReturnValue(true)
    const store = useAuthStore()

    const result = store.checkAuth()

    expect(result).toBe(false)
    expect(authService.clearAuthData).toHaveBeenCalled()
    expect(store.token).toBeNull()
    expect(store.user).toBeNull()
  })

  it('retorna true e restaura token/user quando autenticação é válida', () => {
    authService.isTokenExpired.mockReturnValue(false)
    authService.getToken.mockReturnValue('valid-token')
    authService.getUser.mockReturnValue({ id: 1, name: 'Maria' })

    const store = useAuthStore()
    const result = store.checkAuth()

    expect(result).toBe(true)
    expect(store.token).toBe('valid-token')
    expect(store.user.name).toBe('Maria')
  })

  it('retorna false quando não há token nem usuário', () => {
    authService.isTokenExpired.mockReturnValue(false)
    authService.getToken.mockReturnValue(null)
    authService.getUser.mockReturnValue(null)

    const store = useAuthStore()
    const result = store.checkAuth()

    expect(result).toBe(false)
  })
})

describe('auth.store — login', () => {
  it('armazena token e user após login bem-sucedido', async () => {
    authService.login.mockResolvedValue({
      access_token: 'jwt-token',
      user: { id: 1, name: 'Ana', role: 'student' },
    })

    const store = useAuthStore()
    await store.login({ email: 'ana@email.com', password: '123456' })

    expect(store.token).toBe('jwt-token')
    expect(store.user.name).toBe('Ana')
  })

  it('hasPreferences vira true após login quando o backend informa que há preferências', async () => {
    authService.hasPreferences.mockReturnValue(false)
    const store = useAuthStore()
    expect(store.hasPreferences).toBe(false)

    authService.login.mockResolvedValue({ access_token: 't', user: { id: 1 }, has_preferences: true })
    authService.hasPreferences.mockReturnValue(true)
    await store.login({ email: 'a@a.com', password: '123456' })

    // valor já desembrulhado pelo Pinia (boolean, sem `.value`)
    expect(store.hasPreferences).toBe(true)
  })

  it('hasPreferences continua false após login de quem não tem preferências', async () => {
    authService.hasPreferences.mockReturnValue(false)
    authService.login.mockResolvedValue({ access_token: 't', user: { id: 1 }, has_preferences: false })
    const store = useAuthStore()
    await store.login({ email: 'a@a.com', password: '123456' })

    expect(store.hasPreferences).toBe(false)
  })

  it('setHasPreferences grava no authService e atualiza o estado', () => {
    const store = useAuthStore()
    store.setHasPreferences(true)

    expect(authService.setHasPreferences).toHaveBeenCalledWith(true)
    expect(store.hasPreferences).toBe(true)
  })

  it('propaga o erro quando login falha', async () => {
    authService.login.mockRejectedValue(new Error('Credenciais inválidas'))
    const store = useAuthStore()

    await expect(store.login({ email: 'x', password: 'y' })).rejects.toThrow('Credenciais inválidas')
  })
})

describe('auth.store — register', () => {
  it('retorna a resposta do serviço', async () => {
    authService.register.mockResolvedValue({ id: 1, name: 'Novo' })
    const store = useAuthStore()
    const result = await store.register({ name: 'Novo', email: 'x@x.com', password: '123' })
    expect(result).toEqual({ id: 1, name: 'Novo' })
  })

  it('propaga erro quando register falha', async () => {
    authService.register.mockRejectedValue(new Error('Email já cadastrado'))
    const store = useAuthStore()
    await expect(store.register({})).rejects.toThrow('Email já cadastrado')
  })
})

describe('auth.store — refreshToken', () => {
  it('atualiza token com o valor retornado pelo serviço', async () => {
    performTokenRefresh.mockResolvedValue('new-token')
    authService.getToken.mockReturnValue('old-token')
    authService.getUser.mockReturnValue({ id: 1 })
    authService.logout.mockResolvedValue()
    setActivePinia(createPinia())
    const store = useAuthStore()

    const newToken = await store.refreshToken()
    expect(newToken).toBe('new-token')
    expect(store.token).toBe('new-token')
    expect(authService.refreshToken).not.toHaveBeenCalled()
  })

  it('chama logout e redireciona quando refresh falha', async () => {
    performTokenRefresh.mockRejectedValue(new Error('Expirado'))
    authService.logout.mockResolvedValue()
    setActivePinia(createPinia())

    // Garante que window.location.pathname não é /login
    delete window.location
    window.location = { pathname: '/', href: '' }

    const store = useAuthStore()
    await expect(store.refreshToken()).rejects.toThrow('Expirado')
    expect(authService.logout).toHaveBeenCalled()
  })
})

describe('auth.store — initActivityMonitoring', () => {
  it('adiciona event listeners de atividade', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const store = useAuthStore()
    store.initActivityMonitoring()

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click']
    events.forEach((evt) => {
      expect(addSpy).toHaveBeenCalledWith(evt, expect.any(Function), { passive: true })
    })
    addSpy.mockRestore()
  })
})

describe('auth.store — logout', () => {
  it('limpa user e token após logout', async () => {
    authService.getToken.mockReturnValue('token')
    authService.getUser.mockReturnValue({ id: 1 })
    authService.logout.mockResolvedValue()
    setActivePinia(createPinia())

    const store = useAuthStore()
    await store.logout()

    expect(store.user).toBeNull()
    expect(store.token).toBeNull()
  })

  it('zera hasPreferences no logout', async () => {
    authService.hasPreferences.mockReturnValue(true)
    authService.logout.mockResolvedValue()
    setActivePinia(createPinia())

    const store = useAuthStore()
    expect(store.hasPreferences).toBe(true)
    await store.logout()

    expect(store.hasPreferences).toBe(false)
  })

  it('limpa user e token mesmo quando authService.logout lança erro', async () => {
    authService.logout.mockRejectedValue(new Error('Server error'))
    const store = useAuthStore()

    // try/finally sem catch: o erro ainda é propagado, mas o finally roda antes
    await expect(store.logout()).rejects.toThrow('Server error')

    // O bloco finally zerou user e token antes de propagar o erro
    expect(store.user).toBeNull()
    expect(store.token).toBeNull()
  })
})
