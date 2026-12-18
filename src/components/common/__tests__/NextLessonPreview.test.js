import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import NextLessonPreview from '@/components/common/NextLessonPreview.vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

const makeLesson = (overrides = {}) => ({
  id: 51,
  name: 'Próxima aula',
  order: 3,
  node: { name: 'Módulo 2' },
  thumbnail_path: null,
  ...overrides,
})

const mountPreview = (lesson = makeLesson()) => mount(NextLessonPreview, { props: { lesson } })

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.setItem('auth_token', 'token')
})
afterEach(() => localStorage.removeItem('auth_token'))

describe('NextLessonPreview', () => {
  it('não renderiza sem aula', () => {
    expect(mount(NextLessonPreview, { props: { lesson: null } }).find('button').exists()).toBe(false)
  })

  it('mostra módulo, ordem e nome da aula', () => {
    const w = mountPreview()
    expect(w.text()).toContain('Módulo 2')
    expect(w.text()).toContain('3. Próxima aula')
  })

  it('sem thumbnail, mostra o ícone de play no lugar', () => {
    const w = mountPreview()
    expect(w.find('img').exists()).toBe(false)
  })

  it('thumbnail em URL completa aparece sem pedir leitura', () => {
    const w = mountPreview(makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' }))
    expect(w.find('img').attributes('src')).toBe('https://cdn.example.com/capa.png')
    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
  })

  it('thumbnail gravada pelo webhook: pede a URL de leitura da aula e exibe', async () => {
    azureBlobService.requestReadSasToken.mockResolvedValue({
      responseUrl: 'https://acc.blob.core.windows.net/nova/lessons/51/thumbnail.png?sig=x',
      expiresAt: '2999-01-01T00:00:00Z',
    })
    const w = mountPreview(
      makeLesson({
        thumbnail_path: '/blobServices/default/containers/nova/blobs/lessons/51/thumbnail_2026-01-01-10-00-00.png',
      }),
    )
    await flushPromises()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'lessons',
      origin_id: 51,
      input_alias: 'thumbnail',
    })
    expect(w.find('img').attributes('src')).toContain('lessons/51/thumbnail.png?sig=x')
  })

  it('se a thumbnail não carregar, volta ao ícone de play', async () => {
    azureBlobService.requestReadSasToken.mockRejectedValue(new Error('403'))
    const w = mountPreview(
      makeLesson({
        id: 52,
        thumbnail_path: '/blobServices/default/containers/nova/blobs/lessons/52/thumbnail_2026-01-01-10-00-00.png',
      }),
    )
    await flushPromises()
    expect(w.find('img').exists()).toBe(false)
  })

  it('clicar emite navigate', async () => {
    const w = mountPreview()
    await w.find('button').trigger('click')
    expect(w.emitted('navigate')).toHaveLength(1)
  })
})
