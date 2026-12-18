import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref, reactive, nextTick } from 'vue'

vi.mock('@/stores/tenant.store', () => ({ useTenantStore: vi.fn() }))
vi.mock('@/composables/useTenantColors', () => ({ useTenantColors: vi.fn() }))

import { useTenantStore } from '@/stores/tenant.store'
import { useTenantColors } from '@/composables/useTenantColors'
import { useTenantDoodle, resetTenantDoodleCache } from '@/composables/useTenantDoodle'

const OFFICE = '/doodles/carousel/at-the-office.svg' // red accent (brand slides)
const TEAL = '/doodles/carousel/certification.svg' // teal accent (secondary slides)
const UNKNOWN = '/doodles/carousel/not-listed.svg'
const SVG_TEXT = '<svg><path fill="#b91c1c"/><path fill="#0f766e"/><path fill="#263238"/></svg>'

let tenant
let slides

// Fake darkenColor: the result shows how much the accent was darkened.
const darkenColor = (c, percent) => `${c}-d${percent}`

const decode = (url) => decodeURIComponent(url.split(',')[1])
const flush = async () => {
  await flushPromises()
  await nextTick()
}

function setup({ dominantColor = '#0c4394' } = {}) {
  tenant = reactive({ dominantColor })
  slides = ref(['#0c4394', '#94500c'])
  useTenantStore.mockReturnValue(tenant)
  useTenantColors.mockReturnValue({ slideColors: slides, darkenColor })
  return useTenantDoodle()
}

beforeEach(() => {
  vi.clearAllMocks()
  resetTenantDoodleCache()
  global.fetch = vi.fn(() => Promise.resolve({ ok: true, text: () => Promise.resolve(SVG_TEXT) }))
})

describe('useTenantDoodle — quando não recolore', () => {
  it('mantém o caminho em temas desconhecidos', () => {
    const { doodleSrc } = setup()
    expect(doodleSrc(OFFICE, 'gray')).toBe(OFFICE)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('mantém o caminho de ilustrações sem cor de destaque conhecida', () => {
    const { doodleSrc } = setup()
    expect(doodleSrc(UNKNOWN, 'brand')).toBe(UNKNOWN)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('slide da cor do tenant, em tenant sem cor, mantém o vermelho original do Nova', () => {
    const { doodleSrc } = setup({ dominantColor: null })
    expect(doodleSrc(OFFICE, 'brand')).toBe(OFFICE)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('devolve vazio para caminho vazio ou nulo', () => {
    const { doodleSrc } = setup()
    expect(doodleSrc('', 'brand')).toBe('')
    expect(doodleSrc(null, 'brand')).toBe('')
  })
})

describe('useTenantDoodle — recolorindo', () => {
  it('devolve vazio enquanto prepara, sem mostrar a cor original antes', () => {
    const { doodleSrc } = setup()
    expect(doodleSrc(OFFICE, 'brand')).toBe('')
  })

  it('usa o tema brand por padrão', async () => {
    const { doodleSrc } = setup()
    doodleSrc(OFFICE)
    await flush()
    expect(doodleSrc(OFFICE)).toMatch(/^data:image\/svg\+xml/)
  })

  it('brand troca o destaque pela cor do tenant', async () => {
    const { doodleSrc } = setup()
    doodleSrc(OFFICE, 'brand')
    await flush()

    const svg = decode(doodleSrc(OFFICE, 'brand'))
    expect(svg).toContain('fill="#0c4394-d16"')
    expect(svg).not.toContain('#b91c1c')
    expect(svg).toContain('#263238')
  })

  it('secondary usa a cor secundária do tenant', async () => {
    const { doodleSrc } = setup()
    doodleSrc(TEAL, 'secondary')
    await flush()

    const svg = decode(doodleSrc(TEAL, 'secondary'))
    expect(svg).toContain('fill="#94500c-d20"')
    expect(svg).not.toContain('#0f766e')
  })

  it('slides da cor secundária são recoloridos mesmo em tenant sem cor (partem do vermelho do Nova)', async () => {
    const { doodleSrc } = setup({ dominantColor: null })
    doodleSrc(TEAL, 'secondary')
    await flush()
    expect(doodleSrc(TEAL, 'secondary')).toMatch(/^data:image\/svg\+xml/)
  })

  it('baixa cada arquivo uma única vez, mesmo pedido várias vezes', async () => {
    const { doodleSrc } = setup()
    doodleSrc(OFFICE, 'brand')
    doodleSrc(OFFICE, 'brand')
    await flush()
    doodleSrc(OFFICE, 'brand')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(OFFICE)
  })

  it('recolore de novo, sem baixar, quando a cor muda (ex.: tema escuro)', async () => {
    const { doodleSrc } = setup()
    doodleSrc(OFFICE, 'brand')
    await flush()
    const first = doodleSrc(OFFICE, 'brand')

    slides.value = ['#082a5a', '#5a300a']
    expect(doodleSrc(OFFICE, 'brand')).toBe('')
    await flush()
    const second = doodleSrc(OFFICE, 'brand')

    expect(second).not.toBe(first)
    expect(decode(second)).toContain('#082a5a-d16')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('cai no arquivo original se o download falhar', async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false, text: () => Promise.resolve('') }))
    const { doodleSrc } = setup()
    doodleSrc(OFFICE, 'brand')
    await flush()
    expect(doodleSrc(OFFICE, 'brand')).toBe(OFFICE)
  })

  it('cai no arquivo original se a requisição lançar erro', async () => {
    global.fetch = vi.fn(() => Promise.reject(new Error('offline')))
    const { doodleSrc } = setup()
    doodleSrc(OFFICE, 'brand')
    await flush()
    expect(doodleSrc(OFFICE, 'brand')).toBe(OFFICE)
  })

  it('dois componentes compartilham o mesmo resultado', async () => {
    const a = setup()
    a.doodleSrc(OFFICE, 'brand')
    await flush()
    const b = useTenantDoodle()
    expect(b.doodleSrc(OFFICE, 'brand')).toBe(a.doodleSrc(OFFICE, 'brand'))
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
