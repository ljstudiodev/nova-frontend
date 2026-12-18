import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import LessonCard from '@/components/admin/LessonCard.vue'

vi.mock('@/composables/useTenantColors', () => ({
  useTenantColors: vi.fn(() => ({ primaryColor: ref('#000000') })),
}))

vi.mock('@/composables/useLessonEditor', () => ({
  useLessonEditor: vi.fn(),
}))

vi.mock('@/composables/useLessonUploadStatus', () => ({
  useLessonUploadStatus: vi.fn(),
}))

import { useLessonEditor } from '@/composables/useLessonEditor'
import { useLessonUploadStatus } from '@/composables/useLessonUploadStatus'

const makeLesson = (overrides = {}) => ({
  id: 1,
  name: 'Aula A',
  order: 1,
  video_path: null,
  ...overrides,
})

let mockState
let mockUpload

beforeEach(() => {
  vi.clearAllMocks()
  mockState = {
    isEditing: ref(false),
    isSaving: ref(false),
    editForm: ref({ name: '', vimeo_url: '' }),
    startEdit: vi.fn(),
    cancelEdit: vi.fn(),
    saveEdit: vi.fn(),
    confirmDelete: vi.fn(),
  }
  useLessonEditor.mockReturnValue(mockState)
  mockUpload = ref(null)
  useLessonUploadStatus.mockReturnValue({ upload: mockUpload })
})

const mountCard = (lesson = makeLesson(), index = 0) =>
  mount(LessonCard, { props: { lesson, index } })

const openMenu = async (w) => w.find('[data-testid="lesson-menu-btn"]').trigger('click')

describe('LessonCard — renderização inicial', () => {
  it('exibe o nome da aula', () => {
    const w = mountCard(makeLesson({ name: 'Vue Avançado' }))
    expect(w.text()).toContain('Vue Avançado')
  })

  it('exibe o número de ordem da aula', () => {
    const w = mountCard(makeLesson({ order: 5 }))
    expect(w.text()).toContain('5')
  })

  it('usa index+1 como fallback quando order é undefined', () => {
    const w = mountCard(makeLesson({ order: undefined }), 2)
    expect(w.text()).toContain('3')
  })

  it('mostra badge "Vídeo" quando video_path está preenchido', () => {
    const w = mountCard(makeLesson({ video_path: 'https://vimeo.com/1' }))
    expect(w.text()).toContain('Vídeo')
  })

  it('não mostra badge "Vídeo" quando video_path é null', () => {
    const w = mountCard(makeLesson({ video_path: null }))
    expect(w.text()).not.toContain('Vídeo')
  })

  it('exibe a URL do vídeo abaixo do nome quando video_path existe', () => {
    const url = 'https://vimeo.com/123456'
    const w = mountCard(makeLesson({ video_path: url }))
    expect(w.text()).toContain(url)
  })
})

describe('LessonCard — modo visualização (isEditing=false)', () => {
  it('mostra só o botão de três pontinhos (as opções ficam dentro do menu)', () => {
    const w = mountCard()
    expect(w.find('[data-testid="lesson-menu-btn"]').exists()).toBe(true)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
    expect(w.find('[data-testid="lesson-menu-edit"]').exists()).toBe(false)
    expect(w.find('[data-testid="lesson-menu-delete"]').exists()).toBe(false)
  })

  it('o menu tem Anexos, Editar e Excluir', async () => {
    const w = mountCard()
    await openMenu(w)
    expect(w.find('[data-testid="lesson-menu-attachments"]').text()).toContain('Anexos')
    expect(w.find('[data-testid="lesson-menu-edit"]').text()).toContain('Editar')
    expect(w.find('[data-testid="lesson-menu-delete"]').text()).toContain('Excluir')
  })

  it('não exibe botões Salvar nem Cancelar', () => {
    const w = mountCard()
    expect(w.find('[title="Salvar"]').exists()).toBe(false)
    expect(w.find('[title="Cancelar"]').exists()).toBe(false)
  })

  it('não exibe o formulário de edição', () => {
    const w = mountCard()
    expect(w.find('input[placeholder="Nome da aula"]').exists()).toBe(false)
  })

  it('clicar Editar chama startEdit do composable', async () => {
    const w = mountCard()
    await openMenu(w)
    await w.find('[data-testid="lesson-menu-edit"]').trigger('click')
    expect(mockState.startEdit).toHaveBeenCalledTimes(1)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
  })

  it('clicar Excluir chama confirmDelete', async () => {
    const w = mountCard()
    await openMenu(w)
    await w.find('[data-testid="lesson-menu-delete"]').trigger('click')
    expect(mockState.confirmDelete).toHaveBeenCalledTimes(1)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
  })
})

describe('LessonCard — modo edição (isEditing=true)', () => {
  beforeEach(() => {
    mockState.isEditing.value = true
    mockState.editForm.value = { name: 'Nome atual', vimeo_url: 'https://v.com' }
  })

  it('exibe formulário com input de nome', () => {
    const w = mountCard()
    expect(w.find('input[placeholder="Nome da aula"]').exists()).toBe(true)
  })

  it('o formulário só edita o nome: o vídeo entra por upload, não por URL do Vimeo', () => {
    const w = mountCard()
    expect(w.findAll('input')).toHaveLength(1)
    expect(w.find('input[placeholder="URL do Vimeo (opcional)"]').exists()).toBe(false)
  })

  it('oculta o menu de três pontinhos', () => {
    const w = mountCard()
    expect(w.find('[data-testid="lesson-menu-btn"]').exists()).toBe(false)
  })

  it('exibe botões Salvar e Cancelar', () => {
    const w = mountCard()
    expect(w.find('[title="Salvar"]').exists()).toBe(true)
    expect(w.find('[title="Cancelar"]').exists()).toBe(true)
  })

  it('clicar Salvar chama saveEdit', async () => {
    const w = mountCard()
    await w.find('[title="Salvar"]').trigger('click')
    expect(mockState.saveEdit).toHaveBeenCalledTimes(1)
  })

  it('clicar Cancelar chama cancelEdit', async () => {
    const w = mountCard()
    await w.find('[title="Cancelar"]').trigger('click')
    expect(mockState.cancelEdit).toHaveBeenCalledTimes(1)
  })

  it('Enter no input de nome chama saveEdit', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome da aula"]').trigger('keyup.enter')
    expect(mockState.saveEdit).toHaveBeenCalledTimes(1)
  })

  it('Esc no input de nome chama cancelEdit', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome da aula"]').trigger('keyup.esc')
    expect(mockState.cancelEdit).toHaveBeenCalledTimes(1)
  })

  it('botão Salvar fica desabilitado enquanto isSaving=true', () => {
    mockState.isSaving.value = true
    const w = mountCard()
    expect(w.find('[title="Salvar"]').element.disabled).toBe(true)
  })

  it('botão Salvar está habilitado quando isSaving=false', () => {
    mockState.isSaving.value = false
    const w = mountCard()
    expect(w.find('[title="Salvar"]').element.disabled).toBe(false)
  })

  it('v-model no input de nome atualiza editForm.name', async () => {
    const w = mountCard()
    await w.find('input[placeholder="Nome da aula"]').setValue('Aula Renomeada')
    expect(mockState.editForm.value.name).toBe('Aula Renomeada')
  })

  it('Enter e Esc no campo de nome salvam e cancelam (sem outro campo de edição)', async () => {
    const w = mountCard()
    const input = w.find('input[placeholder="Nome da aula"]')
    await input.trigger('keyup.enter')
    await input.trigger('keyup.esc')
    expect(mockState.saveEdit).toHaveBeenCalledTimes(1)
    expect(mockState.cancelEdit).toHaveBeenCalledTimes(1)
  })
})

describe('LessonCard — envio em andamento', () => {
  it('não mostra o bloco de envio quando não há upload', () => {
    const w = mountCard()
    expect(w.find('[data-testid="lesson-upload-status"]').exists()).toBe(false)
  })

  it('mostra barra e rótulo enquanto envia', () => {
    mockUpload.value = { status: 'uploading', progress: 45, label: 'Enviando 45%' }
    const w = mountCard()
    const block = w.find('[data-testid="lesson-upload-status"]')
    expect(block.text()).toContain('Enviando 45%')
    expect(block.find('[style*="width: 45%"]').exists()).toBe(true)
  })

  it('processando mostra só o rótulo, sem barra', () => {
    mockUpload.value = { status: 'processing', progress: 100, label: 'Processando…' }
    const block = mountCard().find('[data-testid="lesson-upload-status"]')
    expect(block.text()).toContain('Processando…')
    expect(block.find('[style*="width"]').exists()).toBe(false)
  })

  it('erro usa o destaque vermelho', () => {
    mockUpload.value = { status: 'error', progress: 0, label: 'Falha no envio' }
    const block = mountCard().find('[data-testid="lesson-upload-status"]')
    expect(block.find('p').classes()).toContain('text-red-600')
  })

  it('consulta o status da aula exibida', () => {
    mountCard(makeLesson({ id: 42 }))
    const arg = useLessonUploadStatus.mock.calls[0][0]
    expect(arg.value.id).toBe(42)
  })
})

describe('LessonCard — thumbnail', () => {
  it('sem thumbnail_path, mostra o espaço neutro (e não a imagem)', () => {
    const w = mountCard()
    expect(w.find('[data-testid="lesson-thumbnail"]').exists()).toBe(false)
    expect(w.find('[data-testid="lesson-thumbnail-placeholder"]').exists()).toBe(true)
  })

  it('a miniatura (ou o espaço neutro) vem antes do título', () => {
    const html = mountCard().html()
    expect(html.indexOf('lesson-thumbnail-placeholder')).toBeLessThan(html.indexOf('<h4'))
  })

  it('não existe mais o botão de gerir thumbnail e vídeo', () => {
    const w = mountCard()
    expect(w.find('[title="Gerir thumbnail e vídeo"]').exists()).toBe(false)
  })

  it('com thumbnail em URL completa, mostra a miniatura', () => {
    const w = mountCard(makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' }))
    const box = w.find('[data-testid="lesson-thumbnail"]')
    expect(box.exists()).toBe(true)
    expect(box.find('img').attributes('src')).toBe('https://cdn.example.com/capa.png')
  })

  it('se a imagem não carregar, esconde a miniatura', async () => {
    const w = mountCard(makeLesson({ thumbnail_path: 'https://cdn.example.com/quebrada.png' }))
    await w.find('[data-testid="lesson-thumbnail"] img').trigger('error')
    expect(w.find('[data-testid="lesson-thumbnail"]').exists()).toBe(false)
    expect(w.find('[data-testid="lesson-thumbnail-placeholder"]').exists()).toBe(true)
  })
})

describe('LessonCard — modal de thumbnail', () => {
  const mountWithStub = (lesson = makeLesson(), provide = {}) =>
    mount(LessonCard, {
      props: { lesson, index: 0 },
      global: { stubs: { LessonThumbnailModal: true }, provide },
    })

  it('a miniatura é um botão "Alterar thumbnail"', () => {
    const btn = mountWithStub().find('[data-testid="lesson-thumbnail-btn"]')
    expect(btn.exists()).toBe(true)
    expect(btn.attributes('title')).toBe('Alterar thumbnail')
  })

  it('o modal começa fechado', () => {
    expect(mountWithStub().findComponent({ name: 'LessonThumbnailModal' }).exists()).toBe(false)
  })

  it('clicar na miniatura abre o modal com a aula', async () => {
    const lesson = makeLesson({ id: 42 })
    const w = mountWithStub(lesson)
    await w.find('[data-testid="lesson-thumbnail-btn"]').trigger('click')
    const modal = w.findComponent({ name: 'LessonThumbnailModal' })
    expect(modal.exists()).toBe(true)
    expect(modal.props('lesson')).toEqual(lesson)
  })

  it('repassa a capa do curso fornecida pela tela de edição', async () => {
    const w = mountWithStub(makeLesson(), { courseCoverUrl: ref('https://cdn/capa.jpg') })
    await w.find('[data-testid="lesson-thumbnail-btn"]').trigger('click')
    expect(w.findComponent({ name: 'LessonThumbnailModal' }).props('courseCoverUrl')).toBe(
      'https://cdn/capa.jpg',
    )
  })

  it('sem capa fornecida, repassa vazio', async () => {
    const w = mountWithStub()
    await w.find('[data-testid="lesson-thumbnail-btn"]').trigger('click')
    expect(w.findComponent({ name: 'LessonThumbnailModal' }).props('courseCoverUrl')).toBe('')
  })

  it('o evento close do modal o fecha', async () => {
    const w = mountWithStub()
    await w.find('[data-testid="lesson-thumbnail-btn"]').trigger('click')
    await w.findComponent({ name: 'LessonThumbnailModal' }).vm.$emit('close')
    expect(w.findComponent({ name: 'LessonThumbnailModal' }).exists()).toBe(false)
  })

  it('em edição do nome, a miniatura fica desabilitada', () => {
    mockState.isEditing.value = true
    const btn = mountWithStub().find('[data-testid="lesson-thumbnail-btn"]')
    expect(btn.element.disabled).toBe(true)
  })
})

describe('LessonCard — hover da miniatura', () => {
  const mountWithStub = (lesson) =>
    mount(LessonCard, {
      props: { lesson, index: 0 },
      global: { stubs: { LessonThumbnailModal: true } },
    })

  it('sem imagem: tem a câmera para trocar com o ícone do tipo e não tem a camada escura', () => {
    const w = mountWithStub(makeLesson())
    expect(w.find('[data-testid="lesson-thumbnail-camera"]').exists()).toBe(true)
    expect(w.find('.lesson-thumb-type').exists()).toBe(true)
    expect(w.find('.lesson-thumb-overlay').exists()).toBe(false)
  })

  it('com imagem: usa a camada escura sobre a imagem e não o espaço neutro', () => {
    const w = mountWithStub(makeLesson({ thumbnail_path: 'https://cdn.example.com/capa.png' }))
    expect(w.find('.lesson-thumb-overlay').exists()).toBe(true)
    expect(w.find('[data-testid="lesson-thumbnail-camera"]').exists()).toBe(false)
  })

  it('se a imagem quebrar, volta ao espaço neutro com troca de ícone', async () => {
    const w = mountWithStub(makeLesson({ thumbnail_path: 'https://cdn.example.com/quebrada.png' }))
    await w.find('[data-testid="lesson-thumbnail"] img').trigger('error')
    expect(w.find('.lesson-thumb-overlay').exists()).toBe(false)
    expect(w.find('[data-testid="lesson-thumbnail-camera"]').exists()).toBe(true)
  })
})

describe('LessonCard — menu de três pontinhos', () => {
  it('abre e fecha ao clicar de novo nos pontinhos', async () => {
    const w = mountCard()
    await openMenu(w)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(true)
    await openMenu(w)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
  })

  it('fecha com Esc', async () => {
    const w = mountCard()
    await openMenu(w)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
  })

  it('fecha ao clicar fora', async () => {
    const w = mountCard()
    await openMenu(w)
    document.body.click()
    await w.vm.$nextTick()
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
  })

  it('mostra a quantidade de anexos dentro do item Anexos', async () => {
    const w = mountCard(makeLesson({ attachments: [{ id: 1 }, { id: 2 }] }))
    await openMenu(w)
    expect(w.find('[data-testid="lesson-menu-attachments"]').text()).toContain('2')
  })

  it('sem anexos, o item não mostra número', async () => {
    const w = mountCard()
    await openMenu(w)
    expect(w.find('.lesson-menu__count').exists()).toBe(false)
  })

  it('"Anexos" abre a lista de anexos e o item passa a dizer "Ocultar anexos"', async () => {
    const w = mountCard(makeLesson({ attachments: [] }))
    await openMenu(w)
    await w.find('[data-testid="lesson-menu-attachments"]').trigger('click')
    expect(w.findComponent({ name: 'LessonAttachments' }).exists()).toBe(true)
    expect(w.find('[data-testid="lesson-menu"]').exists()).toBe(false)
    await openMenu(w)
    expect(w.find('[data-testid="lesson-menu-attachments"]').text()).toContain('Ocultar anexos')
    await w.find('[data-testid="lesson-menu-attachments"]').trigger('click')
    expect(w.findComponent({ name: 'LessonAttachments' }).exists()).toBe(false)
  })
})

describe('LessonCard — um menu aberto por vez', () => {
  it('abrir o menu de outra aula fecha o menu da primeira', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const first = mount(LessonCard, { props: { lesson: makeLesson({ id: 1 }), index: 0 }, attachTo: host })
    const second = mount(LessonCard, { props: { lesson: makeLesson({ id: 2 }), index: 1 }, attachTo: host })

    await first.find('[data-testid="lesson-menu-btn"]').trigger('click')
    expect(first.find('[data-testid="lesson-menu"]').exists()).toBe(true)

    await second.find('[data-testid="lesson-menu-btn"]').trigger('click')
    await first.vm.$nextTick()

    expect(first.find('[data-testid="lesson-menu"]').exists()).toBe(false)
    expect(second.find('[data-testid="lesson-menu"]').exists()).toBe(true)

    first.unmount()
    second.unmount()
    host.remove()
  })
})

describe('LessonCard — abrir a aula pelo nome', () => {
  it('o nome é um botão que emite open com a aula', async () => {
    const lesson = makeLesson({ id: 4, name: 'Aula D' })
    const w = mountCard(lesson)
    const link = w.get('[data-testid="lesson-open"]')
    expect(link.text()).toBe('Aula D')
    await link.trigger('click')
    expect(w.emitted('open')[0]).toEqual([lesson])
  })

  it('no modo edição não há link do nome', () => {
    mockState.isEditing.value = true
    expect(mountCard().find('[data-testid="lesson-open"]').exists()).toBe(false)
  })
})
