import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import BaseButton from '@/components/buttons/BaseButton.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const mountButton = (props = {}, slots = {}) =>
  mount(BaseButton, {
    props,
    slots,
    global: {
      stubs: {
        RouterLink: { name: 'RouterLink', template: '<a class="router-link-stub"><slot /></a>' },
      },
    },
  })

describe('BaseButton — renderização inicial', () => {
  it('renderiza o texto da prop text', () => {
    const w = mountButton({ text: 'Salvar' })
    expect(w.text()).toBe('Salvar')
  })

  it('renderiza conteúdo do slot default', () => {
    const w = mountButton({}, { default: 'Conteúdo Slot' })
    expect(w.text()).toBe('Conteúdo Slot')
  })

  it('renderiza como <button> por padrão', () => {
    const w = mountButton()
    expect(w.element.tagName).toBe('BUTTON')
  })

  it('renderiza como <a> quando href é fornecido', () => {
    const w = mountButton({ href: 'https://example.com' })
    expect(w.element.tagName).toBe('A')
  })

  it('renderiza como RouterLink quando to é fornecido', () => {
    const w = mountButton({ to: '/home' })
    expect(w.findComponent({ name: 'RouterLink' }).exists()).toBe(true)
  })
})

describe('BaseButton — estado de loading e disabled', () => {
  it('exibe spinner quando loading=true', () => {
    const w = mountButton({ loading: true })
    expect(w.find('svg.animate-spin').exists()).toBe(true)
  })

  it('não exibe spinner quando loading=false', () => {
    const w = mountButton({ loading: false })
    expect(w.find('svg.animate-spin').exists()).toBe(false)
  })

  it('desabilita o elemento quando loading=true', () => {
    const w = mountButton({ loading: true })
    expect(w.element.disabled).toBe(true)
  })

  it('desabilita o elemento quando disabled=true', () => {
    const w = mountButton({ disabled: true })
    expect(w.element.disabled).toBe(true)
  })

  it('não desabilita quando loading=false e disabled=false', () => {
    const w = mountButton({ loading: false, disabled: false })
    expect(w.element.disabled).toBe(false)
  })
})

describe('BaseButton — eventos', () => {
  it('emite evento click ao ser clicado', async () => {
    const w = mountButton({ text: 'Ok' })
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })

  it('não emite click quando disabled=true', async () => {
    const w = mountButton({ disabled: true })
    await w.trigger('click')
    expect(w.emitted('click')).toBeUndefined()
  })

  it('não emite click quando loading=true', async () => {
    const w = mountButton({ loading: true })
    await w.trigger('click')
    expect(w.emitted('click')).toBeUndefined()
  })
})

describe('BaseButton — variantes', () => {
  it('variant="primary" aplica classe btn-primary (padrão)', () => {
    const w = mountButton()
    expect(w.classes()).toContain('btn-primary')
  })

  it('variant="secondary" aplica classe btn-secondary', () => {
    const w = mountButton({ variant: 'secondary' })
    expect(w.classes()).toContain('btn-secondary')
  })

  it('variant="danger" aplica classe btn-danger', () => {
    const w = mountButton({ variant: 'danger' })
    expect(w.classes()).toContain('btn-danger')
  })

  it('variant="success" aplica classe btn-success', () => {
    const w = mountButton({ variant: 'success' })
    expect(w.classes()).toContain('btn-success')
  })

  it('variant="ghost" aplica classe btn-ghost', () => {
    const w = mountButton({ variant: 'ghost' })
    expect(w.classes()).toContain('btn-ghost')
  })

  it('variant="link" aplica classe btn-link', () => {
    const w = mountButton({ variant: 'link' })
    expect(w.classes()).toContain('btn-link')
  })
})

describe('BaseButton — tamanhos', () => {
  it('size="xs" aplica px-2.5', () => {
    const w = mountButton({ size: 'xs' })
    expect(w.classes()).toContain('px-2.5')
  })

  it('size="sm" aplica px-3', () => {
    const w = mountButton({ size: 'sm' })
    expect(w.classes()).toContain('px-3')
  })

  it('size="md" aplica px-4 (padrão)', () => {
    const w = mountButton()
    expect(w.classes()).toContain('px-4')
  })

  it('size="lg" aplica px-5', () => {
    const w = mountButton({ size: 'lg' })
    expect(w.classes()).toContain('px-5')
  })

  it('size="xl" aplica px-6', () => {
    const w = mountButton({ size: 'xl' })
    expect(w.classes()).toContain('px-6')
  })
})

describe('BaseButton — largura e ícones', () => {
  it('block=true aplica classe w-full', () => {
    const w = mountButton({ block: true })
    expect(w.classes()).toContain('w-full')
  })

  it('block=false não aplica classe w-full', () => {
    const w = mountButton({ block: false })
    expect(w.classes()).not.toContain('w-full')
  })

  it('renderiza iconLeft quando fornecido', () => {
    const TestIcon = { template: '<svg class="icon-left-test" />' }
    const w = mountButton({ iconLeft: TestIcon, text: 'Botão' })
    expect(w.find('.icon-left-test').exists()).toBe(true)
  })

  it('renderiza iconRight quando fornecido', () => {
    const TestIcon = { template: '<svg class="icon-right-test" />' }
    const w = mountButton({ iconRight: TestIcon, text: 'Botão' })
    expect(w.find('.icon-right-test').exists()).toBe(true)
  })

  it('não renderiza iconLeft quando não fornecido', () => {
    const w = mountButton({ text: 'Botão' })
    expect(w.find('.icon-left-test').exists()).toBe(false)
  })
})
