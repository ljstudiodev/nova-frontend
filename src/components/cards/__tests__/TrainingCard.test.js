import { mount } from '@vue/test-utils'
import TrainingCard from '@/components/cards/TrainingCard.vue'

const makeTraining = (overrides = {}) => ({
  id: 1,
  name: 'Treinamento Vue',
  training_type: 'online',
  training_dependency_id: null,
  entity: null,
  ...overrides,
})

const mountCard = (props = {}) =>
  mount(TrainingCard, {
    props: { training: makeTraining(), ...props },
  })

describe('TrainingCard — renderização inicial', () => {
  it('renderiza o nome do treinamento', () => {
    const w = mountCard({ training: makeTraining({ name: 'Curso Exemplo' }) })
    expect(w.text()).toContain('Curso Exemplo')
  })

  it('exibe logo da entidade quando training.entity.logo está disponível', () => {
    const training = makeTraining({
      entity: { logo: 'logo.png', name: 'Empresa A' },
    })
    const w = mountCard({ training })
    expect(w.find('img').exists()).toBe(true)
    expect(w.find('img').attributes('src')).toBe('logo.png')
  })

  it('exibe iniciais quando não há logo', () => {
    const training = makeTraining({ name: 'Treinamento Especial', entity: null })
    const w = mountCard({ training })
    expect(w.text()).toContain('TE')
  })

  it('exibe o nome da entidade quando training.entity está definido', () => {
    const training = makeTraining({ entity: { name: 'Empresa ABC', logo: null } })
    const w = mountCard({ training })
    expect(w.text()).toContain('Empresa ABC')
  })

  it('não exibe seção de entidade quando training.entity é nulo', () => {
    const w = mountCard({ training: makeTraining({ entity: null }) })
    expect(w.text()).not.toContain('Empresa')
  })

  it('exibe o resultado de getTrainingTypeLabel para o tipo de treinamento', () => {
    const getLabel = vi.fn().mockReturnValue('Presencial')
    const w = mountCard({ getTrainingTypeLabel: getLabel })
    expect(w.text()).toContain('Presencial')
    expect(getLabel).toHaveBeenCalledWith('online')
  })

  it('usa o tipo como label quando getTrainingTypeLabel não é fornecido', () => {
    const w = mountCard({ training: makeTraining({ training_type: 'hibrido' }) })
    expect(w.text()).toContain('hibrido')
  })

  it('exibe aviso de dependência quando training_dependency_id está definido', () => {
    const w = mountCard({ training: makeTraining({ training_dependency_id: 3 }) })
    expect(w.text()).toContain('Possui dependência')
  })

  it('não exibe aviso de dependência quando training_dependency_id é nulo', () => {
    const w = mountCard({ training: makeTraining({ training_dependency_id: null }) })
    expect(w.text()).not.toContain('Possui dependência')
  })
})

describe('TrainingCard — eventos', () => {
  it('emite view-details ao clicar no card', async () => {
    const w = mountCard()
    await w.find('div').trigger('click')
    expect(w.emitted('view-details')).toHaveLength(1)
  })

  it('emite edit ao clicar no botão Editar', async () => {
    const w = mountCard()
    await w.find('[title="Editar"]').trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('emite delete ao clicar no botão Excluir', async () => {
    const w = mountCard()
    await w.find('[title="Excluir"]').trigger('click')
    expect(w.emitted('delete')).toHaveLength(1)
  })
})

describe('TrainingCard — getInitials', () => {
  it('retorna inicial de palavra única em maiúscula', () => {
    const w = mountCard({ training: makeTraining({ name: 'Vue', entity: null }) })
    expect(w.text()).toContain('V')
  })

  it('retorna iniciais da primeira e última palavra', () => {
    const w = mountCard({ training: makeTraining({ name: 'Curso Avançado', entity: null }) })
    expect(w.text()).toContain('CA')
  })

  it('retorna "?" para nome vazio ou nulo', () => {
    const w = mountCard({ training: makeTraining({ name: null, entity: null }) })
    expect(w.text()).toContain('?')
  })
})
