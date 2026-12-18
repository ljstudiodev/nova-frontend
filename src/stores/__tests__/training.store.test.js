import { setActivePinia, createPinia } from 'pinia'
import { useTrainingStore } from '@/stores/training.store'

vi.mock('@/services/training.service', () => ({
  default: {
    list: vi.fn(),
    show: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/services/entity.service', () => ({
  default: {
    list: vi.fn(),
  },
}))

import trainingService from '@/services/training.service'
import entityService from '@/services/entity.service'

const makeTraining = (overrides = {}) => ({
  id: 1,
  title: 'Treinamento A',
  type: 'commercial',
  ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
})

describe('training.store — estado inicial', () => {
  it('começa com listas vazias e sem erro', () => {
    const store = useTrainingStore()
    expect(store.trainings).toEqual([])
    expect(store.loading).toBe(false)
    expect(store.error).toBeNull()
    expect(store.currentTraining).toBeNull()
  })

  it('paginação inicia com valores padrão', () => {
    const store = useTrainingStore()
    expect(store.pagination.current_page).toBe(1)
    expect(store.pagination.last_page).toBe(1)
    expect(store.pagination.per_page).toBe(15)
    expect(store.pagination.total).toBe(0)
  })
})

describe('training.store — getTrainingTypeLabel', () => {
  it('retorna o label correto para tipo conhecido', () => {
    const store = useTrainingStore()
    expect(store.getTrainingTypeLabel('commercial')).toBe('Comercial')
    expect(store.getTrainingTypeLabel('technical')).toBe('Técnico')
    expect(store.getTrainingTypeLabel('financial')).toBe('Financeiro')
  })

  it('retorna o próprio value para tipo desconhecido', () => {
    const store = useTrainingStore()
    expect(store.getTrainingTypeLabel('tipo_inexistente')).toBe('tipo_inexistente')
  })

  it('trainingTypes tem 6 tipos', () => {
    const store = useTrainingStore()
    expect(store.trainingTypes).toHaveLength(6)
  })
})

describe('training.store — fetchTrainings', () => {
  it('preenche trainings e paginação com dados da resposta', async () => {
    trainingService.list.mockResolvedValue({
      data: [makeTraining({ id: 1 }), makeTraining({ id: 2 })],
      meta: { current_page: 2, last_page: 5, per_page: 15, total: 70 },
    })
    const store = useTrainingStore()
    await store.fetchTrainings()

    expect(store.trainings).toHaveLength(2)
    expect(store.pagination.current_page).toBe(2)
    expect(store.pagination.total).toBe(70)
  })

  it('define loading como true durante e false após a requisição', async () => {
    trainingService.list.mockResolvedValue({ data: [] })
    const store = useTrainingStore()

    const promise = store.fetchTrainings()
    expect(store.loading).toBe(true)
    await promise
    expect(store.loading).toBe(false)
  })

  it('armazena mensagem de erro quando a requisição falha', async () => {
    trainingService.list.mockRejectedValue({
      response: { data: { message: 'Servidor indisponível' } },
    })
    const store = useTrainingStore()

    await expect(store.fetchTrainings()).rejects.toBeTruthy()
    expect(store.error).toBe('Servidor indisponível')
    expect(store.loading).toBe(false)
  })

  it('usa mensagem padrão quando o erro não tem mensagem', async () => {
    trainingService.list.mockRejectedValue(new Error('Network'))
    const store = useTrainingStore()

    await expect(store.fetchTrainings()).rejects.toBeTruthy()
    expect(store.error).toBe('Erro ao buscar categorias')
  })
})

describe('training.store — fetchTraining', () => {
  it('define currentTraining com a resposta', async () => {
    trainingService.show.mockResolvedValue({ data: makeTraining({ id: 5 }) })
    const store = useTrainingStore()
    await store.fetchTraining(5)

    expect(store.currentTraining.id).toBe(5)
  })

  it('armazena erro quando falha', async () => {
    trainingService.show.mockRejectedValue({ response: { data: { message: 'Não encontrado' } } })
    const store = useTrainingStore()

    await expect(store.fetchTraining(999)).rejects.toBeTruthy()
    expect(store.error).toBe('Não encontrado')
  })
})

describe('training.store — createTraining', () => {
  it('adiciona o novo treinamento no início da lista', async () => {
    trainingService.list.mockResolvedValue({ data: [makeTraining({ id: 1 })] })
    trainingService.create.mockResolvedValue({ data: makeTraining({ id: 2, title: 'Novo' }) })

    const store = useTrainingStore()
    await store.fetchTrainings()
    await store.createTraining({ title: 'Novo', type: 'financial' })

    expect(store.trainings[0].title).toBe('Novo')
    expect(store.trainings).toHaveLength(2)
  })

  it('armazena erro quando criação falha', async () => {
    trainingService.create.mockRejectedValue({ response: { data: { message: 'Dados inválidos' } } })
    const store = useTrainingStore()

    await expect(store.createTraining({})).rejects.toBeTruthy()
    expect(store.error).toBe('Dados inválidos')
  })
})

describe('training.store — updateTraining', () => {
  it('atualiza o treinamento na lista pelo id', async () => {
    trainingService.list.mockResolvedValue({ data: [makeTraining({ id: 1, title: 'Antigo' })] })
    trainingService.update.mockResolvedValue({ data: makeTraining({ id: 1, title: 'Atualizado' }) })

    const store = useTrainingStore()
    await store.fetchTrainings()
    await store.updateTraining(1, { title: 'Atualizado' })

    expect(store.trainings[0].title).toBe('Atualizado')
  })
})

describe('training.store — deleteTraining', () => {
  it('remove o treinamento da lista após deletar', async () => {
    trainingService.list.mockResolvedValue({
      data: [makeTraining({ id: 1 }), makeTraining({ id: 2 })],
    })
    trainingService.delete.mockResolvedValue()

    const store = useTrainingStore()
    await store.fetchTrainings()
    await store.deleteTraining(1)

    expect(store.trainings).toHaveLength(1)
    expect(store.trainings[0].id).toBe(2)
  })
})

describe('training.store — fetchEntities', () => {
  it('preenche entities com dados da resposta', async () => {
    entityService.list.mockResolvedValue({ data: [{ id: 1, name: 'Ent A' }] })
    const store = useTrainingStore()
    await store.fetchEntities()
    expect(store.entities).toHaveLength(1)
  })

  it('propaga erro quando fetchEntities falha', async () => {
    entityService.list.mockRejectedValue(new Error('Erro de rede'))
    const store = useTrainingStore()
    await expect(store.fetchEntities()).rejects.toThrow('Erro de rede')
  })
})

describe('training.store — utilitários', () => {
  it('clearError limpa o erro', async () => {
    trainingService.list.mockRejectedValue(new Error('X'))
    const store = useTrainingStore()

    await expect(store.fetchTrainings()).rejects.toBeTruthy()
    store.clearError()
    expect(store.error).toBeNull()
  })

  it('resetCurrentTraining limpa currentTraining', async () => {
    trainingService.show.mockResolvedValue({ data: makeTraining() })
    const store = useTrainingStore()
    await store.fetchTraining(1)

    store.resetCurrentTraining()
    expect(store.currentTraining).toBeNull()
  })
})
