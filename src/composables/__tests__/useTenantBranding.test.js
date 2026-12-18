import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, reactive, nextTick } from 'vue'

vi.mock('@/stores/tenant.store', () => ({ useTenantStore: vi.fn() }))
vi.mock('@/composables/useDarkMode', () => ({ useDarkMode: vi.fn() }))
vi.mock('@/composables/useBlobImage', () => ({ useBlobImage: vi.fn() }))

import { useTenantStore } from '@/stores/tenant.store'
import { useDarkMode } from '@/composables/useDarkMode'
import { useBlobImage } from '@/composables/useBlobImage'
import { useTenantBranding } from '@/composables/useTenantBranding'

const LOGO_LIGHT = '/images/app/logo-light.png'
const LOGO_DARK = '/images/nova/logo.png'

let tenant
let isDark
let blob

function setup({ dark = false, tenantData = {}, blobState = {} } = {}) {
  tenant = reactive({
    tenantId: 1,
    isDefaultTenant: false,
    tenantName: 'Beta',
    tenantLogo: '/blobServices/default/containers/c/blobs/tenants/1/logo.png',
    dominantColor: '#0c4394',
    secondaryColor: '#049ce4',
    ...tenantData,
  })
  isDark = ref(dark)
  blob = { url: ref('https://cdn.test/logo.png'), loading: ref(false), ...blobState }

  useTenantStore.mockReturnValue(tenant)
  useDarkMode.mockReturnValue({ isDark })
  useBlobImage.mockReturnValue(blob)

  return useTenantBranding()
}

beforeEach(() => vi.clearAllMocks())

describe('useTenantBranding — logo', () => {
  it('usa a logo do tenant quando há URL de leitura', () => {
    const { logoUrl, logoVisible, usesTenantLogo } = setup()
    expect(logoUrl.value).toBe('https://cdn.test/logo.png')
    expect(usesTenantLogo.value).toBe(true)
    expect(logoVisible.value).toBe(true)
  })

  it('pede a URL de leitura da logo do tenant logado', () => {
    setup()
    const params = useBlobImage.mock.calls[0][0]
    expect(params.origin).toBe('tenants')
    expect(params.inputAlias).toBe('logo')
    expect(params.stored()).toBe(tenant.tenantLogo)
    expect(params.originId()).toBe(1)
  })

  it('fica vazia enquanto a logo do tenant carrega (sem piscar a logo padrão)', () => {
    const { logoUrl, logoVisible } = setup({ blobState: { url: ref(''), loading: ref(true) } })
    expect(logoUrl.value).toBe('')
    expect(logoVisible.value).toBe(false)
  })

  it('usa a logo do Nova para fundo claro quando o tenant não tem logo (tema claro)', () => {
    const { logoUrl, usesTenantLogo } = setup({
      tenantData: { tenantLogo: null },
      blobState: { url: ref('') },
    })
    expect(logoUrl.value).toBe(LOGO_LIGHT)
    expect(usesTenantLogo.value).toBe(false)
  })

  it('usa a logo do Nova para fundo escuro no tema escuro', () => {
    const { logoUrl } = setup({ dark: true, blobState: { url: ref('') } })
    expect(logoUrl.value).toBe(LOGO_DARK)
  })

  it('o tenant padrão usa as logos do Nova mesmo tendo logo enviada', () => {
    const light = setup({ dark: false, tenantData: { isDefaultTenant: true } })
    expect(light.logoUrl.value).toBe(LOGO_LIGHT)
    expect(light.usesTenantLogo.value).toBe(false)
    const dark = setup({ dark: true, tenantData: { isDefaultTenant: true } })
    expect(dark.logoUrl.value).toBe(LOGO_DARK)
  })

  it('o tenant padrão não pede URL de leitura da logo enviada', () => {
    setup({ tenantData: { isDefaultTenant: true } })
    expect(useBlobImage.mock.calls[0][0].stored()).toBeNull()
  })

  it('tenants que não são o padrão pedem a logo enviada', () => {
    setup()
    expect(useBlobImage.mock.calls[0][0].stored()).toBe(tenant.tenantLogo)
  })

  it('cai na logo padrão quando a imagem do tenant quebra', () => {
    const { logoUrl, onLogoError, usesTenantLogo } = setup()
    onLogoError()
    expect(usesTenantLogo.value).toBe(false)
    expect(logoUrl.value).toBe(LOGO_LIGHT)
  })

  it('tenta de novo a logo do tenant quando o valor gravado muda', async () => {
    const { onLogoError, logoUrl } = setup()
    onLogoError()
    expect(logoUrl.value).toBe(LOGO_LIGHT)
    tenant.tenantLogo = '/blobServices/default/containers/c/blobs/tenants/1/logo2.png'
    await nextTick()
    expect(logoUrl.value).toBe('https://cdn.test/logo.png')
  })
})

describe('useTenantBranding — logo do app acima do logo do tenant', () => {
  const BLACK = '/images/app/logo-all-black.svg'
  const WHITE = '/images/app/logo-all-white.svg'

  it('aparece para um tenant que não é o padrão', () => {
    expect(setup({ tenantData: { isDefaultTenant: false } }).showAppBrand.value).toBe(true)
  })

  it('não aparece no tenant padrão (o logo dele já é a marca)', () => {
    expect(setup({ tenantData: { isDefaultTenant: true } }).showAppBrand.value).toBe(false)
  })

  it('não aparece enquanto o tenant ainda não carregou (sem piscar no tenant padrão)', () => {
    expect(setup({ tenantData: { tenantId: undefined } }).showAppBrand.value).toBe(false)
  })

  it('usa o logo todo preto no tema claro', () => {
    expect(setup({ dark: false }).appBrandLogo.value).toBe(BLACK)
  })

  it('usa o logo todo branco no tema escuro, para não sumir no fundo', () => {
    expect(setup({ dark: true }).appBrandLogo.value).toBe(WHITE)
  })

  it('troca de logo junto com o tema', () => {
    const { appBrandLogo } = setup({ dark: false })
    isDark.value = true
    expect(appBrandLogo.value).toBe(WHITE)
  })

  it('não depende de o tenant ter logo enviada', () => {
    const { showAppBrand } = setup({ tenantData: { tenantLogo: null }, blobState: { url: ref('') } })
    expect(showAppBrand.value).toBe(true)
  })
})

describe('useTenantBranding — nome', () => {
  it('usa o nome do tenant como texto alternativo', () => {
    expect(setup().logoAlt.value).toBe('Beta')
  })

  it('usa o nome padrão quando o tenant ainda não carregou', () => {
    expect(setup({ tenantData: { tenantName: undefined } }).logoAlt.value).toBe('Nova Training')
  })
})

describe('useTenantBranding — cores', () => {
  it('expõe as cores do tenant como variáveis CSS', () => {
    const { brandStyle } = setup()
    expect(brandStyle.value['--brand']).toBe('#0c4394')
    expect(brandStyle.value['--brand-secondary']).toBe('#049ce4')
    expect(brandStyle.value['--brand-hover']).toMatch(/^#[0-9a-f]{6}$/i)
    expect(brandStyle.value['--brand-hover']).not.toBe('#0c4394')
  })

  it('--brand-strong é mais escura no tema claro e mais clara no escuro', () => {
    const light = setup({ dark: false }).brandStyle.value['--brand-strong']
    const dark = setup({ dark: true }).brandStyle.value['--brand-strong']
    expect(light).not.toBe(dark)
  })

  it('usa a cor primária como secundária quando o tenant não tem secundária', () => {
    const { brandStyle } = setup({ tenantData: { secondaryColor: null } })
    expect(brandStyle.value['--brand-secondary']).toBe('#0c4394')
  })

  it('mantém o vermelho do Nova quando o tenant não tem cor', () => {
    const { brandStyle } = setup({ tenantData: { dominantColor: null, secondaryColor: null } })
    expect(brandStyle.value['--brand']).toBe('#ef4444')
    expect(brandStyle.value['--brand-hover']).toBe('#dc2626')
    expect(brandStyle.value['--brand-strong']).toBe('#b91c1c')
    expect(brandStyle.value['--brand-secondary']).toBe('#ef4444')
  })

  it('usa o tom claro do vermelho padrão no tema escuro', () => {
    const { brandStyle } = setup({ dark: true, tenantData: { dominantColor: null } })
    expect(brandStyle.value['--brand-strong']).toBe('#f87171')
  })

  it('reage à troca de tema', () => {
    const { brandStyle } = setup({ dark: false })
    const before = brandStyle.value['--brand']
    isDark.value = true
    expect(brandStyle.value['--brand']).not.toBe(before)
  })
})
