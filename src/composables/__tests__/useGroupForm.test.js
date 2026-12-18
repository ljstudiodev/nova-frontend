import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useGroupForm } from '../useGroupForm'

vi.mock('@/services/group.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))
import groupService from '@/services/group.service'

function makeForm(group = null) {
  const groupProp = ref(group)
  return { ...useGroupForm(groupProp), groupProp }
}

beforeEach(() => vi.clearAllMocks())

describe('useGroupForm – initial state', () => {
  it('starts in create mode with empty form', () => {
    const { form, isEditing } = makeForm()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('populates form and sets isEditing when group prop has value', () => {
    const { form, isEditing } = makeForm({ id: 1, name: 'RH' })
    expect(form.value.name).toBe('RH')
    expect(isEditing.value).toBe(true)
  })
})

describe('validateForm', () => {
  it('returns true when name is filled', () => {
    const { form, validateForm } = makeForm()
    form.value.name = 'RH'
    expect(validateForm()).toBe(true)
  })

  it('errors when name is empty', () => {
    const { form, errors, validateForm } = makeForm()
    form.value.name = '  '
    expect(validateForm()).toBe(false)
    expect(errors.value.name).toBeTruthy()
  })
})

describe('save – create mode', () => {
  it('returns null when validation fails', async () => {
    const { save } = makeForm()
    const result = await save(null)
    expect(result).toBeNull()
    expect(groupService.create).not.toHaveBeenCalled()
  })

  it('calls groupService.create and returns the new id', async () => {
    groupService.create.mockResolvedValue({ data: { id: 42, name: 'RH' } })
    const { form, save } = makeForm()
    form.value.name = 'RH'
    const result = await save(null)
    expect(groupService.create).toHaveBeenCalledWith({ name: 'RH' })
    expect(result).toBe(42)
  })

  it('switches isEditing to true after a successful create', async () => {
    groupService.create.mockResolvedValue({ data: { id: 42, name: 'RH' } })
    const { form, save, isEditing } = makeForm()
    form.value.name = 'RH'
    await save(null)
    expect(isEditing.value).toBe(true)
  })

  it('sets successMessage on success', async () => {
    groupService.create.mockResolvedValue({ data: { id: 1, name: 'RH' } })
    const { form, save, successMessage } = makeForm()
    form.value.name = 'RH'
    await save(null)
    expect(successMessage.value).toBeTruthy()
  })

  it('returns null and sets errorMessage on API failure', async () => {
    groupService.create.mockRejectedValue(new Error())
    const { form, save, errorMessage } = makeForm()
    form.value.name = 'RH'
    const result = await save(null)
    expect(result).toBeNull()
    expect(errorMessage.value).toBeTruthy()
  })

  it('sets loading false after completion', async () => {
    groupService.create.mockResolvedValue({ data: { id: 1, name: 'RH' } })
    const { form, save, loading } = makeForm()
    form.value.name = 'RH'
    await save(null)
    expect(loading.value).toBe(false)
  })
})

describe('save – edit mode', () => {
  it('calls groupService.update with id and payload, returns the id', async () => {
    groupService.update.mockResolvedValue({})
    const { form, save } = makeForm({ id: 3, name: 'Old' })
    form.value.name = 'Financeiro'
    const result = await save(3)
    expect(groupService.update).toHaveBeenCalledWith(3, { name: 'Financeiro' })
    expect(result).toBe(3)
  })

  it('merges field errors from API response', async () => {
    groupService.update.mockRejectedValue({
      response: { data: { errors: { name: ['Já existe'] } } },
    })
    const { form, save, errors } = makeForm({ id: 3, name: 'Old' })
    form.value.name = 'Financeiro'
    await save(3)
    expect(errors.value.name).toEqual(['Já existe'])
  })
})

describe('reset', () => {
  it('clears form and state', () => {
    const { form, reset, isEditing } = makeForm({ id: 1, name: 'RH' })
    reset()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })
})
