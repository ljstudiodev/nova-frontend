import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import TenantCard from '@/components/cards/TenantCard.vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

const makeTenant = (overrides = {}) => ({
  id: 1,
  name: 'Empresa Teste',
  logo: null,
  icon: null,
  dominant_color: null,
  secondary_color: null,
  ...overrides,
})

const mountCard = (tenant = makeTenant()) =>
  mount(TenantCard, { props: { tenant } })

describe('TenantCard — renderização inicial', () => {
  it('renderiza o nome do tenant', () => {
    const w = mountCard(makeTenant({ name: 'Acme Corp' }))
    expect(w.text()).toContain('Acme Corp')
  })

  it('exibe o ID do tenant no badge', () => {
    const w = mountCard(makeTenant({ id: 42 }))
    expect(w.text()).toContain('42')
  })

  it('exibe logo quando tenant.logo está definido', () => {
    const w = mountCard(makeTenant({ logo: 'logo.png' }))
    expect(w.find('img[alt="Logo"]').exists()).toBe(true)
  })

  it('exibe ícone genérico quando tenant.logo é nulo', () => {
    const w = mountCard(makeTenant({ logo: null }))
    expect(w.find('svg').exists()).toBe(true)
  })

  it('exibe imagem de ícone quando tenant.icon está definido', () => {
    const w = mountCard(makeTenant({ icon: 'icon.png' }))
    expect(w.find('img[alt="Ícone"]').exists()).toBe(true)
  })

  it('exibe "N/A" quando tenant.icon é nulo', () => {
    const w = mountCard(makeTenant({ icon: null }))
    expect(w.text()).toContain('N/A')
  })

  it('exibe swatch de dominant_color quando definido', () => {
    const w = mountCard(makeTenant({ dominant_color: '#ff0000' }))
    expect(w.findAll('.w-6.h-6').length).toBeGreaterThanOrEqual(1)
  })

  it('exibe swatch de secondary_color quando definido', () => {
    const w = mountCard(makeTenant({ dominant_color: '#ff0000', secondary_color: '#0000ff' }))
    expect(w.findAll('.w-6.h-6')).toHaveLength(2)
  })

  it('exibe "N/A" quando nenhuma cor está definida', () => {
    const w = mountCard(makeTenant({ dominant_color: null, secondary_color: null }))
    const naTexts = w.findAll('span').filter((s) => s.text() === 'N/A')
    expect(naTexts.length).toBeGreaterThanOrEqual(1)
  })
})

describe('TenantCard — eventos', () => {
  it('emite click com o tenant ao clicar no card', async () => {
    const tenant = makeTenant({ id: 7 })
    const w = mountCard(tenant)
    await w.find('.tenant-card').trigger('click')
    expect(w.emitted('click')[0][0]).toEqual(tenant)
  })

  it('emite edit com o tenant ao clicar em Editar', async () => {
    const tenant = makeTenant({ id: 7 })
    const w = mountCard(tenant)
    await w.find('.edit-button').trigger('click')
    expect(w.emitted('edit')[0][0]).toEqual(tenant)
  })

  it('emite delete com o tenant ao clicar em Excluir', async () => {
    const tenant = makeTenant({ id: 7 })
    const w = mountCard(tenant)
    await w.find('.delete-button').trigger('click')
    expect(w.emitted('delete')[0][0]).toEqual(tenant)
  })
})

describe('TenantCard — logo e ícone gravados pelo webhook do Azure', () => {
  const subject = (alias, id = 9) =>
    `/blobServices/default/containers/nova/blobs/tenants/${id}/${alias}_2026-01-01-10-00-00.png`

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('auth_token', 'token')
  })
  afterEach(() => localStorage.removeItem('auth_token'))

  it('pede a URL de leitura de cada imagem e exibe as duas', async () => {
    azureBlobService.requestReadSasToken.mockImplementation(async ({ input_alias }) => ({
      responseUrl: `https://acc.blob.core.windows.net/nova/tenants/9/${input_alias}.png?sig=x`,
      expiresAt: '2999-01-01T00:00:00Z',
    }))
    const w = mountCard(makeTenant({ id: 9, logo: subject('logo'), icon: subject('icon') }))
    await flushPromises()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({ origin: 'tenants', origin_id: 9, input_alias: 'logo' })
    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({ origin: 'tenants', origin_id: 9, input_alias: 'icon' })
    const sources = w.findAll('img').map((i) => i.attributes('src'))
    expect(sources).toEqual([
      'https://acc.blob.core.windows.net/nova/tenants/9/logo.png?sig=x',
      'https://acc.blob.core.windows.net/nova/tenants/9/icon.png?sig=x',
    ])
  })

  it('se a URL de leitura falhar, não deixa imagem quebrada', async () => {
    azureBlobService.requestReadSasToken.mockRejectedValue(new Error('403'))
    const w = mountCard(makeTenant({ id: 10, logo: subject('logo', 10) })) // outro id: não reaproveita o cache do teste anterior
    await flushPromises()
    expect(w.find('img').exists()).toBe(false)
  })
})
