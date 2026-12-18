import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { useTenantForm } from '../useTenantForm'

vi.mock('@/services/tenant.service', () => ({
  default: { create: vi.fn(), update: vi.fn() },
}))
vi.mock('@/services/azureBlob.service', () => ({
  default: { requestSasToken: vi.fn(), uploadToBlob: vi.fn() },
}))
const registration = { snapshot: vi.fn(), waitForUpload: vi.fn() }
vi.mock('@/composables/useBlobRegistration', () => ({ useBlobRegistration: () => registration }))
const tenantStoreMock = { tenantId: 1, reloadTenant: vi.fn() }
vi.mock('@/stores/tenant.store', () => ({ useTenantStore: () => tenantStoreMock }))

import tenantService from '@/services/tenant.service'
import azureBlobService from '@/services/azureBlob.service'

const validForm = {
  name: 'Acme',
  domain: 'acme.com.br',
  logo: null,
  icon: null,
  dominant_color: '#aabbcc',
  secondary_color: '#112233',
}

function makeForm(tenant = null) {
  const tenantProp = ref(tenant)
  return { ...useTenantForm(tenantProp), tenantProp }
}

beforeEach(() => {
  vi.clearAllMocks()
  registration.snapshot.mockResolvedValue('old/path.png')
  registration.waitForUpload.mockResolvedValue({ ready: true })
  tenantStoreMock.tenantId = 1
  tenantStoreMock.reloadTenant.mockResolvedValue()
  azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://blob.url/upload' } })
  azureBlobService.uploadToBlob.mockResolvedValue()
})

// ─── initial state ────────────────────────────────────────────────────────────

describe('useTenantForm – initial state', () => {
  it('starts in create mode with empty form', () => {
    const { form, isEditing } = makeForm()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })

  it('populates form and sets isEditing when tenant prop has value', () => {
    const { form, isEditing } = makeForm({ name: 'Tenant X', dominant_color: '#aaa', secondary_color: '#bbb' })
    expect(form.value.name).toBe('Tenant X')
    expect(isEditing.value).toBe(true)
  })
})

// ─── validateForm ─────────────────────────────────────────────────────────────

describe('validateForm', () => {
  it('returns true when all fields are valid in edit mode', () => {
    const { form, validateForm } = makeForm({ name: 'T', dominant_color: '#aaa', secondary_color: '#bbb' })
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

  it('does not error logo when preview exists', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm }
    validateForm(true)
    expect(errors.value.logo).toBeUndefined()
  })

  it('errors when domain is empty in create mode', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, domain: '' }
    validateForm(true)
    expect(errors.value.domain).toBeTruthy()
  })

  it('allows empty domain in edit mode', () => {
    const { form, errors, validateForm } = makeForm({ name: 'T', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm, domain: '' }
    expect(validateForm(true)).toBe(true)
    expect(errors.value.domain).toBeUndefined()
  })

  it('errors on invalid domain format', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, domain: 'not a domain' }
    validateForm(true)
    expect(errors.value.domain).toBeTruthy()
  })

  it('errors on invalid dominant_color format', () => {
    const { form, errors, validateForm } = makeForm()
    form.value = { ...validForm, dominant_color: 'red' }
    validateForm(true)
    expect(errors.value.dominant_color).toBeTruthy()
  })
})

// ─── save – create mode ───────────────────────────────────────────────────────

describe('save – create mode', () => {
  it('returns false and does not call create when validation fails', async () => {
    const { save } = makeForm()
    const result = await save(null, false)
    expect(result).toBe(false)
    expect(tenantService.create).not.toHaveBeenCalled()
  })

  it('calls tenantService.create and returns true on success', async () => {
    tenantService.create.mockResolvedValue({})
    const { form, save } = makeForm()
    form.value = { ...validForm }
    const result = await save(null, true)
    expect(result).toBe(true)
    expect(tenantService.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Acme', domain: 'acme.com.br' }))
  })

  it('sets successMessage on success', async () => {
    tenantService.create.mockResolvedValue({})
    const { form, save, successMessage } = makeForm()
    form.value = { ...validForm }
    await save(null, true)
    expect(successMessage.value).toBeTruthy()
  })

  it('sets errorMessage and returns false on API failure', async () => {
    tenantService.create.mockRejectedValue(new Error())
    const { form, save, errorMessage } = makeForm()
    form.value = { ...validForm }
    const result = await save(null, true)
    expect(result).toBe(false)
    expect(errorMessage.value).toBeTruthy()
  })

  it('sets loading false after completion', async () => {
    tenantService.create.mockResolvedValue({})
    const { form, save, loading } = makeForm()
    form.value = { ...validForm }
    await save(null, true)
    expect(loading.value).toBe(false)
  })
})

// ─── save – edit mode ─────────────────────────────────────────────────────────

describe('save – edit mode', () => {
  it('calls tenantService.update with the tenant id', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save } = makeForm({ name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    const result = await save(7, true)
    expect(result).toBe(true)
    expect(tenantService.update).toHaveBeenCalledWith(7, expect.objectContaining({ name: 'Acme' }))
  })

  it('merges field errors from API response', async () => {
    tenantService.update.mockRejectedValue({
      response: { data: { errors: { name: ['Já existe'] } } },
    })
    const { form, save, errors } = makeForm({ name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    await save(7, true)
    expect(errors.value.name).toEqual(['Já existe'])
  })
})

// ─── reset ────────────────────────────────────────────────────────────────────

describe('reset', () => {
  it('clears form and error state', () => {
    const { form, reset, isEditing } = makeForm({ name: 'X', dominant_color: '#aaa', secondary_color: '#bbb' })
    reset()
    expect(form.value.name).toBe('')
    expect(isEditing.value).toBe(false)
  })
})

// ─── espera o registro de logo/ícone ─────────────────────────────────────────

describe('useTenantForm – espera o webhook registrar logo e ícone', () => {
  const png = (name) => new File(['x'], name, { type: 'image/png' })
  const saveWith = async (files, tenant = { id: 5, name: 'Acme', dominant_color: '#aaa', secondary_color: '#bbb' }) => {
    tenantService.update.mockResolvedValue({})
    const composable = makeForm(tenant)
    composable.form.value = { ...validForm, ...files }
    const result = await composable.save(tenant.id, true)
    return { ...composable, result }
  }

  it('espera logo e ícone, cada um com o seu caminho anterior', async () => {
    registration.snapshot.mockResolvedValueOnce('old/logo.png').mockResolvedValueOnce('old/icon.png')
    await saveWith({ logo: png('l.png'), icon: png('i.png') })

    expect(registration.waitForUpload).toHaveBeenCalledWith(
      { origin: 'tenants', originId: 5, inputAlias: 'logo' },
      'old/logo.png',
    )
    expect(registration.waitForUpload).toHaveBeenCalledWith(
      { origin: 'tenants', originId: 5, inputAlias: 'icon' },
      'old/icon.png',
    )
  })

  it('só o ícone: espera só o ícone', async () => {
    await saveWith({ icon: png('i.png') })
    expect(registration.waitForUpload).toHaveBeenCalledTimes(1)
    expect(registration.waitForUpload).toHaveBeenCalledWith(
      expect.objectContaining({ inputAlias: 'icon' }),
      'old/path.png',
    )
  })

  it('sem arquivos novos: não consulta o registro', async () => {
    await saveWith({})
    expect(registration.snapshot).not.toHaveBeenCalled()
    expect(registration.waitForUpload).not.toHaveBeenCalled()
  })

  it('se algum registro demorar, salva mesmo assim e avisa', async () => {
    registration.waitForUpload.mockResolvedValueOnce({ ready: true }).mockResolvedValueOnce({ ready: false })
    const { result, successMessage } = await saveWith({ logo: png('l.png'), icon: png('i.png') })
    expect(result).toBe(true)
    expect(successMessage.value).toContain('podem levar alguns instantes')
  })

  it('todos registrados a tempo: sem aviso', async () => {
    const { successMessage } = await saveWith({ logo: png('l.png') })
    expect(successMessage.value).not.toContain('instantes')
  })
})

// ─── branding do tenant atual ─────────────────────────────────────────────────

describe('useTenantForm – recarrega o branding do tenant em uso', () => {
  const edit = async (id) => {
    tenantService.update.mockResolvedValue({})
    const { form, save } = makeForm({ id, name: 'Acme', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm }
    return save(id, true)
  }

  it('recarrega quando o tenant salvo é o do usuário logado', async () => {
    tenantStoreMock.tenantId = 5
    await edit(5)
    expect(tenantStoreMock.reloadTenant).toHaveBeenCalledTimes(1)
  })

  it('compara ids como texto (número x string)', async () => {
    tenantStoreMock.tenantId = '5'
    await edit(5)
    expect(tenantStoreMock.reloadTenant).toHaveBeenCalledTimes(1)
  })

  it('não recarrega ao editar outro tenant', async () => {
    tenantStoreMock.tenantId = 1
    await edit(5)
    expect(tenantStoreMock.reloadTenant).not.toHaveBeenCalled()
  })

  it('falha ao recarregar não impede o salvamento', async () => {
    tenantStoreMock.tenantId = 5
    tenantStoreMock.reloadTenant.mockRejectedValue(new Error('x'))
    await expect(edit(5)).resolves.toBe(true)
  })

  it('recarrega depois de esperar o registro das imagens', async () => {
    tenantStoreMock.tenantId = 5
    const order = []
    registration.waitForUpload.mockImplementation(async () => { order.push('wait'); return { ready: true } })
    tenantStoreMock.reloadTenant.mockImplementation(async () => { order.push('reload') })
    tenantService.update.mockResolvedValue({})
    const { form, save } = makeForm({ id: 5, name: 'Acme', dominant_color: '#aaa', secondary_color: '#bbb' })
    form.value = { ...validForm, logo: new File(['x'], 'l.png', { type: 'image/png' }) }
    await save(5, true)
    expect(order).toEqual(['wait', 'reload'])
  })
})

// — remover logo/ícone já salvos
describe('useTenantForm – flags de remoção de mídia', () => {
  const existing = { name: 'Old', dominant_color: '#aaa', secondary_color: '#bbb' }

  it('logo removida: o update leva remove_logo', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('logo')
    await save(7, true)
    expect(tenantService.update.mock.calls[0][1]).toMatchObject({ remove_logo: true })
    expect(tenantService.update.mock.calls[0][1]).not.toHaveProperty('remove_icon')
  })

  it('ícone removido: o update leva remove_icon', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('icon')
    await save(7, true)
    expect(tenantService.update.mock.calls[0][1]).toMatchObject({ remove_icon: true })
  })

  it('arquivo novo no mesmo campo vence a remoção', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm, logo: new File(['x'], 'l.png', { type: 'image/png' }) }
    markRemoved('logo')
    await save(7, true)
    expect(tenantService.update.mock.calls[0][1]).not.toHaveProperty('remove_logo')
  })

  it('unmarkRemoved cancela a remoção', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save, markRemoved, unmarkRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('icon')
    unmarkRemoved('icon')
    await save(7, true)
    expect(tenantService.update.mock.calls[0][1]).not.toHaveProperty('remove_icon')
  })

  it('criação nunca leva flag de remoção', async () => {
    tenantService.create.mockResolvedValue({ data: { id: 9 } })
    const { form, save, markRemoved } = makeForm()
    form.value = { ...validForm, logo: new File(['x'], 'l.png', { type: 'image/png' }) }
    markRemoved('logo')
    await save(null, true)
    expect(tenantService.create.mock.calls[0][0]).not.toHaveProperty('remove_logo')
  })

  it('depois de salvar, a remoção não vaza para o próximo save', async () => {
    tenantService.update.mockResolvedValue({})
    const { form, save, markRemoved } = makeForm(existing)
    form.value = { ...validForm }
    markRemoved('logo')
    await save(7, true)
    await save(7, true)
    expect(tenantService.update.mock.calls[1][1]).not.toHaveProperty('remove_logo')
  })
})
