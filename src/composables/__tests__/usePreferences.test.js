import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePreferences } from '../usePreferences'

vi.mock('@/services/preference.service', () => ({
  default: {
    getTrainingTypes: vi.fn(),
    getEntities: vi.fn(),
    createBatch: vi.fn(),
  },
}))
vi.mock('@/services/auth.service', () => ({
  default: {
    getUser: vi.fn().mockReturnValue({ id: 42 }),
    setHasPreferences: vi.fn(),
  },
}))
import preferenceService from '@/services/preference.service'
import authService from '@/services/auth.service'

const makeRouter = () => ({ push: vi.fn() })
const makeT = () => (key) => key

function make(overrides = {}) {
  const router = overrides.router ?? makeRouter()
  const t = overrides.t ?? makeT()
  const route = overrides.route
  return { ...usePreferences({ router, route, t }), router }
}

beforeEach(() => vi.clearAllMocks())

describe('usePreferences – initial state', () => {
  it('starts with loading true', () => {
    const { loading } = make()
    expect(loading.value).toBe(true)
  })

  it('starts with empty arrays', () => {
    const { trainingTypes, entities } = make()
    expect(trainingTypes.value).toEqual([])
    expect(entities.value).toEqual([])
  })

  it('starts with no error', () => {
    const { error } = make()
    expect(error.value).toBe('')
  })
})

describe('loadData', () => {
  it('loads trainingTypes and entities from API', async () => {
    preferenceService.getTrainingTypes.mockResolvedValue({ data: [{ id: 1 }] })
    preferenceService.getEntities.mockResolvedValue({ data: [{ id: 2 }] })
    const { loadData, trainingTypes, entities } = make()
    await loadData()
    expect(trainingTypes.value).toEqual([{ id: 1 }])
    expect(entities.value).toEqual([{ id: 2 }])
  })

  it('aceita a resposta sem o envelope data', async () => {
    preferenceService.getTrainingTypes.mockResolvedValue([{ id: 1 }])
    preferenceService.getEntities.mockResolvedValue([{ id: 2 }])
    const { loadData, trainingTypes, entities } = make()
    await loadData()
    expect(trainingTypes.value).toEqual([{ id: 1 }])
    expect(entities.value).toEqual([{ id: 2 }])
  })

  it('sets loading false when done', async () => {
    preferenceService.getTrainingTypes.mockResolvedValue({ data: [] })
    preferenceService.getEntities.mockResolvedValue({ data: [] })
    const { loadData, loading } = make()
    await loadData()
    expect(loading.value).toBe(false)
  })

  it('sets error message on API failure', async () => {
    preferenceService.getTrainingTypes.mockRejectedValue(new Error('fail'))
    preferenceService.getEntities.mockRejectedValue(new Error('fail'))
    const { loadData, error } = make()
    await loadData()
    expect(error.value).toBe('preferences.error_loading')
  })
})

describe('submit', () => {
  it('sets error when nothing selected', async () => {
    const { submit, error } = make()
    await submit()
    expect(error.value).toBe('preferences.error_select_one')
  })

  it('calls createBatch and redirects on success', async () => {
    preferenceService.createBatch.mockResolvedValue({})
    const router = makeRouter()
    const { submit, selectedTrainingTypes } = make({ router })
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(preferenceService.createBatch).toHaveBeenCalledWith(42, ['type1'], [])
    expect(authService.setHasPreferences).toHaveBeenCalledWith(true)
    expect(router.push).toHaveBeenCalledWith({ name: 'home' })
  })

  it('sets error on API failure', async () => {
    preferenceService.createBatch.mockRejectedValue(new Error('fail'))
    const { submit, selectedTrainingTypes, error } = make()
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(error.value).toBe('preferences.error_saving')
  })

  it('resets saving to false after completion', async () => {
    preferenceService.createBatch.mockResolvedValue({})
    const { submit, selectedTrainingTypes, saving } = make()
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(saving.value).toBe(false)
  })
})

describe('submit — redirect pendente', () => {
  it('redireciona pra página pendente do login em vez de home', async () => {
    preferenceService.createBatch.mockResolvedValue({})
    const router = makeRouter()
    const route = { query: { redirect: '/courses/42' } }
    const { submit, selectedTrainingTypes } = make({ router, route })
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(router.push).toHaveBeenCalledWith('/courses/42')
  })
})

describe('steps', () => {
  it('começa na tela de boas-vindas', () => {
    const { step, isWelcome, isLastStep, stepIndex } = make()
    expect(step.value).toBe('welcome')
    expect(isWelcome.value).toBe(true)
    expect(isLastStep.value).toBe(false)
    expect(stepIndex.value).toBe(0)
  })

  it('next avança welcome → areas → tech e para na última', () => {
    const { next, step, isLastStep, totalQuestionSteps } = make()
    next()
    expect(step.value).toBe('areas')
    next()
    expect(step.value).toBe('tech')
    expect(isLastStep.value).toBe(true)
    next()
    expect(step.value).toBe('tech')
    expect(totalQuestionSteps).toBe(2)
  })

  it('back volta uma etapa e para na primeira', () => {
    const { next, back, step } = make()
    next()
    next()
    back()
    expect(step.value).toBe('areas')
    back()
    back()
    expect(step.value).toBe('welcome')
  })
})

describe('firstName', () => {
  it('retorna o primeiro nome do usuário', () => {
    authService.getUser.mockReturnValueOnce({ id: 1, name: '  Lucas Bernardo ' })
    expect(make().firstName.value).toBe('Lucas')
  })

  it('retorna vazio quando não há nome ou usuário', () => {
    authService.getUser.mockReturnValueOnce({ id: 1 })
    expect(make().firstName.value).toBe('')
    authService.getUser.mockReturnValueOnce(null)
    expect(make().firstName.value).toBe('')
  })
})

describe('seleção', () => {
  it('toggleTrainingType adiciona e remove pelo value', () => {
    const { toggleTrainingType, isTrainingTypeSelected, selectedTrainingTypes } = make()
    const type = { value: 'dev', label: 'Dev' }
    toggleTrainingType(type)
    expect(isTrainingTypeSelected({ value: 'dev' })).toBe(true)
    expect(selectedTrainingTypes.value).toHaveLength(1)
    toggleTrainingType(type)
    expect(isTrainingTypeSelected(type)).toBe(false)
    expect(selectedTrainingTypes.value).toHaveLength(0)
  })

  it('toggleEntity adiciona e remove pelo id', () => {
    const { toggleEntity, isEntitySelected, selectedEntities } = make()
    toggleEntity(7)
    expect(isEntitySelected(7)).toBe(true)
    toggleEntity(7)
    expect(selectedEntities.value).toEqual([])
  })

  it('hasSelection reflete qualquer seleção', () => {
    const { toggleEntity, toggleTrainingType, hasSelection } = make()
    expect(hasSelection.value).toBe(false)
    toggleEntity(1)
    expect(hasSelection.value).toBe(true)
    toggleEntity(1)
    toggleTrainingType({ value: 'a' })
    expect(hasSelection.value).toBe(true)
  })

  it('selecionar limpa a mensagem de erro', async () => {
    const { submit, toggleEntity, error } = make()
    await submit()
    expect(error.value).toBe('preferences.error_select_one')
    toggleEntity(1)
    expect(error.value).toBe('')
  })
})

describe('submit — tutorial guiado', () => {
  it('agenda o tutorial para o usuário ao salvar as preferências', async () => {
    const { isTourPending } = await import('@/lib/tourProgress')
    localStorage.clear()
    preferenceService.createBatch.mockResolvedValue({})
    const { submit, selectedTrainingTypes } = make()
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(isTourPending(42)).toBe(true)
  })

  it('não agenda o tutorial quando o envio falha', async () => {
    const { isTourPending } = await import('@/lib/tourProgress')
    localStorage.clear()
    preferenceService.createBatch.mockRejectedValue(new Error('fail'))
    const { submit, selectedTrainingTypes } = make()
    selectedTrainingTypes.value = [{ value: 'type1' }]
    await submit()
    expect(isTourPending(42)).toBe(false)
  })
})
