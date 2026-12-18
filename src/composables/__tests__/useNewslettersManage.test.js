import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/services/newsletter.service', () => ({
  default: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/services/azureBlob.service', () => ({
  default: {
    requestSasToken: vi.fn(),
    uploadToBlob: vi.fn(),
  },
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ user: { id: 42 } })),
}))

const registration = { snapshot: vi.fn(), waitForUpload: vi.fn() }
vi.mock('@/composables/useBlobRegistration', () => ({ useBlobRegistration: () => registration }))

import newsletterService from '@/services/newsletter.service'
import azureBlobService from '@/services/azureBlob.service'
import { useNewslettersManage } from '@/composables/useNewslettersManage'

function make() {
  const newsletters = ref([])
  const isLoading = ref(false)
  const error = ref('')
  const toast = { success: vi.fn(), error: vi.fn() }
  const t = (key) => key

  const composable = useNewslettersManage({ newsletters, isLoading, error, toast, t })
  return { newsletters, isLoading, error, toast, t, ...composable }
}

beforeEach(() => {
  vi.clearAllMocks()
  registration.snapshot.mockResolvedValue('old/media.jpg')
  registration.waitForUpload.mockResolvedValue({ ready: true })
})

// ─── fetchNewsletters ─────────────────────────────────────────────────────────
describe('fetchNewsletters — sucesso', () => {
  it('popula newsletters e limpa loading e error', async () => {
    const items = [{ id: 1, title: 'NL 1' }]
    newsletterService.list.mockResolvedValue({ data: { data: items } })

    const { fetchNewsletters, newsletters, isLoading, error } = make()
    await fetchNewsletters()

    expect(newsletters.value).toEqual(items)
    expect(isLoading.value).toBe(false)
    expect(error.value).toBe('')
  })

  it('aceita resposta sem wrapper data.data', async () => {
    const items = [{ id: 2, title: 'NL 2' }]
    newsletterService.list.mockResolvedValue({ data: items })

    const { fetchNewsletters, newsletters } = make()
    await fetchNewsletters()

    expect(newsletters.value).toEqual(items)
  })
})

describe('fetchNewsletters — erro', () => {
  it('define error quando o service falha', async () => {
    newsletterService.list.mockRejectedValue(new Error('network'))

    const { fetchNewsletters, error } = make()
    await fetchNewsletters()

    expect(error.value).toBe('newsletters_manage.error_load')
  })
})

// ─── saveNewsletter — create ──────────────────────────────────────────────────
describe('saveNewsletter — create sem arquivo', () => {
  it('chama service.create com user_id do auth store e faz toast de sucesso', async () => {
    newsletterService.create.mockResolvedValue({ data: { id: 10 } })

    const { saveNewsletter, toast } = make()
    await saveNewsletter({ title: 'T', content: 'C' }, null, null)

    expect(newsletterService.create).toHaveBeenCalledWith({
      user_id: 42,
      title: 'T',
      content: 'C',
    })
    expect(toast.success).toHaveBeenCalledWith('newsletters_manage.success_create')
    expect(azureBlobService.requestSasToken).not.toHaveBeenCalled()
  })
})

describe('saveNewsletter — create com arquivo', () => {
  it('faz upload via SAS após criar a newsletter e exibe toast de sucesso', async () => {
    newsletterService.create.mockResolvedValue({ data: { id: 10 } })
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://sas.url', blobPath: 'newsletters/10/media.jpg' } })
    azureBlobService.uploadToBlob.mockResolvedValue()

    const file = new File(['content'], 'foto.jpg', { type: 'image/jpeg' })
    const { saveNewsletter, toast } = make()
    await saveNewsletter({ title: 'T', content: 'C' }, null, file)

    expect(azureBlobService.requestSasToken).toHaveBeenCalledWith(expect.objectContaining({
      origin: 'newsletters',
      origin_id: 10,
      input_alias: 'media',
      extension: 'jpg',
    }))
    expect(azureBlobService.uploadToBlob).toHaveBeenCalledWith('https://sas.url', file)
    // toast de sucesso só dispara após o upload bem-sucedido
    expect(toast.success).toHaveBeenCalledWith('newsletters_manage.success_create')
  })

  it('faz rollback (delete) e toast de erro quando o upload falha', async () => {
    newsletterService.create.mockResolvedValue({ data: { id: 10 } })
    newsletterService.delete.mockResolvedValue({})
    azureBlobService.requestSasToken.mockRejectedValue(new Error('SAS error'))

    const file = new File(['content'], 'foto.jpg', { type: 'image/jpeg' })
    const { saveNewsletter, toast } = make()
    await expect(saveNewsletter({ title: 'T', content: 'C' }, null, file)).rejects.toThrow()

    // registro criado deve ser deletado para não ficar órfão no DB
    expect(newsletterService.delete).toHaveBeenCalledWith(10)
    expect(toast.error).toHaveBeenCalledWith('newsletters_manage.error_create')
    expect(toast.success).not.toHaveBeenCalled()
  })
})

describe('saveNewsletter — create com tipo inválido', () => {
  it('faz rollback (delete), toast de erro de tipo e não chama uploadToBlob', async () => {
    newsletterService.create.mockResolvedValue({ data: { id: 10 } })
    newsletterService.delete.mockResolvedValue({})

    const file = new File(['content'], 'documento.exe', { type: 'application/octet-stream' })
    const { saveNewsletter, toast } = make()
    await expect(saveNewsletter({ title: 'T', content: 'C' }, null, file)).resolves.toBeUndefined()

    expect(toast.error).toHaveBeenCalledWith('newsletters_manage.error_upload_type')
    expect(azureBlobService.uploadToBlob).not.toHaveBeenCalled()
    // registro deve ser deletado mesmo em tipo inválido
    expect(newsletterService.delete).toHaveBeenCalledWith(10)
  })
})

// ─── saveNewsletter — update ──────────────────────────────────────────────────
describe('saveNewsletter — update sem arquivo', () => {
  it('chama service.update e faz toast de sucesso', async () => {
    newsletterService.update.mockResolvedValue({ data: { id: 7 } })

    const { saveNewsletter, toast } = make()
    await saveNewsletter({ title: 'Novo' }, 7, null)

    expect(newsletterService.update).toHaveBeenCalledWith(7, { title: 'Novo' })
    expect(toast.success).toHaveBeenCalledWith('newsletters_manage.success_update')
  })
})

describe('saveNewsletter — erro de rede', () => {
  it('faz toast de erro e lança exceção', async () => {
    newsletterService.create.mockRejectedValue(new Error('network'))

    const { saveNewsletter, toast } = make()
    await expect(saveNewsletter({ title: 'T', content: 'C' }, null, null)).rejects.toThrow()
    expect(toast.error).toHaveBeenCalledWith('newsletters_manage.error_create')
  })
})

// ─── deleteNewsletter ─────────────────────────────────────────────────────────
describe('deleteNewsletter — sucesso', () => {
  it('chama service.delete', async () => {
    newsletterService.delete.mockResolvedValue({})

    const { deleteNewsletter } = make()
    await deleteNewsletter(9)

    expect(newsletterService.delete).toHaveBeenCalledWith(9)
  })
})

describe('deleteNewsletter — erro', () => {
  it('faz toast de erro e lança exceção', async () => {
    newsletterService.delete.mockRejectedValue(new Error('fail'))

    const { deleteNewsletter, toast } = make()
    await expect(deleteNewsletter(9)).rejects.toThrow('delete_failed')
    expect(toast.error).toHaveBeenCalledWith('newsletters_manage.error_delete')
  })
})

// ─── espera o registro da mídia ───────────────────────────────────────────────
describe('saveNewsletter — espera o webhook registrar a mídia', () => {
  it('guarda o caminho anterior, envia e espera antes do toast de sucesso', async () => {
    const order = []
    newsletterService.update.mockResolvedValue({ data: { id: 3 } })
    registration.snapshot.mockImplementation(async () => { order.push('snapshot'); return 'old/media.jpg' })
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://sas.url' } })
    azureBlobService.uploadToBlob.mockImplementation(async () => { order.push('upload') })
    registration.waitForUpload.mockImplementation(async () => { order.push('wait'); return { ready: true } })

    const file = new File(['content'], 'foto.png', { type: 'image/png' })
    const { saveNewsletter, toast } = make()
    toast.success.mockImplementation(() => order.push('toast'))
    await saveNewsletter({ title: 'T' }, 3, file)

    const target = { origin: 'newsletters', originId: 3, inputAlias: 'media' }
    expect(registration.snapshot).toHaveBeenCalledWith(target)
    expect(registration.waitForUpload).toHaveBeenCalledWith(target, 'old/media.jpg')
    expect(order).toEqual(['snapshot', 'upload', 'wait', 'toast'])
  })

  it('mesmo sem o registro a tempo, conclui com sucesso', async () => {
    newsletterService.update.mockResolvedValue({ data: { id: 3 } })
    azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://sas.url' } })
    azureBlobService.uploadToBlob.mockResolvedValue()
    registration.waitForUpload.mockResolvedValue({ ready: false })

    const { saveNewsletter, toast } = make()
    await saveNewsletter({ title: 'T' }, 3, new File(['c'], 'foto.png', { type: 'image/png' }))
    expect(toast.success).toHaveBeenCalled()
  })

  it('sem arquivo, não consulta o registro', async () => {
    newsletterService.update.mockResolvedValue({ data: { id: 3 } })
    const { saveNewsletter } = make()
    await saveNewsletter({ title: 'T' }, 3, null)
    expect(registration.snapshot).not.toHaveBeenCalled()
    expect(registration.waitForUpload).not.toHaveBeenCalled()
  })
})

describe('saveNewsletter — is_active', () => {
  it('create envia is_active junto com o resto do payload', async () => {
    newsletterService.create.mockResolvedValue({ data: { id: 10 } })

    const { saveNewsletter } = make()
    await saveNewsletter({ title: 'T', content: 'C', is_active: false }, null, null)

    expect(newsletterService.create).toHaveBeenCalledWith({ user_id: 42, title: 'T', content: 'C', is_active: false })
  })

  it('update envia is_active', async () => {
    newsletterService.update.mockResolvedValue({ data: { id: 7 } })

    const { saveNewsletter } = make()
    await saveNewsletter({ title: 'T', content: 'C', is_active: true }, 7, null)

    expect(newsletterService.update).toHaveBeenCalledWith(7, { title: 'T', content: 'C', is_active: true })
  })
})
