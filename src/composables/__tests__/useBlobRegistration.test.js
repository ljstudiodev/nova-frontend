import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/services/entity.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/services/tenant.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/services/newsletter.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/services/lesson.service', () => ({ default: { show: vi.fn() } }))
vi.mock('@/services/course.service', () => ({ default: { show: vi.fn() } }))

import entityService from '@/services/entity.service'
import tenantService from '@/services/tenant.service'
import newsletterService from '@/services/newsletter.service'
import lessonService from '@/services/lesson.service'
import courseService from '@/services/course.service'
import { useBlobRegistration } from '@/composables/useBlobRegistration'

const target = { origin: 'entities', originId: 7, inputAlias: 'logo' }
const PUBLIC = 'https://acc.blob.core.windows.net/nova-public'

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('useBlobRegistration — de onde lê cada imagem', () => {
  it.each([
    ['entidade', entityService, { origin: 'entities', originId: 7, inputAlias: 'logo' }, 'logo_path'],
    ['logo do tenant', tenantService, { origin: 'tenants', originId: 7, inputAlias: 'logo' }, 'logo_path'],
    ['ícone do tenant', tenantService, { origin: 'tenants', originId: 7, inputAlias: 'icon' }, 'icon_path'],
    ['newsletter', newsletterService, { origin: 'newsletters', originId: 7, inputAlias: 'media' }, 'media_path'],
    ['thumbnail da aula', lessonService, { origin: 'lessons', originId: 7, inputAlias: 'thumbnail' }, 'thumbnail_path'],
    ['capa do curso', courseService, { origin: 'courses', originId: 7, inputAlias: 'thumbnail' }, 'thumbnail_path'],
  ])('%s: consulta o registro e lê o campo da imagem', async (_name, service, source, field) => {
    service.show.mockResolvedValue({ data: { id: 7, [field]: `${PUBLIC}/x.png` } })

    expect(await useBlobRegistration().snapshot(source)).toBe(`${PUBLIC}/x.png`)
    expect(service.show).toHaveBeenCalledWith(7)
  })

  it('aceita o registro sem o wrapper `data`', async () => {
    entityService.show.mockResolvedValue({ id: 7, logo_path: `${PUBLIC}/x.png` })
    expect(await useBlobRegistration().snapshot(target)).toBe(`${PUBLIC}/x.png`)
  })

  it('ícone e logo do mesmo tenant leem campos diferentes', async () => {
    tenantService.show.mockResolvedValue({ data: { logo_path: 'logo.png', icon_path: 'icon.png' } })
    const { snapshot } = useBlobRegistration()
    expect(await snapshot({ origin: 'tenants', originId: 1, inputAlias: 'logo' })).toBe('logo.png')
    expect(await snapshot({ origin: 'tenants', originId: 1, inputAlias: 'icon' })).toBe('icon.png')
  })
})

describe('useBlobRegistration — snapshot', () => {
  it('imagem fora do container público (campo nulo) é vazio', async () => {
    entityService.show.mockResolvedValue({ data: { logo_path: null } })
    expect(await useBlobRegistration().snapshot(target)).toBe('')
  })

  it('falha na consulta é vazio, sem lançar', async () => {
    entityService.show.mockRejectedValue(new Error('500'))
    expect(await useBlobRegistration().snapshot(target)).toBe('')
  })

  it('registro vazio é vazio', async () => {
    entityService.show.mockResolvedValue(undefined)
    expect(await useBlobRegistration().snapshot(target)).toBe('')
  })

  it('imagem sem fonte conhecida é vazio (nenhuma consulta)', async () => {
    expect(await useBlobRegistration().snapshot({ origin: 'users', originId: 1, inputAlias: 'avatar' })).toBe('')
    expect(entityService.show).not.toHaveBeenCalled()
  })
})

describe('useBlobRegistration — waitForUpload', () => {
  it('pronto quando o caminho muda em relação ao anterior', async () => {
    entityService.show
      .mockResolvedValueOnce({ data: { logo_path: `${PUBLIC}/old.png` } }) // webhook ainda não rodou
      .mockResolvedValueOnce({ data: { logo_path: `${PUBLIC}/new.png` } })
    const promise = useBlobRegistration().waitForUpload(target, `${PUBLIC}/old.png`)

    await vi.advanceTimersByTimeAsync(1500) // 1ª consulta
    await vi.advanceTimersByTimeAsync(2000) // 2ª consulta

    await expect(promise).resolves.toMatchObject({ ready: true, value: `${PUBLIC}/new.png` })
  })

  it('o primeiro upload (sem caminho anterior) fica pronto ao aparecer uma URL', async () => {
    entityService.show
      .mockResolvedValueOnce({ data: { logo_path: null } })
      .mockResolvedValueOnce({ data: { logo_path: `${PUBLIC}/logo.png` } })
    const promise = useBlobRegistration().waitForUpload(target, '')

    await vi.advanceTimersByTimeAsync(1500 + 2000)
    await expect(promise).resolves.toMatchObject({ ready: true })
  })

  it('falha na consulta não interrompe a espera', async () => {
    entityService.show
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce({ data: { logo_path: `${PUBLIC}/logo.png` } })
    const promise = useBlobRegistration().waitForUpload(target, '')

    await vi.advanceTimersByTimeAsync(1500 + 2000)
    await expect(promise).resolves.toMatchObject({ ready: true })
  })

  it('se o caminho nunca mudar, termina com ready=false depois de ~25 s', async () => {
    entityService.show.mockResolvedValue({ data: { logo_path: `${PUBLIC}/old.png` } })
    const promise = useBlobRegistration().waitForUpload(target, `${PUBLIC}/old.png`)

    await vi.advanceTimersByTimeAsync(24_500)
    await expect(promise).resolves.toMatchObject({ ready: false })
    expect(entityService.show).toHaveBeenCalledTimes(8)
  })

  it('aceita sobrescrever as opções (ex.: cancelamento)', async () => {
    entityService.show.mockResolvedValue({ data: { logo_path: `${PUBLIC}/old.png` } })
    const promise = useBlobRegistration().waitForUpload(target, `${PUBLIC}/old.png`, { isCancelled: () => true })

    await vi.advanceTimersByTimeAsync(1500)
    await expect(promise).resolves.toMatchObject({ cancelled: true })
  })
})
