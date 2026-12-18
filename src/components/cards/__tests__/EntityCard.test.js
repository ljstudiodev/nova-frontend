import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import EntityCard from '@/components/cards/EntityCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

const makeEntity = (overrides = {}) => ({
  id: 1,
  name: 'Empresa Teste',
  logo: null,
  dominant_color: null,
  secondary_color: null,
  ...overrides,
})

const mountCard = (entity = makeEntity()) =>
  mount(EntityCard, { props: { entity } })

describe('EntityCard — renderização inicial', () => {
  it('renderiza o nome da entidade', () => {
    const w = mountCard(makeEntity({ name: 'Minha Empresa' }))
    expect(w.text()).toContain('Minha Empresa')
  })

  it('exibe a imagem quando entity.logo está definido', () => {
    const w = mountCard(makeEntity({ logo: 'https://example.com/logo.png' }))
    expect(w.find('img').exists()).toBe(true)
  })

  it('exibe iniciais quando entity.logo é nulo', () => {
    const w = mountCard(makeEntity({ name: 'Tech Corp', logo: null }))
    expect(w.text()).toContain('TC')
  })

  it('exibe swatch de dominant_color quando definido', () => {
    const w = mountCard(makeEntity({ dominant_color: '#ff0000' }))
    const swatches = w.findAll('.w-7.h-7')
    expect(swatches.length).toBeGreaterThanOrEqual(1)
  })

  it('não exibe swatch de dominant_color quando é nulo', () => {
    const w = mountCard(makeEntity({ dominant_color: null, secondary_color: null }))
    expect(w.findAll('.w-7.h-7')).toHaveLength(0)
  })

  it('exibe swatch de secondary_color quando definido', () => {
    const w = mountCard(makeEntity({ dominant_color: null, secondary_color: '#0000ff' }))
    expect(w.findAll('.w-7.h-7')).toHaveLength(1)
  })

  it('exibe ambos os swatches quando dominant e secondary estão definidos', () => {
    const w = mountCard(makeEntity({ dominant_color: '#ff0000', secondary_color: '#0000ff' }))
    expect(w.findAll('.w-7.h-7')).toHaveLength(2)
  })
})

describe('EntityCard — eventos', () => {
  it('emite edit ao clicar no card', async () => {
    const w = mountCard()
    await w.find('.entity-card').trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('emite edit ao clicar no botão Editar', async () => {
    const w = mountCard()
    await w.find('[title="Editar"]').trigger('click')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('emite delete ao clicar no botão Excluir', async () => {
    const w = mountCard()
    await w.find('[title="Excluir"]').trigger('click')
    expect(w.emitted('delete')).toHaveLength(1)
  })
})

describe('EntityCard — handleImageError', () => {
  it('troca a imagem pelo ícone de fallback quando ocorre erro ao carregar', async () => {
    const w = mountCard(makeEntity({ logo: 'https://example.com/logo.png' }))
    expect(w.find('img').exists()).toBe(true)
    await w.find('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)
  })

  it('depois do erro, não mostra as iniciais (o fallback é o ícone da entidade)', async () => {
    const w = mountCard(makeEntity({ name: 'Acme', logo: 'https://example.com/logo.png' }))
    await w.find('img').trigger('error')
    expect(w.find('.text-3xl').exists()).toBe(false) // bloco das iniciais
  })
})

describe('EntityCard — getInitials', () => {
  it('retorna a inicial em maiúscula para nome de palavra única', () => {
    const w = mountCard(makeEntity({ name: 'Acme', logo: null }))
    expect(w.text()).toContain('A')
  })

  it('retorna iniciais da primeira e última palavra', () => {
    const w = mountCard(makeEntity({ name: 'Tech Solutions Corp', logo: null }))
    expect(w.text()).toContain('TC')
  })

  it('retorna "?" quando name é nulo ou vazio', () => {
    const w = mountCard(makeEntity({ name: '', logo: null }))
    expect(w.text()).toContain('?')
  })
})

describe('EntityCard — getImageUrl', () => {
  it('usa a URL diretamente quando começa com http', () => {
    const w = mountCard(makeEntity({ logo: 'https://cdn.example.com/logo.png' }))
    expect(w.find('img').element.src).toBe('https://cdn.example.com/logo.png')
  })

  it('prefixa VITE_API_URL para paths /storage/', () => {
    const w = mountCard(makeEntity({ logo: '/storage/logos/img.png' }))
    expect(w.find('img').element.getAttribute('src')).toContain('/storage/logos/img.png')
  })

  it('usa path relativo diretamente quando não é http nem /storage/', () => {
    const w = mountCard(makeEntity({ logo: '/images/logo.png' }))
    expect(w.find('img').element.getAttribute('src')).toContain('/images/logo.png')
  })
})

describe('EntityCard — logo gravada pelo webhook do Azure', () => {
  const subject = (id) =>
    `/blobServices/default/containers/nova/blobs/entities/${id}/logo_2026-01-01-10-00-00.png`

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('auth_token', 'token') // a leitura de mídia exige usuário logado
  })
  afterEach(() => localStorage.removeItem('auth_token'))

  it('pede a URL de leitura e exibe a imagem com ela', async () => {
    azureBlobService.requestReadSasToken.mockResolvedValue({
      responseUrl: 'https://acc.blob.core.windows.net/nova/entities/31/logo.png?sig=abc',
      expiresAt: '2999-01-01T00:00:00Z',
    })
    const w = mountCard(makeEntity({ id: 31, logo: subject(31) }))
    await flushPromises()

    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'entities',
      origin_id: 31,
      input_alias: 'logo',
    })
    expect(w.find('img').attributes('src')).toBe(
      'https://acc.blob.core.windows.net/nova/entities/31/logo.png?sig=abc',
    )
  })

  it('enquanto a URL não chega, mostra as iniciais (e não uma imagem quebrada)', async () => {
    azureBlobService.requestReadSasToken.mockReturnValue(new Promise(() => {}))
    const w = mountCard(makeEntity({ id: 32, name: 'Tech Corp', logo: subject(32) }))
    await flushPromises()

    expect(w.find('img').exists()).toBe(false)
    expect(w.text()).toContain('TC')
  })

  it('se não conseguir a URL, mostra o ícone de erro em vez das iniciais', async () => {
    azureBlobService.requestReadSasToken.mockRejectedValue(new Error('403'))
    const w = mountCard(makeEntity({ id: 33, name: 'Tech Corp', logo: subject(33) }))
    await flushPromises()

    expect(w.find('img').exists()).toBe(false)
    expect(w.text()).not.toContain('TC')
  })

  it('logo em URL completa não faz requisição', () => {
    mountCard(makeEntity({ id: 34, logo: 'https://cdn.example.com/logo.png' }))
    expect(azureBlobService.requestReadSasToken).not.toHaveBeenCalled()
  })
})
