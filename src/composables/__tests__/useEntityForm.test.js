import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useEntityForm } from '../useEntityForm'

vi.mock('@/services/entity.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))

vi.mock('@/services/azureBlob.service', () => ({
  default: {
    requestSasToken: vi.fn(),
    uploadToBlob: vi.fn(),
  },
}))

const registration = { snapshot: vi.fn(), waitForUpload: vi.fn() }
vi.mock('@/composables/useBlobRegistration', () => ({ useBlobRegistration: () => registration }))

import entityService from '@/services/entity.service'
import azureBlobService from '@/services/azureBlob.service'

const validForm = {
  name: 'Org X',
  logo: null,
  dominant_color: '#aabbcc',
  secondary_color: '#112233',
}

function makeForm(entity = null) {
  const entityProp = ref(entity)
  return { ...useEntityForm(entityProp), entityProp }
}

beforeEach(() => {
  vi.clearAllMocks()
  registration.snapshot.mockResolvedValue('old/path.png')
  registration.waitForUpload.mockResolvedValue({ ready: true })
})

// ─── initial state ────────────────────────────────────────────────────────────

describe('useEntityForm – initial state', () => {
  it('starts in create mode with empty form', () => {
    const { form, isEditing } = makeForm()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('populates form and sets isEditing when entity prop has value', () => {
    const { form, isEditing } = makeForm({ name: 'Corp', dominant_color: '#aaa', secondary_color: '#bbb' })
    expect(form.value.name).toBe('Corp')
    expect(isEditing.value).toBe(true)
  })
})

// ─── validateForm ─────────────────────────────────────────────────────────────

describe('validateForm', () => {
  it('returns true when all fields valid in create mode with logo preview', () => {
    const { form, validateForm } = makeForm()
    form.value = { ...validForm }
    expect(validateForm(true)).toBe(true)
  })

  it('errors when name is empty', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, name: '' }
    validateForm(true)
    expect(errors.value.name).toBeTruthy()
  })

  it('errors when logo missing in create mode without preview', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm }
    validateForm(false)
    expect(errors.value.logo).toBeTruthy()
  })

  it('does not error logo when editing', () => {
    const { form, errors, validateForm } = makeForm({ name: 'E', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    validateForm(false)
    expect(errors.value.logo).toBeUndefined()
  })

  it('errors on invalid color format', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, secondary_color: 'blue' }
    validateForm(true)
    expect(errors.value.secondary_color).toBeTruthy()
  })
})

// ─── save – create mode ───────────────────────────────────────────────────────

describe('save – create mode', () => {
  it('returns false when validation fails', async () => {
    const { save } = makeForm()
    const result = await save(null, false)
    expect(result).toBe(false)
    expect(entityService.create).not.toHaveBeenCalled()
  })

  it('chama entityService.create com JSON (sem FormData, sem header multipart)', async () => {
    entityService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save } = makeForm()
    form.value = { ...validForm }
    const result = await save(null, true)
    expect(result).toBe(true)
    expect(entityService.create).toHaveBeenCalledWith({
      name: 'Org X',
      dominant_color: '#aabbcc',
      secondary_color: '#112233',
    })
    const [body] = entityService.create.mock.calls[0]
    expect(body).not.toBeInstanceOf(FormData)
  })

  it('não envia logo no payload — upload é feito via Azure Blob SAS', async () => {
    entityService.create.mockResolvedValue({ data: { id: 2 } })
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://blob.url/upload' } })
    azureBlobService.uploadToBlob.mockResolvedValue()
    const { form, save } = makeForm()
    const file = new File(['x'], 'logo.png', { type: 'image/png' })
    form.value = { ...validForm, logo: file }
    await save(null, true)
    const [body] = entityService.create.mock.calls[0]
    expect(body.logo).toBeUndefined()
    expect(azureBlobService.requestSasToken).toHaveBeenCalledWith(
      expect.objectContaining({ origin: 'entities', input_alias: 'logo' }),
    )
    expect(azureBlobService.uploadToBlob).toHaveBeenCalledWith('https://blob.url/upload', file)
  })

  it('sets successMessage on success', async () => {
    entityService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, successMessage } = makeForm()
    form.value = { ...validForm }
    await save(null, true)
    expect(successMessage.value).toBeTruthy()
  })

  it('sets errorMessage and returns false on API failure', async () => {
    entityService.create.mockRejectedValue(new Error())
    const { form, save, errorMessage } = makeForm()
    form.value = { ...validForm }
    const result = await save(null, true)
    expect(result).toBe(false)
    expect(errorMessage.value).toBeTruthy()
  })

  it('sets loading false after completion', async () => {
    entityService.create.mockResolvedValue({ data: { id: 1 } })
    const { form, save, loading } = makeForm()
    form.value = { ...validForm }
    await save(null, true)
    expect(loading.value).toBe(false)
  })
})

// ─── save – edit mode ─────────────────────────────────────────────────────────

describe('save – edit mode', () => {
  it('chama entityService.update com id e JSON', async () => {
    entityService.update.mockResolvedValue({})
    const { form, save } = makeForm({ name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    const result = await save(3, true)
    expect(result).toBe(true)
    expect(entityService.update).toHaveBeenCalledWith(3, {
      name: 'Org X',
      dominant_color: '#aabbcc',
      secondary_color: '#112233',
    })
    const [, body] = entityService.update.mock.calls[0]
    expect(body).not.toBeInstanceOf(FormData)
  })

  it('merges field errors from API response', async () => {
    entityService.update.mockRejectedValue({
      response: { data: { errors: { name: ['Já existe'] } } },
    })
    const { form, save, errors } = makeForm({ name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    await save(3, true)
    expect(errors.value.name).toEqual(['Já existe'])
  })
})

// ─── reset ────────────────────────────────────────────────────────────────────

describe('reset', () => {
  it('clears form and state', () => {
    const { form, reset, isEditing } = makeForm({ name: 'X', dominant_color: '#aaa', secondary_color: '#bbb' })
    reset()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })
})

// ─── espera o registro da logo ────────────────────────────────────────────────

describe('useEntityForm – espera o webhook registrar a logo', () => {
  const saveWithLogo = async () => {
    entityService.update.mockResolvedValue({})
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://blob.url/upload' } })
    azureBlobService.uploadToBlob.mockResolvedValue()
    const composable = makeForm({ id: 7, name: 'Org X', dominant_color: '#aabbcc', secondary_color: '#112233' })
    composable.form.value = { ...validForm, logo: new File(['x'], 'logo.png', { type: 'image/png' }) }
    const result = await composable.save(7, true)
    return { ...composable, result }
  }

  it('guarda o caminho anterior, envia e só retorna depois do registro', async () => {
    const order = []
    registration.snapshot.mockImplementation(async () => { order.push('snapshot'); return 'old/path.png' })
    azureBlobService.uploadToBlob.mockImplementation(async () => { order.push('upload') })
    registration.waitForUpload.mockImplementation(async () => { order.push('wait'); return { ready: true } })
    entityService.update.mockResolvedValue({})
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://blob.url/upload' } })

    const { form, save } = makeForm({ id: 7, name: 'Org X' })
    form.value = { ...validForm, logo: new File(['x'], 'logo.png', { type: 'image/png' }) }
    await save(7, true)

    const target = { origin: 'entities', originId: 7, inputAlias: 'logo' }
    expect(registration.snapshot).toHaveBeenCalledWith(target)
    expect(registration.waitForUpload).toHaveBeenCalledWith(target, 'old/path.png')
    expect(order).toEqual(['snapshot', 'upload', 'wait'])
  })

  it('registro a tempo: mensagem de sucesso sem aviso', async () => {
    const { result, successMessage } = await saveWithLogo()
    expect(result).toBe(true)
    expect(successMessage.value).not.toContain('instantes')
  })

  it('registro demorou: salva mesmo assim e avisa que a logo pode demorar', async () => {
    registration.waitForUpload.mockResolvedValue({ ready: false })
    const { result, successMessage } = await saveWithLogo()
    expect(result).toBe(true)
    expect(successMessage.value).toContain('A logo pode levar alguns instantes')
  })

  it('sem logo nova, não consulta o registro', async () => {
    entityService.update.mockResolvedValue({})
    const { form, save } = makeForm({ id: 7, name: 'Org X' })
    form.value = { ...validForm }
    await save(7, true)
    expect(registration.snapshot).not.toHaveBeenCalled()
    expect(registration.waitForUpload).not.toHaveBeenCalled()
  })
})

// — remover a logo já salva
describe('useEntityForm – flag remove_logo', () => {
  const existing = { name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' }

  it('logo removida: o update leva remove_logo', async () => {
    entityService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('logo')
    await save(3, true)
    expect(entityService.update.mock.calls[0][1]).toMatchObject({ remove_logo: true })
  })

  it('logo nova vence a remoção', async () => {
    entityService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm, logo: new File(['x'], 'l.png', { type: 'image/png' }) }
    markRemoved('logo')
    await save(3, true)
    expect(entityService.update.mock.calls[0][1]).not.toHaveProperty('remove_logo')
  })

  it('unmarkRemoved cancela, e a flag não vaza para o save seguinte', async () => {
    entityService.update.mockResolvedValue({})
    const { form, save, markRemoved, unmarkRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('logo')
    unmarkRemoved('logo')
    await save(3, true)
    markRemoved('logo')
    await save(3, true)
    await save(3, true)
    expect(entityService.update.mock.calls[0][1]).not.toHaveProperty('remove_logo')
    expect(entityService.update.mock.calls[1][1]).toHaveProperty('remove_logo', true)
    expect(entityService.update.mock.calls[2][1]).not.toHaveProperty('remove_logo')
  })
})
