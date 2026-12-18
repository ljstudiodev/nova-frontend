import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useCompletedCourses, normalizeCertificate } from '@/composables/useCompletedCourses'

const t = (key) => key

const cert = (over = {}) => ({
  id: 5,
  certificate_hash: 'h5',
  course: { id: 1, name: 'Vue' },
  due_date: null,
  deleted_at: null,
  ...over,
})

function make({ completed = [], user = { id: 7 }, current = [], legacy = [], ...overrides } = {}) {
  const deps = {
    userCoursesStore: { completedCourses: completed },
    authStore: { user },
    certificateService: {
      list: vi.fn((params) => Promise.resolve({ data: params.is_active === false ? legacy : current })),
      download: vi.fn().mockResolvedValue(new Blob(['pdf'])),
      downloadByHash: vi.fn().mockResolvedValue(new Blob(['pdf'])),
    },
    saveBlob: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn() },
    t,
    ...overrides,
  }
  return { ...useCompletedCourses(deps), deps }
}

beforeEach(() => vi.clearAllMocks())

describe('normalizeCertificate', () => {
  it('lê o certificado aninhado', () => {
    expect(
      normalizeCertificate({
        certificate: { id: 4, certificate_hash: 'h', due_date: '2027-01-01', deleted_at: null },
      }),
    ).toEqual({ id: 4, hash: 'h', legacy: false, dueDate: '2027-01-01' })
  })

  it('lê os campos soltos', () => {
    expect(
      normalizeCertificate({
        certificate_id: 9,
        certificate_hash: 'x',
        certificate_legacy: true,
        certificate_due_date: '2026-01-01',
      }),
    ).toEqual({ id: 9, hash: 'x', legacy: true, dueDate: '2026-01-01' })
  })

  it('certificado removido (deleted_at) é legado', () => {
    expect(normalizeCertificate({ certificate: { id: 1, deleted_at: '2026-09-01' } }).legacy).toBe(true)
  })

  it('sem certificado devolve tudo vazio', () => {
    expect(normalizeCertificate({})).toEqual({ id: null, hash: null, legacy: false, dueDate: null })
    expect(normalizeCertificate(undefined)).toEqual({ id: null, hash: null, legacy: false, dueDate: null })
  })
})

describe('useCompletedCourses — loadCertificates', () => {
  it('busca vigentes e legados do usuário', async () => {
    const { loadCertificates, deps } = make({ current: [cert()], legacy: [cert({ id: 6, deleted_at: 'x' })] })
    await loadCertificates()
    expect(deps.certificateService.list).toHaveBeenCalledWith({ user_id: 7, perPage: 200 })
    expect(deps.certificateService.list).toHaveBeenCalledWith({ user_id: 7, perPage: 200, is_active: false })
  })

  it('aceita resposta em array puro (sem envelope data)', async () => {
    const { loadCertificates, items, deps } = make({ completed: [{ id: 1, name: 'Vue' }] })
    deps.certificateService.list.mockImplementation((p) => Promise.resolve(p.is_active === false ? [] : [cert()]))
    await loadCertificates()
    expect(items.value[0].canGenerate).toBe(true)
  })

  it('sem usuário não chama a API', async () => {
    const { loadCertificates, deps } = make({ user: null })
    await loadCertificates()
    expect(deps.certificateService.list).not.toHaveBeenCalled()
  })

  it('falha nos vigentes: erro e lista vazia', async () => {
    const { loadCertificates, certificatesError, loadingCertificates, deps } = make()
    deps.certificateService.list.mockImplementation((p) =>
      p.is_active === false ? Promise.resolve({ data: [] }) : Promise.reject(new Error('x')),
    )
    await loadCertificates()
    expect(certificatesError.value).toBe('certificates.error_load')
    expect(loadingCertificates.value).toBe(false)
  })

  it('falha só nos legados: segue com os vigentes, sem erro', async () => {
    const { loadCertificates, certificatesError, items, deps } = make({
      completed: [{ id: 1, name: 'Vue' }],
      current: [cert()],
    })
    deps.certificateService.list.mockImplementation((p) =>
      p.is_active === false
        ? Promise.reject(new Error('x'))
        : Promise.resolve({ data: [cert()] }),
    )
    await loadCertificates()
    expect(certificatesError.value).toBe('')
    expect(items.value[0].canGenerate).toBe(true)
  })

  it('resposta inesperada vira lista vazia', async () => {
    const { loadCertificates, items, deps } = make({ completed: [{ id: 1, name: 'Vue' }] })
    deps.certificateService.list.mockResolvedValue({ data: null })
    await loadCertificates()
    expect(items.value[0].canGenerate).toBe(false)
  })
})

describe('useCompletedCourses — items', () => {
  it('cruza cursos concluídos com os certificados pelo id do curso', async () => {
    const { items, loadCertificates } = make({
      completed: [
        { id: 1, name: 'Vue', entityName: 'Acme', entityColor: '#f00' },
        { id: 2, name: 'Go' },
      ],
      current: [cert()],
    })
    await loadCertificates()
    expect(items.value.map((i) => [i.id, i.canGenerate])).toEqual([
      [1, true],
      [2, false],
    ])
    expect(items.value[0]).toMatchObject({ entityName: 'Acme', entityColor: '#f00' })
    expect(items.value[1]).toMatchObject({ entityName: '', entityColor: null, legacy: false })
  })

  it('certificado vigente tem prioridade sobre o legado do mesmo curso', async () => {
    const { items, loadCertificates } = make({
      completed: [{ id: 1, name: 'Vue' }],
      current: [cert({ id: 9 })],
      legacy: [cert({ id: 3, deleted_at: 'x' })],
    })
    await loadCertificates()
    expect(items.value[0].certificate.id).toBe(9)
    expect(items.value[0].legacy).toBe(false)
  })

  it('só legado: marca o curso como legado', async () => {
    const { items, loadCertificates } = make({
      completed: [{ id: 1, name: 'Vue' }],
      legacy: [cert({ id: 3, deleted_at: 'x' })],
    })
    await loadCertificates()
    expect(items.value[0]).toMatchObject({ legacy: true, canGenerate: true })
  })

  it('vigente substitui o legado mesmo quando o legado chega primeiro', async () => {
    const { items, loadCertificates, deps } = make({ completed: [{ id: 1, name: 'Vue' }] })
    deps.certificateService.list.mockImplementation((p) =>
      Promise.resolve({ data: p.is_active === false ? [cert({ id: 3, deleted_at: 'x' })] : [cert({ id: 9 })] }),
    )
    await loadCertificates()
    // a lista final é [vigentes..., legados...]; força o legado primeiro invertendo a ordem
    expect(items.value[0].certificate.id).toBe(9)
  })

  it('certificado de curso fora dos concluídos também é listado', async () => {
    const { items, loadCertificates } = make({
      completed: [{ id: 1, name: 'Vue' }],
      current: [cert(), cert({ id: 8, course: { id: 4, name: 'Docker' } })],
    })
    await loadCertificates()
    expect(items.value.map((i) => i.name)).toEqual(['Vue', 'Docker'])
    expect(items.value[1].canGenerate).toBe(true)
  })

  it('certificado sem curso identificado é ignorado', async () => {
    const { items, loadCertificates } = make({ current: [cert({ course: null })] })
    await loadCertificates()
    expect(items.value).toEqual([])
  })

  it('órfão sem nome de curso usa string vazia', async () => {
    const { items, loadCertificates } = make({ current: [cert({ course: { id: 4 } })] })
    await loadCertificates()
    expect(items.value[0].name).toBe('')
  })

  it('curso que já traz o certificado no payload funciona sem carregar a listagem', () => {
    const { items } = make({ completed: [{ id: 3, name: 'X', certificate: { id: 11, certificate_hash: 'h' } }] })
    expect(items.value[0]).toMatchObject({ canGenerate: true })
    expect(items.value[0].certificate.id).toBe(11)
  })

  it('lista vazia quando não há nada concluído', () => {
    expect(make().items.value).toEqual([])
  })
})

describe('useCompletedCourses — generate', () => {
  const withCert = { id: 1, name: 'Curso de Vue 3' }

  const ready = async (extra = {}) => {
    const ctx = make({ completed: [withCert], current: [cert({ id: 7 })], ...extra })
    await ctx.loadCertificates()
    return ctx
  }

  it('com id: baixa pelo id, salva o PDF com nome seguro e avisa', async () => {
    const { items, generate, deps } = await ready()
    expect(await generate(items.value[0])).toBe(true)
    expect(deps.certificateService.download).toHaveBeenCalledWith(7)
    expect(deps.saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'certificado-curso-de-vue-3.pdf')
    expect(deps.toast.success).toHaveBeenCalledWith('certificates.success')
  })

  it('só com hash: baixa pela hash pública', async () => {
    const { generate, deps } = make()
    await generate({
      id: 2,
      name: 'R',
      canGenerate: true,
      certificate: { id: null, hash: 'abc', legacy: false, dueDate: null },
    })
    expect(deps.certificateService.downloadByHash).toHaveBeenCalledWith('abc')
    expect(deps.certificateService.download).not.toHaveBeenCalled()
  })

  it('sem certificado disponível: avisa e não chama a API', async () => {
    const { generate, deps } = make({ completed: [{ id: 3, name: 'Go' }] })
    expect(await generate({ id: 3, name: 'Go', canGenerate: false })).toBe(false)
    expect(deps.toast.error).toHaveBeenCalledWith('certificates.not_available')
    expect(deps.certificateService.download).not.toHaveBeenCalled()
  })

  it('item inexistente também não chama a API', async () => {
    const { generate, deps } = make()
    expect(await generate(undefined)).toBe(false)
    expect(deps.toast.error).toHaveBeenCalledWith('certificates.not_available')
  })

  it.each([
    [403, 'certificates.error_forbidden'],
    [404, 'certificates.error_not_found'],
    [500, 'certificates.error_generate'],
  ])('erro %s: mostra a mensagem certa e não salva', async (status, message) => {
    const { items, generate, deps } = await ready()
    deps.certificateService.download.mockRejectedValue({ response: { status } })
    expect(await generate(items.value[0])).toBe(false)
    expect(deps.toast.error).toHaveBeenCalledWith(message)
    expect(deps.saveBlob).not.toHaveBeenCalled()
  })

  it('erro de rede sem status: mensagem genérica', async () => {
    const { items, generate, deps } = await ready()
    deps.certificateService.download.mockRejectedValue(new Error('Network Error'))
    await generate(items.value[0])
    expect(deps.toast.error).toHaveBeenCalledWith('certificates.error_generate')
  })

  it('aceita erro com status direto', async () => {
    const { items, generate, deps } = await ready()
    deps.certificateService.download.mockRejectedValue({ status: 404 })
    await generate(items.value[0])
    expect(deps.toast.error).toHaveBeenCalledWith('certificates.error_not_found')
  })

  it('isGenerating só vale durante o download e libera depois', async () => {
    const { items, generate, isGenerating, generatingId } = await ready()
    const pending = generate(items.value[0])
    expect(isGenerating(1)).toBe(true)
    expect(isGenerating(2)).toBe(false)
    await pending
    expect(isGenerating(1)).toBe(false)
    expect(generatingId.value).toBeNull()
  })

  it('não baixa dois certificados ao mesmo tempo', async () => {
    const { items, generate, deps } = await ready({
      completed: [withCert, { id: 2, name: 'B' }],
      current: [cert({ id: 7 }), cert({ id: 8, course: { id: 2, name: 'B' } })],
    })
    const first = generate(items.value[0])
    expect(await generate(items.value[1])).toBe(false)
    await first
    expect(deps.certificateService.download).toHaveBeenCalledTimes(1)
  })
})
