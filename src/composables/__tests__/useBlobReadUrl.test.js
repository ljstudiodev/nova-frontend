import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))

import { createBlobReadUrl, useBlobReadUrl, isAbsoluteUrl } from '@/composables/useBlobReadUrl'

const SUBJECT = '/blobServices/default/containers/nova/blobs/lessons/9/video_2026-10-07-10-00-00.mp4'
const params = (over = {}) => ({
  stored: SUBJECT,
  origin: 'lessons',
  originId: 9,
  inputAlias: 'video',
  ...over,
})

function make(nowValue = 1_000_000) {
  const clock = { t: nowValue }
  const service = {
    requestReadSasToken: vi.fn().mockResolvedValue({
      responseUrl: 'https://acct.blob.core.windows.net/nova/lessons/9/video.mp4?sig=1',
      blobPath: 'lessons/9/video.mp4',
      expiresAt: new Date(clock.t + 60 * 60 * 1000).toISOString(),
    }),
  }
  const reader = createBlobReadUrl({ service, now: () => clock.t })
  return { ...reader, service, clock }
}

beforeEach(() => vi.clearAllMocks())

describe('isAbsoluteUrl', () => {
  it('reconhece http e https; o resto não é', () => {
    expect(isAbsoluteUrl('https://a.com/x.mp4')).toBe(true)
    expect(isAbsoluteUrl('HTTP://a.com/x.mp4')).toBe(true)
    expect(isAbsoluteUrl(SUBJECT)).toBe(false)
    expect(isAbsoluteUrl('lessons/9/video.mp4')).toBe(false)
    expect(isAbsoluteUrl(null)).toBe(false)
    expect(isAbsoluteUrl(undefined)).toBe(false)
  })
})

describe('useBlobReadUrl — resolve', () => {
  it('valor vazio devolve string vazia, sem chamar a API', async () => {
    const { resolve, service } = make()
    expect(await resolve(params({ stored: null }))).toBe('')
    expect(await resolve(params({ stored: '' }))).toBe('')
    expect(service.requestReadSasToken).not.toHaveBeenCalled()
  })

  it('URL http(s) completa (seeds, dados antigos) é usada como está', async () => {
    const { resolve, service } = make()
    expect(await resolve(params({ stored: 'https://cdn.example.com/a.mp4' }))).toBe(
      'https://cdn.example.com/a.mp4',
    )
    expect(service.requestReadSasToken).not.toHaveBeenCalled()
  })

  it('subject do webhook: pede o SAS de leitura e devolve a URL', async () => {
    const { resolve, service } = make()
    const url = await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'lessons',
      origin_id: 9,
      input_alias: 'video',
    })
    expect(url).toBe('https://acct.blob.core.windows.net/nova/lessons/9/video.mp4?sig=1')
  })

  it('usa o cache enquanto falta mais de 5 minutos para expirar', async () => {
    const { resolve, service, clock } = make()
    await resolve(params())
    clock.t += 30 * 60 * 1000
    await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(1)
  })

  it('renova quando faltam menos de 5 minutos para expirar', async () => {
    const { resolve, service, clock } = make()
    await resolve(params())
    clock.t += 56 * 60 * 1000
    await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(2)
  })

  it('chaves diferentes (outro registro, alias ou valor) não compartilham cache', async () => {
    const { resolve, service } = make()
    await resolve(params())
    await resolve(params({ originId: 10 }))
    await resolve(params({ inputAlias: 'attachments', origin: 'lesson_attachments' }))
    await resolve(params({ stored: SUBJECT.replace('video_', 'video2_') }))
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(4)
  })

  it('chamadas simultâneas para a mesma chave fazem uma única requisição', async () => {
    const { resolve, service } = make()
    const [a, b] = await Promise.all([resolve(params()), resolve(params())])
    expect(a).toBe(b)
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(1)
  })

  it('sem expiresAt válido, assume 55 minutos de validade', async () => {
    const { resolve, service, clock } = make()
    service.requestReadSasToken.mockResolvedValue({ responseUrl: 'https://x/y?sig=1' })
    await resolve(params())
    clock.t += 40 * 60 * 1000
    await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(1)
    clock.t += 15 * 60 * 1000
    await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(2)
  })

  it('erro: propaga e não deixa a chave "presa" (a próxima tentativa refaz)', async () => {
    const { resolve, service } = make()
    service.requestReadSasToken.mockRejectedValueOnce(new Error('403'))
    await expect(resolve(params())).rejects.toThrow('403')
    await expect(resolve(params())).resolves.toContain('sig=1')
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(2)
  })

  it('clear limpa o cache', async () => {
    const { resolve, clear, service } = make()
    await resolve(params())
    clear()
    await resolve(params())
    expect(service.requestReadSasToken).toHaveBeenCalledTimes(2)
  })
})

describe('useBlobReadUrl — instância compartilhada', () => {
  it('devolve sempre o mesmo resolvedor', () => {
    expect(useBlobReadUrl()).toBe(useBlobReadUrl())
    expect(typeof useBlobReadUrl().resolve).toBe('function')
  })
})
