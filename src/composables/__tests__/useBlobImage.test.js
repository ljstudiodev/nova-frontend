import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { useBlobImage, isBlobSubject } from '@/composables/useBlobImage'

const SUBJECT = '/blobServices/default/containers/nova/blobs/entities/7/logo_2026-01-01-10-00-00.png'

const makeReader = () => ({ resolve: vi.fn() })
const make = (overrides = {}) => {
  const extra = overrides.extra ?? {}
  const blobReader = overrides.blobReader ?? makeReader()
  const stored = overrides.stored ?? ref(SUBJECT)
  const originId = overrides.originId ?? ref(7)
  const result = useBlobImage({
    stored,
    originId,
    origin: 'entities',
    inputAlias: 'logo',
    blobReader,
    ...(overrides.fallback ? { fallback: overrides.fallback } : {}),
    ...extra,
  })
  return { ...result, stored, originId, blobReader }
}
const flush = async () => {
  await Promise.resolve()
  await Promise.resolve()
  await nextTick()
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.setItem('auth_token', 'token') // a leitura de mídia exige usuário logado
})
afterEach(() => localStorage.removeItem('auth_token'))

describe('isBlobSubject', () => {
  it('reconhece o subject gravado pelo webhook', () => {
    expect(isBlobSubject(SUBJECT)).toBe(true)
  })
  it('não considera URL completa, caminho antigo ou vazio', () => {
    expect(isBlobSubject('https://acc.blob.core.windows.net/c/blobs/x.png')).toBe(false)
    expect(isBlobSubject('/storage/logos/a.png')).toBe(false)
    expect(isBlobSubject('data:image/png;base64,AAA')).toBe(false)
    expect(isBlobSubject('')).toBe(false)
    expect(isBlobSubject(null)).toBe(false)
  })
})

describe('useBlobImage — valor do Azure', () => {
  it('pede a URL de leitura e a expõe quando chega', async () => {
    const blobReader = makeReader()
    blobReader.resolve.mockResolvedValue('https://acc.blob.core.windows.net/c/entities/7/logo.png?sig=x')
    const { url, loading, failed } = make({ blobReader })

    expect(loading.value).toBe(true)
    expect(url.value).toBe('')
    await flush()

    expect(blobReader.resolve).toHaveBeenCalledWith({
      stored: SUBJECT,
      origin: 'entities',
      originId: 7,
      inputAlias: 'logo',
    })
    expect(url.value).toBe('https://acc.blob.core.windows.net/c/entities/7/logo.png?sig=x')
    expect(loading.value).toBe(false)
    expect(failed.value).toBe(false)
  })

  it('falha ao pedir a URL: failed=true e sem URL', async () => {
    const blobReader = makeReader()
    blobReader.resolve.mockRejectedValue(new Error('403'))
    const { url, loading, failed } = make({ blobReader })
    await flush()

    expect(failed.value).toBe(true)
    expect(url.value).toBe('')
    expect(loading.value).toBe(false)
  })

  it('pede de novo quando o valor muda e limpa a URL antiga enquanto carrega', async () => {
    const blobReader = makeReader()
    let resolveSecond
    blobReader.resolve
      .mockResolvedValueOnce('url-1')
      .mockReturnValueOnce(new Promise((res) => { resolveSecond = res }))
    const { url, stored } = make({ blobReader })
    await flush()
    expect(url.value).toBe('url-1')

    stored.value = SUBJECT.replace('logo_2026', 'logo_2027')
    await nextTick()
    expect(url.value).toBe('')
    resolveSecond('url-2')
    await flush()
    expect(url.value).toBe('url-2')
  })

  it('pede de novo quando o id do registro muda', async () => {
    const blobReader = makeReader()
    blobReader.resolve.mockResolvedValue('u')
    const { originId } = make({ blobReader })
    await flush()

    originId.value = 8
    await flush()
    expect(blobReader.resolve).toHaveBeenLastCalledWith(expect.objectContaining({ originId: 8 }))
  })

  it('ignora a resposta de um valor que já foi trocado', async () => {
    const blobReader = makeReader()
    let resolveFirst
    blobReader.resolve
      .mockReturnValueOnce(new Promise((res) => { resolveFirst = res }))
      .mockResolvedValueOnce('url-novo')
    const { url, stored } = make({ blobReader })

    stored.value = SUBJECT.replace('logo_2026', 'logo_2027')
    await flush()
    expect(url.value).toBe('url-novo')

    resolveFirst('url-velho')
    await flush()
    expect(url.value).toBe('url-novo')
  })

  it('erro de um valor antigo não marca o novo como falho', async () => {
    const blobReader = makeReader()
    let rejectFirst
    blobReader.resolve
      .mockReturnValueOnce(new Promise((_res, rej) => { rejectFirst = rej }))
      .mockResolvedValueOnce('url-novo')
    const { failed, stored } = make({ blobReader })

    stored.value = SUBJECT.replace('logo_2026', 'logo_2027')
    await flush()
    rejectFirst(new Error('x'))
    await flush()
    expect(failed.value).toBe(false)
  })
})

describe('useBlobImage — outros valores', () => {
  it('vazio: sem URL e sem requisição', async () => {
    const { url, blobReader } = make({ stored: ref(null) })
    await flush()
    expect(url.value).toBe('')
    expect(blobReader.resolve).not.toHaveBeenCalled()
  })

  it('URL completa passa direto, sem requisição', () => {
    const { url, loading, blobReader } = make({ stored: ref('https://cdn.example.com/logo.png') })
    expect(url.value).toBe('https://cdn.example.com/logo.png')
    expect(loading.value).toBe(false)
    expect(blobReader.resolve).not.toHaveBeenCalled()
  })

  it('usa o fallback para valores que não são do Azure', () => {
    const fallback = vi.fn((v) => `https://api.test${v}`)
    const { url } = make({ stored: ref('/storage/logos/a.png'), fallback })
    expect(url.value).toBe('https://api.test/storage/logos/a.png')
  })

  it('fallback que devolve nada vira texto vazio', () => {
    const { url } = make({ stored: ref('/x.png'), fallback: () => undefined })
    expect(url.value).toBe('')
  })

  it('limpa a URL quando o valor passa a ser vazio', async () => {
    const blobReader = makeReader()
    blobReader.resolve.mockResolvedValue('url-1')
    const { url, stored } = make({ blobReader })
    await flush()
    stored.value = null
    await nextTick()
    expect(url.value).toBe('')
  })

  it('aceita valores e getters, não só refs', async () => {
    const blobReader = makeReader()
    blobReader.resolve.mockResolvedValue('u')
    const { url } = useBlobImage({
      stored: () => SUBJECT,
      originId: 7,
      origin: 'entities',
      inputAlias: 'logo',
      blobReader,
    })
    await flush()
    expect(url.value).toBe('u')
  })
})

describe('useBlobImage — quando não dá para pedir a leitura', () => {
  it('sem usuário logado: não pede a URL (a API responderia 401) e não marca falha', async () => {
    localStorage.removeItem('auth_token')
    const { url, loading, failed, blobReader } = make()
    await flush()

    expect(blobReader.resolve).not.toHaveBeenCalled()
    expect(url.value).toBe('')
    expect(loading.value).toBe(false)
    expect(failed.value).toBe(false)
  })

  it('sem logar, valores que não são do Azure continuam funcionando', () => {
    localStorage.removeItem('auth_token')
    const { url } = make({ stored: ref('https://cdn.example.com/logo.png') })
    expect(url.value).toBe('https://cdn.example.com/logo.png')
  })

  it('enabled=false desliga a leitura mesmo logado', async () => {
    const { url, blobReader } = make({ extra: { enabled: false } })
    await flush()
    expect(blobReader.resolve).not.toHaveBeenCalled()
    expect(url.value).toBe('')
  })

  it('enabled=true liga a leitura mesmo sem token, e reage a mudanças', async () => {
    localStorage.removeItem('auth_token')
    const blobReader = makeReader()
    blobReader.resolve.mockResolvedValue('u')
    const enabled = ref(false)
    const { url } = make({ blobReader, extra: { enabled } })
    await flush()
    expect(blobReader.resolve).not.toHaveBeenCalled()

    enabled.value = true
    await flush()
    expect(url.value).toBe('u')
  })

  it('sem o id do registro não dá para pedir a leitura', async () => {
    const { url, blobReader } = make({ originId: ref(null) })
    await flush()
    expect(blobReader.resolve).not.toHaveBeenCalled()
    expect(url.value).toBe('')
  })
})
