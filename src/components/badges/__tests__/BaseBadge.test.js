import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { BaseBadge } from '@/components/badges'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const mountBadge = (props = {}, slots = {}) =>
  mount(BaseBadge, { props, slots })

describe('BaseBadge — renderização inicial', () => {
  it('renderiza o texto da prop text', () => {
    const w = mountBadge({ text: 'Ativo' })
    expect(w.text()).toBe('Ativo')
  })

  it('renderiza conteúdo do slot quando fornecido', () => {
    const w = mountBadge({}, { default: 'Conteúdo do Slot' })
    expect(w.text()).toBe('Conteúdo do Slot')
  })

  it('renderiza vazio quando text não é informado e não há slot', () => {
    const w = mountBadge()
    expect(w.text()).toBe('')
  })

  it('aplica variante "default" por padrão', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('badge-default')
  })

  it('aplica tamanho "md" por padrão', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('px-2.5')
  })
})

describe('BaseBadge — classes base sempre presentes', () => {
  it('contém a classe inline-flex', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('inline-flex')
  })

  it('contém a classe items-center', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('items-center')
  })

  it('contém a classe font-semibold', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('font-semibold')
  })

  it('contém a classe rounded-full', () => {
    const w = mountBadge()
    expect(w.find('span').classes()).toContain('rounded-full')
  })
})

describe('BaseBadge — variantes', () => {
  it('variant="default" aplica badge-default', () => {
    const w = mountBadge({ variant: 'default' })
    expect(w.find('span').classes()).toContain('badge-default')
  })

  it('variant="primary" aplica badge-primary', () => {
    const w = mountBadge({ variant: 'primary' })
    expect(w.find('span').classes()).toContain('badge-primary')
  })

  it('variant="success" aplica badge-success', () => {
    const w = mountBadge({ variant: 'success' })
    expect(w.find('span').classes()).toContain('badge-success')
  })

  it('variant="warning" aplica badge-warning', () => {
    const w = mountBadge({ variant: 'warning' })
    expect(w.find('span').classes()).toContain('badge-warning')
  })

  it('variant="danger" aplica badge-danger', () => {
    const w = mountBadge({ variant: 'danger' })
    expect(w.find('span').classes()).toContain('badge-danger')
  })

  it('variant="info" aplica badge-info', () => {
    const w = mountBadge({ variant: 'info' })
    expect(w.find('span').classes()).toContain('badge-info')
  })

  it('cada variante aplica apenas sua própria classe de variante', () => {
    const w = mountBadge({ variant: 'success' })
    const classes = w.find('span').classes()
    expect(classes).not.toContain('badge-default')
    expect(classes).not.toContain('badge-primary')
    expect(classes).not.toContain('badge-warning')
  })
})

describe('BaseBadge — tamanhos', () => {
  it('size="sm" aplica px-2 e text-xs', () => {
    const w = mountBadge({ size: 'sm' })
    const classes = w.find('span').classes()
    expect(classes).toContain('px-2')
    expect(classes).toContain('text-xs')
  })

  it('size="md" aplica px-2.5 e text-xs', () => {
    const w = mountBadge({ size: 'md' })
    const classes = w.find('span').classes()
    expect(classes).toContain('px-2.5')
    expect(classes).toContain('text-xs')
  })

  it('size="lg" aplica px-3 e text-sm', () => {
    const w = mountBadge({ size: 'lg' })
    const classes = w.find('span').classes()
    expect(classes).toContain('px-3')
    expect(classes).toContain('text-sm')
  })

  it('size="sm" não aplica classes de outros tamanhos', () => {
    const w = mountBadge({ size: 'sm' })
    const classes = w.find('span').classes()
    expect(classes).not.toContain('px-2.5')
    expect(classes).not.toContain('px-3')
    expect(classes).not.toContain('text-sm')
  })

  it('size="lg" não aplica classes dos tamanhos menores', () => {
    const w = mountBadge({ size: 'lg' })
    const classes = w.find('span').classes()
    expect(classes).not.toContain('px-2')
    expect(classes).not.toContain('px-2.5')
    expect(classes).not.toContain('text-xs')
  })
})
