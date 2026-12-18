import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const snapshot = vi.fn()
const waitForUpload = vi.fn()

vi.mock('@/composables/useBlobRegistration', () => ({
  useBlobRegistration: () => ({ snapshot, waitForUpload }),
}))
vi.mock('@/services/azureBlob.service', () => ({
  default: { requestSasToken: vi.fn(), uploadToBlob: vi.fn() },
}))

import azureBlobService from '@/services/azureBlob.service'
import { useCourseImage, COURSE_IMAGE_MAX_BYTES } from '@/composables/useCourseImage'

const png = (overrides = {}) => new File(['x'], 'capa.PNG', { type: 'image/png', ...overrides })

beforeEach(() => {
  vi.clearAllMocks()
  snapshot.mockResolvedValue('')
  waitForUpload.mockResolvedValue({ ready: true })
  azureBlobService.requestSasToken.mockResolvedValue({ data: { responseUrl: 'https://sas' } })
  azureBlobService.uploadToBlob.mockResolvedValue()
})

describe('useCourseImage — estado inicial e load', () => {
  it('começa sem imagem nem erro', () => {
    const image = useCourseImage()
    expect(image.displayUrl.value).toBe('')
    expect(image.errorKey.value).toBe('')
    expect(image.uploading.value).toBe(false)
  })

  it('load mostra a capa salva do curso', () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'https://pub/capa.png' })
    expect(image.displayUrl.value).toBe('https://pub/capa.png')
  })

  it('load sem curso ou sem capa deixa vazio', () => {
    const image = useCourseImage()
    image.load(null)
    expect(image.displayUrl.value).toBe('')
    image.load({ thumbnail_path: null })
    expect(image.displayUrl.value).toBe('')
  })

  it('load descarta escolha e remoção anteriores', async () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    await image.select(png())
    image.clear()
    image.load({ thumbnail_path: 'b' })
    expect(image.displayUrl.value).toBe('b')
    expect(image.file.value).toBeNull()
    expect(image.removePayload()).toEqual({})
  })
})

describe('useCourseImage — select', () => {
  it('aceita imagem válida e mostra a prévia', async () => {
    const image = useCourseImage()
    expect(await image.select(png())).toBe(true)
    expect(image.file.value).toBeInstanceOf(File)
    expect(image.displayUrl.value).toMatch(/^data:image\/png/)
    expect(image.errorKey.value).toBe('')
  })

  it('a prévia tem prioridade sobre a capa salva', async () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'https://pub/capa.png' })
    await image.select(png())
    expect(image.displayUrl.value).toMatch(/^data:/)
  })

  it('recusa tipo não permitido', async () => {
    const image = useCourseImage()
    expect(await image.select(png({ type: 'image/gif' }))).toBe(false)
    expect(image.errorKey.value).toBe('course_image.error_type')
    expect(image.file.value).toBeNull()
  })

  it('recusa arquivo acima de 2 MB', async () => {
    const image = useCourseImage()
    const big = png()
    Object.defineProperty(big, 'size', { value: COURSE_IMAGE_MAX_BYTES + 1 })
    expect(await image.select(big)).toBe(false)
    expect(image.errorKey.value).toBe('course_image.error_size')
  })

  it('sem arquivo não faz nada', async () => {
    const image = useCourseImage()
    expect(await image.select(null)).toBe(false)
    expect(image.errorKey.value).toBe('')
  })

  it('falha na leitura do arquivo mostra erro', async () => {
    const spy = vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function () {
      this.onerror?.()
    })
    const image = useCourseImage()
    expect(await image.select(png())).toBe(false)
    expect(image.errorKey.value).toBe('course_image.error_read')
    spy.mockRestore()
  })

  it('escolher de novo depois de remover cancela a remoção', async () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    image.clear()
    await image.select(png())
    expect(image.removePayload()).toEqual({})
  })
})

describe('useCourseImage — clear e removePayload', () => {
  it('clear com capa salva marca remoção e esconde a imagem', () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    image.clear()
    expect(image.displayUrl.value).toBe('')
    expect(image.removePayload()).toEqual({ remove_thumbnail: true })
  })

  it('clear sem capa salva não pede remoção', async () => {
    const image = useCourseImage()
    await image.select(png())
    image.clear()
    expect(image.file.value).toBeNull()
    expect(image.removePayload()).toEqual({})
  })

  it('clear depois de escolher outra imagem, com capa salva, também marca remoção', async () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    await image.select(png())
    image.clear()
    expect(image.removePayload()).toEqual({ remove_thumbnail: true })
  })
})

describe('useCourseImage — markSaved', () => {
  it('depois de remover a capa, esquece-a e não pede remoção de novo', () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    image.clear()
    image.markSaved()
    expect(image.displayUrl.value).toBe('')
    expect(image.removePayload()).toEqual({})
  })

  it('sem remoção pendente mantém a capa salva', () => {
    const image = useCourseImage()
    image.load({ thumbnail_path: 'a' })
    image.markSaved()
    expect(image.displayUrl.value).toBe('a')
  })
})

describe('useCourseImage — upload', () => {
  it('sem arquivo ou sem id não envia nada', async () => {
    const image = useCourseImage()
    expect(await image.upload(5)).toEqual({ uploaded: false, ready: true })
    await image.select(png())
    expect(await image.upload(null)).toEqual({ uploaded: false, ready: true })
    expect(azureBlobService.requestSasToken).not.toHaveBeenCalled()
  })

  it('envia com origin courses e input_alias thumbnail e espera o registro', async () => {
    snapshot.mockResolvedValue('antes')
    const image = useCourseImage()
    await image.select(png())

    const result = await image.upload(5)

    expect(azureBlobService.requestSasToken).toHaveBeenCalledWith({
      mime: 'image/png',
      extension: 'png',
      size: 1,
      origin: 'courses',
      origin_id: 5,
      input_alias: 'thumbnail',
    })
    expect(azureBlobService.uploadToBlob).toHaveBeenCalledWith('https://sas', expect.any(File))
    expect(waitForUpload).toHaveBeenCalledWith(
      { origin: 'courses', originId: 5, inputAlias: 'thumbnail' },
      'antes',
    )
    expect(result).toEqual({ uploaded: true, ready: true })
    expect(image.file.value).toBeNull()
    expect(image.uploading.value).toBe(false)
  })

  it('devolve ready=false quando o registro demora além do limite', async () => {
    waitForUpload.mockResolvedValue({ ready: false })
    const image = useCourseImage()
    await image.select(png())
    expect(await image.upload(5)).toEqual({ uploaded: true, ready: false })
  })

  it('registrada: a capa enviada vira a capa salva e continua aparecendo, sem recarregar o curso', async () => {
    waitForUpload.mockResolvedValue({ ready: true, value: 'https://pub/cursos/5/capa.png' })
    const image = useCourseImage()
    await image.select(png())
    expect(image.displayUrl.value).toMatch(/^data:image\/png/)

    await image.upload(5)

    expect(image.displayUrl.value).toBe('https://pub/cursos/5/capa.png')
    expect(image.file.value).toBeNull()
  })

  it('registrada: trocar uma capa que já existia mostra a nova, não a antiga', async () => {
    waitForUpload.mockResolvedValue({ ready: true, value: 'https://pub/cursos/5/nova.png' })
    const image = useCourseImage()
    image.load({ thumbnail_path: 'https://pub/cursos/5/antiga.png' })
    await image.select(png())

    await image.upload(5)

    expect(image.displayUrl.value).toBe('https://pub/cursos/5/nova.png')
  })

  it('ainda sem registro: a imagem enviada continua visível (prévia), em vez de sumir', async () => {
    waitForUpload.mockResolvedValue({ ready: false, value: null })
    const image = useCourseImage()
    await image.select(png())

    await image.upload(5)

    expect(image.displayUrl.value).toMatch(/^data:image\/png/)
    expect(image.file.value).toBeNull() // já foi enviada: não reenvia no próximo salvar
  })

  it('ainda sem registro e com capa antiga: mostra a recém-enviada, não a antiga', async () => {
    waitForUpload.mockResolvedValue({ ready: false, value: null })
    const image = useCourseImage()
    image.load({ thumbnail_path: 'https://pub/cursos/5/antiga.png' })
    await image.select(png())

    await image.upload(5)

    expect(image.displayUrl.value).toMatch(/^data:image\/png/)
    expect(image.displayUrl.value).not.toBe('https://pub/cursos/5/antiga.png')
  })

  it('registrada sem o caminho no resultado: mantém a prévia, sem apagar a imagem', async () => {
    waitForUpload.mockResolvedValue({ ready: true })
    const image = useCourseImage()
    await image.select(png())

    await image.upload(5)

    expect(image.displayUrl.value).toMatch(/^data:image\/png/)
  })

  it('depois de enviar, remover a capa marca a remoção da capa salva', async () => {
    waitForUpload.mockResolvedValue({ ready: true, value: 'https://pub/cursos/5/capa.png' })
    const image = useCourseImage()
    await image.select(png())
    await image.upload(5)

    image.clear()

    expect(image.displayUrl.value).toBe('')
    expect(image.removePayload()).toEqual({ remove_thumbnail: true })
  })

  it('falha do SAS propaga o erro, mantém o arquivo e libera uploading', async () => {
    azureBlobService.requestSasToken.mockRejectedValue(new Error('403'))
    const image = useCourseImage()
    await image.select(png())

    await expect(image.upload(5)).rejects.toThrow('403')
    expect(image.file.value).not.toBeNull()
    expect(image.uploading.value).toBe(false)
  })
})

// — orientação de proporção/resolução (nunca bloqueia)
describe('useCourseImage — aviso de proporção e resolução', () => {
  const RealImage = globalThis.Image

  const fakeImage = (width, height) => {
    globalThis.Image = class {
      set src(_v) {
        this.naturalWidth = width
        this.naturalHeight = height
        queueMicrotask(() => this.onload())
      }
    }
  }

  afterEach(() => {
    globalThis.Image = RealImage
  })

  it('16:9 em boa resolução: sem aviso', async () => {
    fakeImage(1280, 720)
    const image = useCourseImage()
    await image.select(png())
    await flushPromises()
    expect(image.warningKey.value).toBe('')
  })

  it('quadrada: avisa a proporção, mas aceita o arquivo', async () => {
    fakeImage(800, 800)
    const image = useCourseImage()
    expect(await image.select(png())).toBe(true)
    await flushPromises()
    expect(image.warningKey.value).toBe('course_image.warning_ratio')
    expect(image.file.value).toBeInstanceOf(File)
  })

  it('16:9 pequena: avisa a resolução', async () => {
    fakeImage(320, 180)
    const image = useCourseImage()
    await image.select(png())
    await flushPromises()
    expect(image.warningKey.value).toBe('course_image.warning_small')
  })

  it('SVG não é medido', async () => {
    fakeImage(10, 10)
    const image = useCourseImage()
    await image.select(png({ type: 'image/svg+xml' }))
    await flushPromises()
    expect(image.warningKey.value).toBe('')
  })

  it('remover a imagem apaga o aviso', async () => {
    fakeImage(800, 800)
    const image = useCourseImage()
    await image.select(png())
    await flushPromises()
    image.clear()
    expect(image.warningKey.value).toBe('')
  })

  it('trocar de arquivo antes da medição termina ignora o resultado antigo', async () => {
    fakeImage(800, 800)
    const image = useCourseImage()
    await image.select(png())
    image.clear() // o usuário removeu antes de a medição acabar
    await flushPromises()
    expect(image.warningKey.value).toBe('')
  })

  it('load e uma nova escolha inválida limpam o aviso', async () => {
    fakeImage(800, 800)
    const image = useCourseImage()
    await image.select(png())
    await flushPromises()
    await image.select(png({ type: 'image/gif' }))
    expect(image.warningKey.value).toBe('')
    image.load({ thumbnail_path: '' })
    expect(image.warningKey.value).toBe('')
  })

  it('imagem que não carrega não gera aviso', async () => {
    globalThis.Image = class {
      set src(_v) {
        queueMicrotask(() => this.onerror())
      }
    }
    const image = useCourseImage()
    await image.select(png())
    await flushPromises()
    expect(image.warningKey.value).toBe('')
  })
})
