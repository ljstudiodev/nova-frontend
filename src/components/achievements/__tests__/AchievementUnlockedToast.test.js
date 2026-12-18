import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AchievementUnlockedToast from '@/components/achievements/AchievementUnlockedToast.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      achievements: {
        unlocked: 'Conquista desbloqueada',
        new_many: 'Você tem {count} conquistas novas',
        view_all: 'Ver conquistas',
        close: 'Fechar',
      },
    },
  },
})

const badge = { id: 1, name: 'Maratonista Ouro', level: 'GOLD', icon_key: 'trophy', background_color: '#1e40af' }

function mountToast(props = {}) {
  return mount(AchievementUnlockedToast, {
    props,
    global: { plugins: [i18n], stubs: { Teleport: true, Transition: false } },
  })
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('AchievementUnlockedToast — aviso agrupado', () => {
  it('count > 0 mostra "Você tem N conquistas novas" e a ação, ignorando o badge', () => {
    const wrapper = mountToast({ badge, count: 5 })

    expect(wrapper.find('[data-testid="grouped-toast"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Você tem 5 conquistas novas')
    expect(wrapper.text()).toContain('Ver conquistas')
    expect(wrapper.text()).not.toContain('Maratonista Ouro')
  })

  it('clicar no aviso emite open', async () => {
    const wrapper = mountToast({ count: 4 })

    await wrapper.find('[data-testid="grouped-toast"]').trigger('click')

    expect(wrapper.emitted('open')).toHaveLength(1)
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('o × emite close sem abrir', async () => {
    const wrapper = mountToast({ count: 4 })

    await wrapper.find('[data-testid="grouped-close"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('open')).toBeUndefined()
  })

  it('fecha sozinho depois de duration', async () => {
    const wrapper = mountToast({ count: 0, duration: 3000 })

    await wrapper.setProps({ count: 4 })
    vi.advanceTimersByTime(3000)

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('count 0 e sem badge não mostra nada', () => {
    const wrapper = mountToast({ count: 0, badge: null })

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })
})

describe('AchievementUnlockedToast', () => {
  it('sem badge não mostra nada', () => {
    const wrapper = mountToast({ badge: null })

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('com badge mostra o título e o nome da conquista', () => {
    const wrapper = mountToast({ badge })

    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Conquista desbloqueada')
    expect(wrapper.text()).toContain('Maratonista Ouro')
  })

  it('emite close ao clicar', async () => {
    const wrapper = mountToast({ badge })

    await wrapper.find('[role="status"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('fecha sozinho depois de duration', async () => {
    const wrapper = mountToast({ badge: null, duration: 3000 })

    await wrapper.setProps({ badge })
    vi.advanceTimersByTime(2999)
    expect(wrapper.emitted('close')).toBeUndefined()
    vi.advanceTimersByTime(1)

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('duration 0 desliga o fechamento automático', async () => {
    const wrapper = mountToast({ badge: null, duration: 0 })

    await wrapper.setProps({ badge })
    vi.advanceTimersByTime(60000)

    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('trocar de badge reinicia o tempo; sem badge cancela', async () => {
    const wrapper = mountToast({ badge, duration: 3000 })

    await wrapper.setProps({ badge: { ...badge, id: 2 } })
    vi.advanceTimersByTime(2000)
    await wrapper.setProps({ badge: { ...badge, id: 3 } })
    vi.advanceTimersByTime(2000)
    expect(wrapper.emitted('close')).toBeUndefined()

    await wrapper.setProps({ badge: null })
    vi.advanceTimersByTime(10000)
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('desmontar cancela o temporizador pendente', async () => {
    const wrapper = mountToast({ badge: null, duration: 3000 })
    await wrapper.setProps({ badge })

    wrapper.unmount()
    vi.advanceTimersByTime(5000)

    expect(wrapper.emitted('close')).toBeUndefined()
  })
})
