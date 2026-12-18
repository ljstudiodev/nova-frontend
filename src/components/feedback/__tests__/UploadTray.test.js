import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'
import UploadTray from '@/components/feedback/UploadTray.vue'

const items = ref([])
const overallProgress = ref(0)
const actions = { cancel: vi.fn(), retry: vi.fn(), dismiss: vi.fn() }

vi.mock('@/composables/useUploadQueue', () => ({
  useUploadQueue: () => {
    const pendingUploads = computed(() => items.value.filter((i) => ['queued', 'uploading'].includes(i.status)))
    return {
      items,
      pendingUploads,
      hasPendingUploads: computed(() => pendingUploads.value.length > 0),
      overallProgress,
      ...actions,
    }
  },
}))
vi.mock('@/composables/useUploadGuards', () => ({ useUploadGuards: vi.fn() }))

import { useUploadGuards } from '@/composables/useUploadGuards'

const makeItem = (overrides = {}) => ({
  id: 'u1',
  lessonId: 1,
  lessonName: 'Aula 1',
  kind: 'video',
  fileName: 'aula.mp4',
  size: 5 * 1024 * 1024,
  status: 'uploading',
  progress: 40,
  speed: 0,
  etaSeconds: null,
  error: null,
  ...overrides,
})

const mountTray = () => mount(UploadTray, { global: { stubs: { Teleport: true } } })

beforeEach(() => {
  vi.clearAllMocks()
  items.value = []
  overallProgress.value = 0
})

describe('UploadTray — visibilidade', () => {
  it('não renderiza nada sem itens', () => {
    expect(mountTray().find('[data-testid="upload-tray"]').exists()).toBe(false)
  })

  it('renderiza um item por envio com nome, aula, tamanho e status', () => {
    items.value = [makeItem(), makeItem({ id: 'u2', fileName: 'b.pdf', status: 'queued' })]
    const w = mountTray()
    const rows = w.findAll('[data-testid="tray-item"]')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toContain('aula.mp4')
    expect(rows[0].text()).toContain('Aula 1')
    expect(rows[0].text()).toContain('5,0 MB')
    expect(rows[0].find('[data-testid="tray-status"]').text()).toBe('40%')
    expect(rows[1].find('[data-testid="tray-status"]').text()).toBe('Na fila')
  })

  it('ativa as proteções de envio pendente (aviso ao sair, título…)', () => {
    mountTray()
    expect(useUploadGuards).toHaveBeenCalledWith(
      expect.objectContaining({ active: expect.anything(), progress: overallProgress }),
    )
  })
})

describe('UploadTray — cabeçalho', () => {
  it('singular com um arquivo pendente', () => {
    items.value = [makeItem()]
    overallProgress.value = 40
    expect(mountTray().find('[data-testid="tray-toggle"]').text()).toContain('Enviando 1 arquivo · 40%')
  })

  it('plural com vários pendentes', () => {
    items.value = [makeItem(), makeItem({ id: 'u2', status: 'queued' })]
    overallProgress.value = 20
    expect(mountTray().find('[data-testid="tray-toggle"]').text()).toContain('Enviando 2 arquivos · 20%')
  })

  it('sem pendentes e sem erro: "Envios"', () => {
    items.value = [makeItem({ status: 'processing' })]
    expect(mountTray().find('[data-testid="tray-toggle"]').text()).toContain('Envios')
  })

  it('sem pendentes e com erro: avisa que alguns falharam', () => {
    items.value = [makeItem({ status: 'error', error: 'Erro ao enviar o arquivo.' })]
    expect(mountTray().find('[data-testid="tray-toggle"]').text()).toContain('Alguns envios falharam')
  })

  it('minimizar esconde a lista; clicar de novo mostra', async () => {
    items.value = [makeItem()]
    const w = mountTray()
    const hidden = () => (w.find('ul').attributes('style') ?? '').includes('display: none')
    expect(hidden()).toBe(false)
    await w.find('[data-testid="tray-toggle"]').trigger('click')
    expect(hidden()).toBe(true)
    expect(w.find('[data-testid="tray-toggle"]').attributes('aria-expanded')).toBe('false')
    await w.find('[data-testid="tray-toggle"]').trigger('click')
    expect(hidden()).toBe(false)
  })
})

describe('UploadTray — barra de progresso', () => {
  it('mostra a barra do item enviando com a largura do progresso', () => {
    items.value = [makeItem({ progress: 65 })]
    const w = mountTray()
    expect(w.find('li [style*="width: 65%"]').exists()).toBe(true)
  })

  it('item processando não mostra barra própria', () => {
    items.value = [makeItem({ status: 'processing', progress: 100 })]
    expect(mountTray().find('li [style*="width"]').exists()).toBe(false)
  })
})

describe('UploadTray — ações', () => {
  it('cancelar aparece para fila e envio em andamento e chama cancel', async () => {
    items.value = [makeItem({ id: 'a', status: 'queued' }), makeItem({ id: 'b' })]
    const w = mountTray()
    const buttons = w.findAll('[data-testid="tray-cancel"]')
    expect(buttons).toHaveLength(2)
    await buttons[1].trigger('click')
    expect(actions.cancel).toHaveBeenCalledWith('b')
  })

  it('erro mostra tentar de novo e remover, e destaca a mensagem', async () => {
    items.value = [makeItem({ status: 'error', error: 'Erro ao enviar o arquivo.' })]
    const w = mountTray()
    expect(w.find('[data-testid="tray-status"]').text()).toBe('Erro ao enviar o arquivo.')
    expect(w.find('[data-testid="tray-status"]').classes()).toContain('text-red-600')

    await w.find('[data-testid="tray-retry"]').trigger('click')
    expect(actions.retry).toHaveBeenCalledWith('u1')
    await w.find('[data-testid="tray-dismiss"]').trigger('click')
    expect(actions.dismiss).toHaveBeenCalledWith('u1')
  })

  it('cancelado também pode tentar de novo', () => {
    items.value = [makeItem({ status: 'cancelled' })]
    expect(mountTray().find('[data-testid="tray-retry"]').exists()).toBe(true)
  })

  it('concluído só oferece remover', () => {
    items.value = [makeItem({ status: 'done' })]
    const w = mountTray()
    expect(w.find('[data-testid="tray-dismiss"]').exists()).toBe(true)
    expect(w.find('[data-testid="tray-cancel"]').exists()).toBe(false)
    expect(w.find('[data-testid="tray-retry"]').exists()).toBe(false)
  })

  it('processando não oferece nenhuma ação', () => {
    items.value = [makeItem({ status: 'processing' })]
    const w = mountTray()
    expect(w.find('[data-testid="tray-cancel"]').exists()).toBe(false)
    expect(w.find('[data-testid="tray-dismiss"]').exists()).toBe(false)
  })
})
