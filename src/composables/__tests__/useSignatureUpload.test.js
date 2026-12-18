import { describe, it, expect, vi } from 'vitest'
import { useSignatureUpload } from '@/composables/useSignatureUpload'
import { SIGNATURE_MAX_BYTES } from '@/lib/signatureImage'

const png = (size = 8) => new File([new Uint8Array(size)], 's.png', { type: 'image/png' })

describe('select', () => {
  it('lê o arquivo válido e guarda a prévia como data URI', async () => {
    const c = useSignatureUpload()
    expect(await c.select(png())).toBe(true)
    expect(c.preview.value).toMatch(/^data:image\/png;base64,/)
    expect(c.errorKey.value).toBe('')
  })

  it('formato inválido gera erro e não troca a prévia', async () => {
    const c = useSignatureUpload()
    await c.select(png())
    const before = c.preview.value
    expect(await c.select(new File(['x'], 'a.gif', { type: 'image/gif' }))).toBe(false)
    expect(c.errorKey.value).toBe('signature.error_type')
    expect(c.preview.value).toBe(before)
  })

  it('arquivo grande demais gera erro de tamanho', async () => {
    const c = useSignatureUpload()
    await c.select(png(SIGNATURE_MAX_BYTES + 1))
    expect(c.errorKey.value).toBe('signature.error_size')
    expect(c.preview.value).toBe('')
  })

  it('falha na leitura gera erro de leitura', async () => {
    const original = globalThis.FileReader
    globalThis.FileReader = class {
      readAsDataURL() {
        this.onerror()
      }
    }
    const c = useSignatureUpload()
    expect(await c.select(png())).toBe(false)
    expect(c.errorKey.value).toBe('signature.error_read')
    globalThis.FileReader = original
  })

  it('escolher de novo limpa o erro anterior', async () => {
    const c = useSignatureUpload()
    await c.select(new File(['x'], 'a.gif', { type: 'image/gif' }))
    await c.select(png())
    expect(c.errorKey.value).toBe('')
  })
})

describe('clear', () => {
  it('remove a prévia, o estado de salvo e os erros', async () => {
    const c = useSignatureUpload({ save: vi.fn().mockResolvedValue() })
    await c.select(png())
    await c.submit()
    c.clear()
    expect(c.preview.value).toBe('')
    expect(c.justSaved.value).toBe(false)
    expect(c.isDirty.value).toBe(false)
  })
})

describe('submit', () => {
  it('sem imagem escolhida não envia nada', async () => {
    const save = vi.fn()
    const c = useSignatureUpload({ save })
    expect(await c.submit()).toBe(false)
    expect(save).not.toHaveBeenCalled()
  })

  it('sem função de envio (modal) não faz nada', async () => {
    const c = useSignatureUpload()
    await c.select(png())
    expect(await c.submit()).toBe(false)
  })

  it('envia a data URI, marca como salvo e não reenvia a mesma imagem', async () => {
    const save = vi.fn().mockResolvedValue()
    const c = useSignatureUpload({ save })
    await c.select(png())
    expect(c.isDirty.value).toBe(true)

    expect(await c.submit()).toBe(true)
    expect(save).toHaveBeenCalledWith(c.preview.value)
    expect(c.justSaved.value).toBe(true)
    expect(c.isDirty.value).toBe(false)
    expect(c.saving.value).toBe(false)

    expect(await c.submit()).toBe(false)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('mostra o erro de validação do backend para o campo signature', async () => {
    const error = { response: { data: { errors: { signature: ['Field signature can not overtake 200KB.'] } } } }
    const c = useSignatureUpload({ save: vi.fn().mockRejectedValue(error) })
    await c.select(png())
    expect(await c.submit()).toBe(false)
    expect(c.errorMessage.value).toBe('Field signature can not overtake 200KB.')
    expect(c.justSaved.value).toBe(false)
  })

  it('usa a mensagem geral do backend quando não há erro de campo', async () => {
    const c = useSignatureUpload({ save: vi.fn().mockRejectedValue({ response: { data: { message: 'Forbidden' } } }) })
    await c.select(png())
    await c.submit()
    expect(c.errorMessage.value).toBe('Forbidden')
  })

  it('erro sem resposta cai na mensagem padrão', async () => {
    const c = useSignatureUpload({ save: vi.fn().mockRejectedValue(new Error('network')) })
    await c.select(png())
    await c.submit()
    expect(c.errorKey.value).toBe('signature.error_save')
  })

  it('escolher outra imagem depois de salvar volta a permitir o envio', async () => {
    const save = vi.fn().mockResolvedValue()
    const c = useSignatureUpload({ save })
    await c.select(png(8))
    await c.submit()
    await c.select(png(16))
    expect(c.isDirty.value).toBe(true)
    expect(c.justSaved.value).toBe(false)
  })
})
