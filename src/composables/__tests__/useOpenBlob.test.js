import { describe, it, expect, vi } from 'vitest'
import { useOpenBlob } from '@/composables/useOpenBlob'

const t = (key) => key
const params = (over = {}) => ({
  key: 'a1',
  stored: '/blobServices/default/containers/c/blobs/lessons/1/x.pdf',
  origin: 'lesson_attachments',
  originId: 12,
  inputAlias: 'attachments',
  ...over,
})

function make(overrides = {}) {
  const deps = {
    toast: { error: vi.fn() },
    t,
    blobReader: { resolve: vi.fn().mockResolvedValue('https://sas/x.pdf?sig=1') },
    openUrl: vi.fn(),
    ...overrides,
  }
  return { ...useOpenBlob(deps), deps }
}

describe('useOpenBlob', () => {
  it('resolve a URL de leitura e abre em nova aba', async () => {
    const { open, deps } = make()
    expect(await open(params())).toBe(true)
    expect(deps.blobReader.resolve).toHaveBeenCalledWith({
      stored: '/blobServices/default/containers/c/blobs/lessons/1/x.pdf',
      origin: 'lesson_attachments',
      originId: 12,
      inputAlias: 'attachments',
    })
    expect(deps.openUrl).toHaveBeenCalledWith('https://sas/x.pdf?sig=1')
  })

  it('URL vazia (nada guardado): avisa e não abre', async () => {
    const { open, deps } = make()
    deps.blobReader.resolve.mockResolvedValue('')
    expect(await open(params())).toBe(false)
    expect(deps.toast.error).toHaveBeenCalledWith('lesson_details.media_error')
    expect(deps.openUrl).not.toHaveBeenCalled()
  })

  it('erro ao pedir o SAS: avisa e não abre', async () => {
    const { open, deps } = make()
    deps.blobReader.resolve.mockRejectedValue(new Error('403'))
    expect(await open(params())).toBe(false)
    expect(deps.toast.error).toHaveBeenCalledWith('lesson_details.media_error')
    expect(deps.openUrl).not.toHaveBeenCalled()
  })

  it('isOpening vale só durante a abertura e libera depois (mesmo com erro)', async () => {
    const { open, isOpening, openingKey, deps } = make()
    const pending = open(params())
    expect(isOpening('a1')).toBe(true)
    expect(isOpening('outro')).toBe(false)
    await pending
    expect(isOpening('a1')).toBe(false)

    deps.blobReader.resolve.mockRejectedValue(new Error('x'))
    await open(params())
    expect(openingKey.value).toBeNull()
  })

  it('não abre dois itens ao mesmo tempo', async () => {
    const { open, deps } = make()
    const first = open(params())
    expect(await open(params({ key: 'a2' }))).toBe(false)
    await first
    expect(deps.blobReader.resolve).toHaveBeenCalledTimes(1)
  })

  it('o openUrl padrão usa window.open em nova aba, sem opener', async () => {
    const spy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const { open } = make({ openUrl: undefined })
    await open(params())
    expect(spy).toHaveBeenCalledWith('https://sas/x.pdf?sig=1', '_blank', 'noopener,noreferrer')
    spy.mockRestore()
  })
})
