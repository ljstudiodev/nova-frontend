import { shallowMount } from '@vue/test-utils'
import App from '@/App.vue'

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(),
}))

import { useAuthStore } from '@/stores/auth.store'

let mockAuthStore

beforeEach(() => {
  vi.clearAllMocks()
  mockAuthStore = {
    checkAuth: vi.fn(),
  }
  useAuthStore.mockReturnValue(mockAuthStore)
})

const mountApp = () => shallowMount(App)

describe('App — ciclo de vida', () => {
  it('chama checkAuth ao montar o componente', () => {
    mountApp()
    expect(mockAuthStore.checkAuth).toHaveBeenCalledTimes(1)
  })
})
