import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import PageHeader from '@/components/headers/PageHeader.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#112233'), secondaryColor: ref('#445566') })),
}))

const mountHeader = (props = {}, slots = {}) =>
  mount(PageHeader, { props: { title: 'Cursos', ...props }, slots })

const hero = (w) => w.find('[data-testid="page-header-hero"]')

describe('PageHeader — padrão', () => {
  it('mostra o título e o subtítulo', () => {
    const w = mountHeader({ subtitle: 'Gerencie os cursos' })
    expect(w.find('h1').text()).toBe('Cursos')
    expect(w.text()).toContain('Gerencie os cursos')
  })

  it('sem subtítulo, não desenha o parágrafo', () => {
    expect(mountHeader().find('p').exists()).toBe(false)
  })

  it('usa o espaço generoso de sempre (py-12, título grande, margem embaixo)', () => {
    const w = mountHeader({ subtitle: 'x' })
    expect(hero(w).classes()).toContain('py-12')
    expect(hero(w).classes()).not.toContain('py-5')
    expect(w.find('h1').classes()).toEqual(
      expect.arrayContaining(['text-3xl', 'md:text-4xl', 'mb-2']),
    )
    expect(w.find('p').classes()).toContain('text-lg')
    expect(w.find('[data-testid="page-header"]').classes()).toContain('mb-6')
  })

  it('o botão de ação só aparece com showButton', async () => {
    const w = mountHeader({ showButton: true, buttonText: 'Novo curso' })
    expect(w.find('.button-action').text()).toContain('Novo curso')
    await w.find('.button-action').trigger('click')
    expect(w.emitted('action-click')).toBeTruthy()
    expect(mountHeader().find('.button-action').exists()).toBe(false)
  })

  it('o slot actions substitui o botão', () => {
    const w = mountHeader({ showButton: true }, { actions: '<span data-testid="custom">x</span>' })
    expect(w.find('[data-testid="custom"]').exists()).toBe(true)
    expect(w.find('.button-action').exists()).toBe(false)
  })

  it('o slot back vem antes do título', () => {
    const w = mountHeader({}, { back: '<a data-testid="back">Voltar</a>' })
    const html = w.html()
    expect(html.indexOf('data-testid="back"')).toBeLessThan(html.indexOf('<h1'))
  })

  it('migalhas só com showBreadcrumbs', () => {
    expect(mountHeader().find('nav').exists()).toBe(false)
    expect(mountHeader({ showBreadcrumbs: true }).find('nav').text()).toContain('Cursos')
  })
})

describe('PageHeader — compact', () => {
  it('diminui o espaço acima e abaixo (py-8, em vez de py-12) e tira a margem de baixo', () => {
    const w = mountHeader({ compact: true })
    expect(hero(w).classes()).toContain('py-8')
    expect(hero(w).classes()).not.toContain('py-12')
    expect(w.find('[data-testid="page-header"]').classes()).toContain('mb-0')
    expect(w.find('[data-testid="page-header"]').classes()).not.toContain('mb-6')
  })

  it('mantém a letra padrão do hero (título e subtítulo no mesmo tamanho do modo normal)', () => {
    const normal = mountHeader({ subtitle: 'Etapa 1 de 4' })
    const compact = mountHeader({ compact: true, subtitle: 'Etapa 1 de 4' })
    expect(compact.find('h1').classes()).toEqual(
      expect.arrayContaining(['text-3xl', 'md:text-4xl', 'font-bold', 'mb-2']),
    )
    expect(compact.find('h1').classes()).toEqual(normal.find('h1').classes())
    expect(compact.find('p').classes()).toEqual(normal.find('p').classes())
    expect(compact.find('p').classes()).toContain('text-lg')
  })

  it('continua mostrando o slot back, o título e o subtítulo', () => {
    const w = mountHeader(
      { compact: true, subtitle: 'Etapa 2 de 4' },
      { back: '<a data-testid="back">Voltar</a>' },
    )
    expect(w.find('[data-testid="back"]').exists()).toBe(true)
    expect(w.find('h1').text()).toBe('Cursos')
    expect(w.text()).toContain('Etapa 2 de 4')
  })

  it('continua ocupando a largura da janela, com a cor do tenant', () => {
    const w = mountHeader({ compact: true })
    expect(hero(w).classes()).toContain('w-screen')
    expect(hero(w).classes()).toContain('hero-banner')
  })
})
