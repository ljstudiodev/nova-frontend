import { describe, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LessonAttachmentViewer from '@/components/common/LessonAttachmentViewer.vue'

vi.mock('@/services/azureBlob.service', () => ({
  default: { requestReadSasToken: vi.fn() },
}))
import azureBlobService from '@/services/azureBlob.service'

const i18n = createI18n({
  legacy: false,
  locale: 'pt',
  messages: {
    pt: {
      lesson_details: {
        attachment_empty: 'Sem arquivos',
        attachment_no_preview: 'Sem pré-visualização',
        attachment_open: 'Abrir em nova aba',
        attachment_download: 'Baixar',
        attachment_loading: 'Carregando anexo...',
        media_error: 'Não foi possível carregar este arquivo.',
      },
    },
  },
})

function mountViewer(attachments) {
  return mount(LessonAttachmentViewer, {
    props: { attachments },
    global: { plugins: [i18n] },
  })
}

const pdf = { id: 1, name: 'Apostila.pdf', file_path: 'https://blob/apostila.pdf' }
const image = { id: 2, name: 'Mapa.png', file_path: 'https://blob/mapa.png' }
const zip = { id: 3, name: 'Codigos.zip', file_path: 'https://blob/codigos.zip' }

describe('LessonAttachmentViewer — sem anexos', () => {
  it('mostra o estado vazio e nenhum preview', () => {
    const wrapper = mountViewer([])
    expect(wrapper.find('[data-testid="attachment-empty"]').text()).toBe('Sem arquivos')
    expect(wrapper.find('[data-testid="attachment-pdf"]').exists()).toBe(false)
  })
})

describe('LessonAttachmentViewer — pré-visualização', () => {
  it('renderiza PDF em iframe com a URL do arquivo', () => {
    const wrapper = mountViewer([pdf])
    const frame = wrapper.find('[data-testid="attachment-pdf"]')
    expect(frame.exists()).toBe(true)
    expect(frame.attributes('src')).toBe(pdf.file_path)
  })

  it('renderiza imagem em <img>', () => {
    const wrapper = mountViewer([image])
    expect(wrapper.find('[data-testid="attachment-image"]').attributes('src')).toBe(image.file_path)
    expect(wrapper.find('[data-testid="attachment-pdf"]').exists()).toBe(false)
  })

  it('tipos sem preview mostram aviso, sem iframe', () => {
    const wrapper = mountViewer([zip])
    expect(wrapper.find('[data-testid="attachment-no-preview"]').text()).toContain('Sem pré-visualização')
    expect(wrapper.find('[data-testid="attachment-pdf"]').exists()).toBe(false)
  })

  it('expõe abrir em nova aba e baixar, apontando pro arquivo', () => {
    const wrapper = mountViewer([pdf])
    const open = wrapper.find('[data-testid="attachment-open"]')
    const download = wrapper.find('[data-testid="attachment-download"]')
    expect(open.attributes('href')).toBe(pdf.file_path)
    expect(open.attributes('target')).toBe('_blank')
    expect(open.attributes('rel')).toContain('noopener')
    expect(download.attributes('href')).toBe(pdf.file_path)
    expect(download.attributes('download')).toBe('Apostila.pdf')
  })
})

describe('LessonAttachmentViewer — vários anexos', () => {
  it('não mostra a lista com um único anexo', () => {
    expect(mountViewer([pdf]).find('[data-testid="attachment-list"]').exists()).toBe(false)
  })

  it('mostra a lista e troca o preview ao selecionar outro anexo', async () => {
    const wrapper = mountViewer([pdf, image])
    expect(wrapper.find('[data-testid="attachment-list"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="attachment-name"]').text()).toBe('Apostila.pdf')

    await wrapper.find('[data-testid="attachment-item-2"]').trigger('click')

    expect(wrapper.find('[data-testid="attachment-name"]').text()).toBe('Mapa.png')
    expect(wrapper.find('[data-testid="attachment-image"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="attachment-pdf"]').exists()).toBe(false)
  })
})

describe('LessonAttachmentViewer — anexo guardado pelo webhook (subject)', () => {
  const stored = { id: 77, name: 'Guia.pdf', file_path: '/blobServices/default/containers/nova/blobs/lessons/9/lesson_attachments/attachments_2026-10-07-10-00-001.pdf' }

  it('enquanto pede a URL assinada mostra "Carregando" e esconde abrir/baixar', () => {
    azureBlobService.requestReadSasToken.mockReturnValue(new Promise(() => {}))
    // id próprio: o resolvedor do app é compartilhado (cache/requisição em andamento por chave)
    const w = mountViewer([{ ...stored, id: 76 }])
    expect(w.find('[data-testid="attachment-loading"]').exists()).toBe(true)
    expect(w.find('[data-testid="attachment-open"]').exists()).toBe(false)
    expect(w.find('[data-testid="attachment-download"]').exists()).toBe(false)
  })

  it('com a URL assinada mostra o PDF e os botões apontando para ela', async () => {
    azureBlobService.requestReadSasToken.mockResolvedValue({ responseUrl: 'https://sas/guia.pdf?sig=9' })
    const w = mountViewer([stored])
    await flushPromises()
    expect(w.get('[data-testid="attachment-pdf"]').attributes('src')).toBe('https://sas/guia.pdf?sig=9')
    expect(w.get('[data-testid="attachment-open"]').attributes('href')).toBe('https://sas/guia.pdf?sig=9')
    expect(azureBlobService.requestReadSasToken).toHaveBeenCalledWith({
      origin: 'lesson_attachments',
      origin_id: 77,
      input_alias: 'attachments',
    })
  })

  it('falha ao obter a URL mostra a mensagem de erro', async () => {
    azureBlobService.requestReadSasToken.mockRejectedValue(new Error('403'))
    const w = mountViewer([{ ...stored, id: 78, file_path: stored.file_path.replace('attachments_', 'attachments_x') }])
    await flushPromises()
    expect(w.get('[data-testid="attachment-error"]').text()).toContain('Não foi possível')
    expect(w.find('[data-testid="attachment-pdf"]').exists()).toBe(false)
  })
})
