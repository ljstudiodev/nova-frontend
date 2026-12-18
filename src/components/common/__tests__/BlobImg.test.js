import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import BlobImg from '@/components/common/BlobImg.vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

const subject = (id) => `/blobServices/default/containers/nova/blobs/tenants/${id}/logo_2026-01-01-10-00-00.png`

const mountImg = (props = {}, attrs = {}) =>
  mount(BlobImg, {
    props: { stored: 'https://cdn.example.com/logo.png', originId: 1, origin: 'tenants', inputAlias: 'logo', ...props },
    attrs,
  })

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.setItem('auth_token', 'token')
})
afterEach(() => localStorage.removeItem('auth_token'))

describe('BlobImg — valores que já são URL', () => {
  it('renderiza a imagem na hora, sem pedir nada ao backend', () => {
    const w = mountImg({ alt: 'Logo' })
    expect(w.find('img').attributes('src')).toBe('https://cdn.example.com/logo.png')
    expect(w.find('img').attributes('alt')).toBe('Logo')
    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
  })

  it('classes e atributos vão para o <img>', () => {
    const w = mountImg({}, { class: 'w-full h-full', 'data-testid': 'logo' })
    const img = w.find('img')
    expect(img.classes()).toEqual(expect.arrayContaining(['w-full', 'h-full']))
    expect(img.attributes('data-testid')).toBe('logo')
  })

  it('sem valor gravado, não renderiza nada nem avisa erro', () => {
    const w = mountImg({ stored: null })
    expect(w.find('img').exists()).toBe(false)
    expect(w.emitted('error')).toBeUndefined()
  })
})

describe('BlobImg — valores gravados pelo webhook do Azure', () => {
  it('pede a URL de leitura e renderiza a imagem com ela', async () => {
    azureBlobService.requestReadSasToken.mockResolvedValue({
      responseUrl: 'https://acc.blob.core.windows.net/nova/tenants/11/logo.png?sig=abc',
      expiresAt: '2999-01-01T00:00:00Z',
    })
    const w = mountImg({ stored: subject(11), originId: 11 })
    expect(w.find('img').exists()).toBe(false) // ainda carregando
    await flushPromises()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'tenants',
      origin_id: 11,
      input_alias: 'logo',
    })
    expect(w.find('img').attributes('src')).toBe('https://acc.blob.core.windows.net/nova/tenants/11/logo.png?sig=abc')
    expect(w.emitted('error')).toBeUndefined()
  })

  it('falha ao pedir a URL: não renderiza e avisa erro para o pai mostrar o substituto', async () => {
    azureBlobService.requestReadSasToken.mockRejectedValue(new Error('403'))
    const w = mountImg({ stored: subject(12), originId: 12 })
    await flushPromises()

    expect(w.find('img').exists()).toBe(false)
    expect(w.emitted('error')).toHaveLength(1)
  })

  it('sem usuário logado: avisa erro na hora e não faz requisição', () => {
    localStorage.removeItem('auth_token')
    const w = mountImg({ stored: subject(13), originId: 13 })

    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
    expect(w.find('img').exists()).toBe(false)
    expect(w.emitted('error')).toHaveLength(1)
  })
})

describe('BlobImg — imagem que não carrega', () => {
  it('some e avisa erro quando o <img> falha', async () => {
    const w = mountImg()
    await w.find('img').trigger('error')

    expect(w.emitted('error')).toHaveLength(1)
    expect(w.find('img').exists()).toBe(false)
  })

  it('tenta de novo quando o valor gravado muda', async () => {
    const w = mountImg()
    await w.find('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)

    await w.setProps({ stored: 'https://cdn.example.com/outra.png' })
    expect(w.find('img').attributes('src')).toBe('https://cdn.example.com/outra.png')
  })
})
