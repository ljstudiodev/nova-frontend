import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

import api from '@/lib/axios'
import certificateService from '@/services/certificate.service'

beforeEach(() => vi.clearAllMocks())

describe('list', () => {
  it('chama GET /certificate/list com params e retorna data', async () => {
    const payload = { data: [{ id: 1 }], meta: { total: 1 } }
    api.get.mockResolvedValue({ data: payload })

    const result = await certificateService.list({ user_id: 4, is_active: false })

    expect(api.get).toHaveBeenCalledWith('/certificate/list', { params: { user_id: 4, is_active: false } })
    expect(result).toEqual(payload)
  })

  it('usa params vazios por padrão', async () => {
    api.get.mockResolvedValue({ data: {} })
    await certificateService.list()
    expect(api.get).toHaveBeenCalledWith('/certificate/list', { params: {} })
  })

  it('propaga erro', async () => {
    api.get.mockRejectedValue(new Error('403'))
    await expect(certificateService.list()).rejects.toThrow('403')
  })
})

describe('download', () => {
  it('chama GET /certificate/get-certificate/:id como blob e retorna o arquivo', async () => {
    const blob = new Blob(['pdf'])
    api.get.mockResolvedValue({ data: blob })

    const result = await certificateService.download(7)

    expect(api.get).toHaveBeenCalledWith('/certificate/get-certificate/7', { responseType: 'blob' })
    expect(result).toBe(blob)
  })

  it('propaga erro (ex.: 403/404)', async () => {
    api.get.mockRejectedValue({ response: { status: 403 } })
    await expect(certificateService.download(7)).rejects.toEqual({ response: { status: 403 } })
  })
})

describe('downloadByHash', () => {
  it('chama GET /certificate-by-hash/:hash como blob e retorna o arquivo', async () => {
    const blob = new Blob(['pdf'])
    api.get.mockResolvedValue({ data: blob })

    const result = await certificateService.downloadByHash('abc123')

    expect(api.get).toHaveBeenCalledWith('/certificate-by-hash/abc123', { responseType: 'blob' })
    expect(result).toBe(blob)
  })

  it('codifica a hash na URL', async () => {
    api.get.mockResolvedValue({ data: new Blob() })
    await certificateService.downloadByHash('a/b c')
    expect(api.get).toHaveBeenCalledWith('/certificate-by-hash/a%2Fb%20c', { responseType: 'blob' })
  })

  it('propaga erro de rede', async () => {
    api.get.mockRejectedValue(new Error('Network Error'))
    await expect(certificateService.downloadByHash('x')).rejects.toThrow('Network Error')
  })
})
