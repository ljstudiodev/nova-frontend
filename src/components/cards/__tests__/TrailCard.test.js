import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import TrailCard from '@/components/cards/TrailCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const makeTrail = (overrides = {}) => ({
  id: 1,
  name: 'Trilha Frontend',
  description: null,
  courses: [],
  created_at: null,
  ...overrides,
})

const mountCard = (trail = makeTrail()) =>
  mount(TrailCard, { props: { trail } })

describe('TrailCard — renderização inicial', () => {
  it('renderiza o nome da trilha', () => {
    const w = mountCard(makeTrail({ name: 'Trilha Backend' }))
    expect(w.text()).toContain('Trilha Backend')
  })

  it('exibe a contagem de cursos quando courses está definido', () => {
    const w = mountCard(makeTrail({ courses: [{ id: 1 }, { id: 2 }] }))
    expect(w.text()).toContain('2')
  })

  it('exibe 0 quando courses é undefined', () => {
    const w = mountCard(makeTrail({ courses: undefined }))
    expect(w.text()).toContain('0')
  })

  it('exibe a descrição quando disponível', () => {
    const w = mountCard(makeTrail({ description: 'Aprenda do zero ao avançado' }))
    expect(w.text()).toContain('Aprenda do zero ao avançado')
  })

  it('não exibe parágrafo de descrição quando description é nulo', () => {
    const w = mountCard(makeTrail({ description: null }))
    expect(w.text()).not.toContain('Aprenda')
  })

  it('exibe data formatada quando created_at está definido', () => {
    const w = mountCard(makeTrail({ created_at: '2024-06-15T12:00:00.000Z' }))
    expect(w.text()).toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })

  it('não exibe data quando created_at é nulo', () => {
    const w = mountCard(makeTrail({ created_at: null }))
    expect(w.text()).not.toMatch(/\d{2}\/\d{2}\/\d{4}/)
  })
})

describe('TrailCard — eventos', () => {
  it('emite view com a trilha ao clicar em "Ver Detalhes"', async () => {
    const trail = makeTrail({ id: 5 })
    const w = mountCard(trail)
    await w.find('.view-button').trigger('click')
    expect(w.emitted('view')[0][0]).toEqual(trail)
  })

  it('emite edit com a trilha ao clicar no botão de editar', async () => {
    const trail = makeTrail({ id: 5 })
    const w = mountCard(trail)
    await w.find('[title="Editar"]').trigger('click')
    expect(w.emitted('edit')[0][0]).toEqual(trail)
  })

  it('emite delete com a trilha ao clicar no botão de deletar', async () => {
    const trail = makeTrail({ id: 5 })
    const w = mountCard(trail)
    await w.find('[title="Deletar"]').trigger('click')
    expect(w.emitted('delete')[0][0]).toEqual(trail)
  })
})
