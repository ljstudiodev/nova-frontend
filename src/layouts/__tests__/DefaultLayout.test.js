import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

// Os componentes reais do layout puxam imagens e stores; aqui só interessa como o layout os organiza.
vi.mock('@/components/layout', () => ({
  AnnouncementBar: { template: '<div data-testid="announcement" />' },
  Sidebar: { template: '<div data-testid="sidebar" />' },
  Footer: { template: '<footer data-testid="footer" />' },
}))
vi.mock('@/components/achievements', () => ({
  AchievementUnlockedToast: { template: '<div />' },
}))

vi.mock('@/composables/useAchievementNotifier', () => ({
  useAchievementNotifier: () => ({
    current: null,
    groupedCount: 0,
    closeToast: vi.fn(),
    openGrouped: vi.fn(),
  }),
}))

const Page = { template: '<div data-testid="page">página</div>' }

const mountAt = async (path, routes) => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  return mount(DefaultLayout, { global: { plugins: [router] } })
}

const routes = [
  { path: '/normal', component: Page },
  { path: '/fluxo', component: Page, meta: { fullHeight: true } },
  { path: '/falso', component: Page, meta: { fullHeight: false } },
]

describe('DefaultLayout — telas normais', () => {
  it('mostra o rodapé', async () => {
    const w = await mountAt('/normal', routes)
    expect(w.find('[data-testid="footer"]').exists()).toBe(true)
  })

  it('a página rola normalmente (altura mínima, sem travar a altura)', async () => {
    const w = await mountAt('/normal', routes)
    const root = w.find('[data-testid="default-layout"]')
    expect(root.classes()).toContain('min-h-screen')
    expect(root.classes()).not.toContain('h-screen')
    expect(root.classes()).not.toContain('overflow-y-hidden')
  })

  it('meta fullHeight=false também é tela normal', async () => {
    const w = await mountAt('/falso', routes)
    expect(w.find('[data-testid="footer"]').exists()).toBe(true)
  })

  it('mantém cabeçalho e conteúdo', async () => {
    const w = await mountAt('/normal', routes)
    expect(w.find('[data-testid="announcement"]').exists()).toBe(true)
    expect(w.find('[data-testid="sidebar"]').exists()).toBe(true)
    expect(w.find('[data-testid="page"]').exists()).toBe(true)
  })
})

describe('DefaultLayout — tela de altura cheia (meta.fullHeight)', () => {
  it('não mostra o rodapé', async () => {
    const w = await mountAt('/fluxo', routes)
    expect(w.find('[data-testid="footer"]').exists()).toBe(false)
  })

  it('trava a altura na janela e esconde o excesso (a página não rola)', async () => {
    const w = await mountAt('/fluxo', routes)
    const root = w.find('[data-testid="default-layout"]')
    expect(root.classes()).toContain('h-screen')
    expect(root.classes()).toContain('overflow-y-hidden')
    expect(root.classes()).not.toContain('min-h-screen')
  })

  it('o miolo pode encolher e o container repassa a altura para a tela', async () => {
    const w = await mountAt('/fluxo', routes)
    expect(w.find('main').classes()).toContain('min-h-0')
    expect(w.find('main > div').classes()).toContain('h-full')
  })

  it('continua mostrando cabeçalho e conteúdo', async () => {
    const w = await mountAt('/fluxo', routes)
    expect(w.find('[data-testid="announcement"]').exists()).toBe(true)
    expect(w.find('[data-testid="sidebar"]').exists()).toBe(true)
    expect(w.find('[data-testid="page"]').exists()).toBe(true)
  })

  it('muda de navegação normal para fluxo e de volta, no mesmo layout', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes })
    await router.push('/normal')
    await router.isReady()
    const w = mount(DefaultLayout, { global: { plugins: [router] } })
    expect(w.find('[data-testid="footer"]').exists()).toBe(true)
    await router.push('/fluxo')
    expect(w.find('[data-testid="footer"]').exists()).toBe(false)
    await router.push('/normal')
    expect(w.find('[data-testid="footer"]').exists()).toBe(true)
  })
})
