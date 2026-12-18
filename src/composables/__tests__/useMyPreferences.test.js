import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useMyPreferences } from '@/composables/useMyPreferences'

vi.mock('@/services/preference.service', () => ({
  default: {
    getTrainingTypes: vi.fn(),
    getEntities: vi.fn(),
    listByUser: vi.fn(),
    createBatch: vi.fn(),
    delete: vi.fn(),
  },
}))

import preferenceService from '@/services/preference.service'

const t = (key) => key
const TYPES = [
  { value: 'commercial', label: 'Comercial' },
  { value: 'technical', label: 'Técnico' },
]
const STORED = [
  { id: 10, training_type: 'commercial', entity: null },
  { id: 11, training_type: null, entity: { id: 5 } },
]

function make(authStore = { user: { id: 1 } }) {
  return useMyPreferences({ authStore, t })
}

function mockLoad({ stored = STORED, entities = [{ id: 5 }, { id: 6 }] } = {}) {
  preferenceService.getTrainingTypes.mockResolvedValue(TYPES)
  preferenceService.getEntities.mockResolvedValue(entities)
  preferenceService.listByUser.mockResolvedValue(stored)
}

beforeEach(() => {
  vi.clearAllMocks()
  preferenceService.delete.mockResolvedValue({})
  preferenceService.createBatch.mockResolvedValue({})
})

describe('useMyPreferences — estado inicial', () => {
  it('começa vazio, sem erro e sem alterações', () => {
    const p = make()
    expect(p.loading.value).toBe(false)
    expect(p.selectedTrainingTypes.value).toEqual([])
    expect(p.selectedEntityIds.value).toEqual([])
    expect(p.isDirty.value).toBe(false)
    expect(p.error.value).toBe('')
  })
})

describe('useMyPreferences — load', () => {
  it('carrega opções e marca as preferências já salvas', async () => {
    mockLoad()
    const p = make()
    await p.load()
    expect(preferenceService.listByUser).toHaveBeenCalledWith(1)
    expect(p.trainingTypes.value).toEqual(TYPES)
    expect(p.entities.value).toHaveLength(2)
    expect(p.selectedTrainingTypes.value).toEqual(['commercial'])
    expect(p.selectedEntityIds.value).toEqual([5])
    expect(p.isDirty.value).toBe(false)
    expect(p.loading.value).toBe(false)
  })

  it('aceita entidades dentro de { data }', async () => {
    mockLoad({ entities: { data: [{ id: 9 }] } })
    const p = make()
    await p.load()
    expect(p.entities.value).toEqual([{ id: 9 }])
  })

  it('trata tipos que não são array como lista vazia', async () => {
    mockLoad()
    preferenceService.getTrainingTypes.mockResolvedValue(null)
    const p = make()
    await p.load()
    expect(p.trainingTypes.value).toEqual([])
  })

  it('sem usuário não chama a API', async () => {
    const p = make({ user: null })
    await p.load()
    expect(preferenceService.getTrainingTypes).not.toHaveBeenCalled()
  })

  it('erro: expõe mensagem e encerra o loading', async () => {
    mockLoad()
    preferenceService.getEntities.mockRejectedValue(new Error('x'))
    const p = make()
    await p.load()
    expect(p.error.value).toBe('profile.preferences_error_load')
    expect(p.loading.value).toBe(false)
  })
})

describe('useMyPreferences — isDirty', () => {
  it('fica true ao alterar a seleção e volta a false ao desfazer', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['commercial', 'technical']
    expect(p.isDirty.value).toBe(true)
    p.selectedTrainingTypes.value = ['commercial']
    expect(p.isDirty.value).toBe(false)
  })
})

describe('useMyPreferences — save', () => {
  it('sem alterações não chama a API', async () => {
    mockLoad()
    const p = make()
    await p.load()
    expect(await p.save()).toBe(false)
    expect(preferenceService.delete).not.toHaveBeenCalled()
    expect(preferenceService.createBatch).not.toHaveBeenCalled()
  })

  it('remove desmarcadas e cria novas em lote', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['technical'] // remove commercial, adiciona technical
    p.selectedEntityIds.value = [5, 6] // adiciona 6
    expect(await p.save()).toBe(true)
    expect(preferenceService.delete).toHaveBeenCalledWith(10)
    expect(preferenceService.delete).toHaveBeenCalledTimes(1)
    expect(preferenceService.createBatch).toHaveBeenCalledWith(1, ['technical'], [6])
    expect(p.justSaved.value).toBe(true)
    expect(p.saving.value).toBe(false)
  })

  it('só remover (inclusive entidade) não chama createBatch', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedEntityIds.value = []
    await p.save()
    expect(preferenceService.delete).toHaveBeenCalledWith(11)
    expect(preferenceService.createBatch).not.toHaveBeenCalled()
  })

  it('ignora preferência salva sem tipo nem entidade ao remover', async () => {
    mockLoad({ stored: [{ id: 12, training_type: null, entity: null }] })
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['technical']
    await p.save()
    expect(preferenceService.delete).not.toHaveBeenCalled()
    expect(preferenceService.createBatch).toHaveBeenCalledWith(1, ['technical'], [])
  })

  it('recarrega o estado salvo após gravar (deixa de estar sujo)', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['commercial', 'technical']
    preferenceService.listByUser.mockResolvedValue([
      ...STORED,
      { id: 13, training_type: 'technical', entity: null },
    ])
    await p.save()
    expect(p.isDirty.value).toBe(false)
  })

  it('erro: mantém seleção, expõe mensagem e não marca como salvo', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['technical']
    preferenceService.createBatch.mockRejectedValue(new Error('x'))
    expect(await p.save()).toBe(false)
    expect(p.error.value).toBe('profile.preferences_error_save')
    expect(p.justSaved.value).toBe(false)
    expect(p.selectedTrainingTypes.value).toEqual(['technical'])
    expect(p.saving.value).toBe(false)
  })

  it('não salva em paralelo', async () => {
    mockLoad()
    const p = make()
    await p.load()
    p.selectedTrainingTypes.value = ['technical']
    const first = p.save()
    expect(await p.save()).toBe(false)
    await first
    expect(preferenceService.createBatch).toHaveBeenCalledTimes(1)
  })
})
