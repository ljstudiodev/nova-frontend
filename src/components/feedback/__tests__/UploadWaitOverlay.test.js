import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createI18n } from 'vue-i18n'
import UploadWaitOverlay from '@/components/feedback/UploadWaitOverlay.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#112233') })),
}))

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      upload_wait: {
        title: 'Enviando seus arquivos',
        subtitle: 'Aguarde um instante, estamos finalizando',
      },
    },
  },
})

function mountOverlay(props = {}) {
  return mount(UploadWaitOverlay, {
    props,
    global: { plugins: [i18n], stubs: { Transition: false } },
  })
}

describe('UploadWaitOverlay — visibilidade', () => {
  it('não renderiza nada quando visible é false', () => {
    const wrapper = mountOverlay({ visible: false })
    expect(wrapper.find('[data-testid="upload-wait-overlay"]').exists()).toBe(false)
  })

  it('não renderiza nada por padrão', () => {
    const wrapper = mountOverlay()
    expect(wrapper.find('[data-testid="upload-wait-overlay"]').exists()).toBe(false)
  })

  it('renderiza quando visible é true', () => {
    const wrapper = mountOverlay({ visible: true })
    expect(wrapper.find('[data-testid="upload-wait-overlay"]').exists()).toBe(true)
  })

  it('aparece e some conforme visible muda', async () => {
    const wrapper = mountOverlay({ visible: false })
    await wrapper.setProps({ visible: true })
    expect(wrapper.find('[data-testid="upload-wait-overlay"]').exists()).toBe(true)
    await wrapper.setProps({ visible: false })
    expect(wrapper.find('[data-testid="upload-wait-overlay"]').exists()).toBe(false)
  })
})

describe('UploadWaitOverlay — textos', () => {
  it('usa os textos padrão do i18n', () => {
    const wrapper = mountOverlay({ visible: true })
    expect(wrapper.text()).toContain('Enviando seus arquivos')
    expect(wrapper.text()).toContain('Aguarde um instante, estamos finalizando')
  })

  it('aceita título e subtítulo próprios', () => {
    const wrapper = mountOverlay({ visible: true, title: 'Salvando logo', subtitle: 'Quase lá' })
    expect(wrapper.text()).toContain('Salvando logo')
    expect(wrapper.text()).toContain('Quase lá')
    expect(wrapper.text()).not.toContain('Enviando seus arquivos')
  })
})

describe('UploadWaitOverlay — acessibilidade e animação', () => {
  it('anuncia o estado com role="status" e aria-live educado', () => {
    const overlay = mountOverlay({ visible: true }).find('[data-testid="upload-wait-overlay"]')
    expect(overlay.attributes('role')).toBe('status')
    expect(overlay.attributes('aria-live')).toBe('polite')
  })

  it('esconde os ícones animados dos leitores de tela', () => {
    const stage = mountOverlay({ visible: true }).find('[data-testid="upload-wait-stage"]')
    expect(stage.attributes('aria-hidden')).toBe('true')
  })

  it('renderiza vários ícones subindo', () => {
    const particles = mountOverlay({ visible: true }).findAll('[data-testid="upload-wait-particle"]')
    expect(particles.length).toBeGreaterThanOrEqual(10)
  })

  it('cada ícone recebe posição, tamanho, atraso e duração próprios', () => {
    const particles = mountOverlay({ visible: true }).findAll('[data-testid="upload-wait-particle"]')
    const delays = new Set(particles.map((p) => p.element.style.getPropertyValue('--delay')))
    const xs = new Set(particles.map((p) => p.element.style.getPropertyValue('--x')))
    expect(delays.size).toBeGreaterThan(5)
    expect(xs.size).toBe(particles.length)
    for (const p of particles) {
      expect(p.element.style.getPropertyValue('--size')).toMatch(/px$/)
      expect(p.element.style.getPropertyValue('--duration')).toMatch(/s$/)
    }
  })

  it('usa sempre as mesmas posições (sem aleatoriedade)', () => {
    const read = () =>
      mountOverlay({ visible: true })
        .findAll('[data-testid="upload-wait-particle"]')
        .map((p) => p.element.style.getPropertyValue('--x'))
    expect(read()).toEqual(read())
  })
})
